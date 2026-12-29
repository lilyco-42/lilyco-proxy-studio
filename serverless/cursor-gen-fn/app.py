#!/usr/bin/env python3
"""
Lilyco Serverless Cursor Skin Generation Function (stateless HTTP worker).

Identical single-file runtime runs on:
  1. Google Cloud Run (elastic scale-to-zero overflow: min=0, max=10)
  2. Distributed SSH .pem VPS worker nodes (deployed via scripts/deploy-cursor-workers.sh)

Accepts a user reference image (optional img2img) + character/pet prompt + style preset,
calls Google Vertex AI Nano Banana 3 in parallel across 4 poses + 2-frame Wait animation,
applies 4-corner flood-fill background removal + fringe despill + exact hotspot calibration,
and returns crisp 96x96 transparent RGBA PNGs ready for Windows .cur/.ani & Linux Xcursor.
"""
from __future__ import annotations

import base64
import hmac
import io
import json
import math
import os
import threading
import time
import urllib.error
import urllib.request
from collections import deque
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from PIL import Image, ImageDraw

PORT = int(os.environ.get("PORT", "18890"))
NODE_ID = os.environ.get("WORKER_NODE_ID", "cursor-fn-local")
NODE_REGION = os.environ.get("WORKER_REGION", "us-central1")
NODE_MODE = os.environ.get("WORKER_MODE", "gcloud_serverless")
MAX_CONCURRENCY = max(1, int(os.environ.get("WORKER_MAX_CONCURRENCY", "4")))
WORKER_SECRET = os.environ.get("CURSOR_WORKER_SECRET", "").strip()
VERTEX_RELAY_URL = os.environ.get(
    "VERTEX_RELAY_URL",
    "https://lilyco-vertex-relay-r45ccy5xzq-uc.a.run.app/v1/images/generations",
).strip()
VERTEX_RELAY_SECRET = os.environ.get("VERTEX_RELAY_SECRET", "").strip()

STYLE_PRESETS = {
    "chibi_sticker": "kawaii Japanese chibi sticker illustration, thick clean dark-brown outline, crisp flat cel shading, adorable expressive face",
    "pixel_16bit": "crisp 16-bit retro pixel-art game sprite, bold dark pixel outline, vibrant clean palette, sharp edges",
    "pastel_watercolor": "soft pastel kawaii chibi mascot illustration, clean crisp dark outline, rosy cheeks, cozy anime sticker aesthetic",
    "cyber_neon": "sleek chibi cyber-mecha mascot sticker, crisp dark outline with luminous cyan and magenta rim highlights",
}

_sem = threading.BoundedSemaphore(MAX_CONCURRENCY)
_stats_lock = threading.Lock()
_stats = {
    "active_jobs": 0,
    "total_completed": 0,
    "total_failed": 0,
    "last_duration_ms": 0,
}


def remove_white_bg(img: Image.Image, tol: int = 38, work_dim: int = 512) -> Image.Image:
    """4-corner flood-fill transparent cutout preserving enclosed white arrows & fur."""
    rgba = img.convert("RGBA")
    if max(rgba.size) > work_dim:
        rgba = rgba.resize((work_dim, work_dim), Image.LANCZOS)
    w, h = rgba.size
    px = rgba.load()
    bg_mask = bytearray(w * h)
    visited = bytearray(w * h)
    q: deque[tuple[int, int]] = deque()

    tol_sq = tol * tol * 3
    soft_lo = (tol * 0.55) ** 2 * 3
    soft_hi = (tol * 1.35) ** 2 * 3

    for cx, cy in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)):
        r, g, b, a = px[cx, cy]
        if a < 20 or ((255 - r) ** 2 + (255 - g) ** 2 + (255 - b) ** 2) <= tol_sq:
            idx = cy * w + cx
            if not visited[idx]:
                visited[idx] = 1
                q.append((cx, cy))

    while q:
        x, y = q.popleft()
        r, g, b, a = px[x, y]
        dsq = (255 - r) ** 2 + (255 - g) ** 2 + (255 - b) ** 2
        if a < 10 or dsq <= tol_sq:
            bg_mask[y * w + x] = 1
            px[x, y] = (0, 0, 0, 0)
            for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if 0 <= nx < w and 0 <= ny < h:
                    ni = ny * w + nx
                    if not visited[ni]:
                        visited[ni] = 1
                        q.append((nx, ny))

    for p_idx in range(2):
        updates = []
        for y in range(h):
            row = y * w
            for x in range(w):
                if bg_mask[row + x]:
                    continue
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                touches = any(
                    0 <= x + dx < w and 0 <= y + dy < h and bg_mask[(y + dy) * w + (x + dx)]
                    for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1))
                )
                if not touches:
                    continue
                dsq = (255 - r) ** 2 + (255 - g) ** 2 + (255 - b) ** 2
                if dsq <= soft_hi:
                    if dsq <= soft_lo or p_idx == 0:
                        updates.append((x, y, (0, 0, 0, 0), True))
                    else:
                        t = (math.sqrt(dsq) - math.sqrt(soft_lo)) / max(
                            1.0, math.sqrt(soft_hi) - math.sqrt(soft_lo)
                        )
                        na = int(max(0, min(255, round(a * t))))
                        updates.append((x, y, (int(r * 0.65), int(g * 0.65), int(b * 0.65), na), na == 0))
                else:
                    lum = 0.299 * r + 0.587 * g + 0.114 * b
                    if lum > 178:
                        sc = max(0.25, min(1.0, (255 - lum) / 77.0))
                        na = int(round(a * sc))
                        wc = (1.0 - sc) * 255.0
                        updates.append(
                            (
                                x,
                                y,
                                (
                                    max(0, min(255, int((r - wc) / max(0.2, sc)))),
                                    max(0, min(255, int((g - wc) / max(0.2, sc)))),
                                    max(0, min(255, int((b - wc) / max(0.2, sc)))),
                                    na,
                                ),
                                na == 0,
                            )
                        )
        for x, y, val, mark in updates:
            px[x, y] = val
            if mark:
                bg_mask[y * w + x] = 1
    return rgba


def tight_square(rgba: Image.Image, mode: str = "center") -> Image.Image:
    mask = rgba.split()[3].point(lambda p: 255 if p > 24 else 0)
    bbox = mask.getbbox()
    if not bbox:
        return rgba
    cropped = rgba.crop(bbox)
    cw, ch = cropped.size
    side = int(math.ceil(max(cw, ch) / 0.94))
    pad = int(round(side * 0.03))
    out = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    ox, oy = (pad, pad) if mode == "top_left" else ((side - cw) // 2, (side - ch) // 2)
    out.paste(cropped, (ox, oy), cropped)
    return out


def detect_hotspot_32(canvas: Image.Image, role: str) -> tuple[int, int]:
    ref = canvas.resize((128, 128), Image.LANCZOS)
    px = ref.load()
    if role in ("Arrow", "AppStarting"):
        best_s, best_xy = 10**9, (4, 4)
        for y in range(84):
            for x in range(84):
                if px[x, y][3] > 160:
                    s = x * 1.12 + y
                    if s < best_s:
                        best_s, best_xy = s, (x, y)
        return (max(0, min(31, round(best_xy[0] / 4))), max(0, min(31, round(best_xy[1] / 4))))
    if role == "Hand":
        best_s, best_xy = 10**9, (12, 12)
        for y in range(90):
            for x in range(84):
                if px[x, y][3] > 160:
                    s = x + 0.65 * y
                    if s < best_s:
                        best_s, best_xy = s, (x, y)
        return (max(0, min(31, round(best_xy[0] / 4))), max(0, min(31, round(best_xy[1] / 4))))
    if role == "IBeam":
        xs = []
        for y in range(44, 84):
            rs, re = None, None
            for x in range(128):
                if px[x, y][3] > 160:
                    if rs is None:
                        rs = x
                    re = x
                elif rs is not None:
                    break
            if rs is not None and re is not None:
                xs.append(rs + min(re - rs, 20) * 0.5)
        cx = (sum(xs) / len(xs)) if xs else 56
        return (max(0, min(31, round(cx / 4))), 16)
    return (16, 16)


def make_appstarting(arrow_sq: Image.Image, phase: int) -> Image.Image:
    side = arrow_sq.size[0]
    out = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    sm = int(round(side * 0.88))
    out.paste(arrow_sq.resize((sm, sm), Image.LANCZOS), (0, 0))
    d = ImageDraw.Draw(out)
    cx, cy, rad = int(side * 0.77), int(side * 0.77), int(side * 0.175)
    rw = max(4, int(side * 0.035))
    d.ellipse((cx - rad - 3, cy - rad - 3, cx + rad + 3, cy + rad + 3), fill=(36, 32, 46, 245))
    d.ellipse((cx - rad + 4, cy - rad + 4, cx + rad - 4, cy + rad - 4), fill=(255, 250, 246, 250))
    st = 25 if phase == 0 else 205
    d.arc((cx - rad + 9, cy - rad + 9, cx + rad - 9, cy + rad - 9), start=st, end=st + 150, fill=(234, 88, 12, 255), width=rw)
    dr = int(side * (0.045 if phase == 0 else 0.062))
    d.ellipse((cx - dr, cy - dr, cx + dr, cy + dr), fill=(234, 88, 12, 255))
    return out


def to_png_b64(sq: Image.Image, size: int = 96) -> str:
    buf = io.BytesIO()
    sq.resize((size, size), Image.LANCZOS).save(buf, format="PNG", optimize=True)
    return base64.b64encode(buf.getvalue()).decode("ascii")


def call_vertex_nano(prompt: str, ref_data_urls: list[str] | None = None) -> bytes:
    if not VERTEX_RELAY_SECRET:
        raise RuntimeError("VERTEX_RELAY_SECRET is not configured on worker")
    payload: dict = {
        "model": "gemini-nano-banana-3",
        "prompt": prompt,
        "size": "1024x1024",
        "aspect_ratio": "1:1",
        "response_format": "b64_json",
    }
    if ref_data_urls:
        payload["reference_mode"] = "img2img"
        payload["reference_image"] = ref_data_urls[0]
        payload["reference_images"] = ref_data_urls[:3]

    body = json.dumps(payload).encode("utf-8")
    last_err: Exception | None = None
    for attempt in range(2):
        req = urllib.request.Request(
            VERTEX_RELAY_URL,
            data=body,
            headers={
                "Authorization": f"Bearer {VERTEX_RELAY_SECRET}",
                "Content-Type": "application/json",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=90) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            return base64.b64decode(data["data"][0]["b64_json"])
        except Exception as exc:
            last_err = exc
            if attempt == 0:
                time.sleep(1.5)
    raise RuntimeError(f"vertex_relay_failed: {last_err}")


def generate_cursor_pack(req_data: dict) -> dict:
    t0 = time.monotonic()
    prompt_subject = str(req_data.get("prompt", "")).strip()[:240]
    if not prompt_subject:
        raise ValueError("prompt is required")
    style_key = str(req_data.get("style", "chibi_sticker")).strip()
    style_desc = STYLE_PRESETS.get(style_key, STYLE_PRESETS["chibi_sticker"])

    user_ref_b64 = str(req_data.get("reference_image_b64", "") or "").strip()
    user_refs: list[str] = []
    if user_ref_b64:
        if user_ref_b64.startswith("data:image/"):
            user_refs.append(user_ref_b64)
        else:
            user_refs.append("data:image/png;base64," + user_ref_b64)

    common = (
        f"Style: {style_desc}. Pure solid #FFFFFF white background, NO text, NO watermark, "
        "NO ground shadow, single clean silhouette, readable at 32x32 pixels."
    )
    arrow_prompt = (
        f"Create a Windows mouse cursor icon featuring {prompt_subject}. "
        "Draw a crisp white mouse pointer arrow pointing to the top-left with a bold dark outline; "
        "keep the sharp top-left arrow tip completely unobstructed. The chibi character peeks out from the right side, "
        f"hugging the arrow edge with both little paws/hands. {common}"
    )
    arrow_raw = call_vertex_nano(arrow_prompt, user_refs or None)
    arrow_ref = "data:image/jpeg;base64," + base64.b64encode(arrow_raw).decode("ascii")
    slot_refs = [arrow_ref] + user_refs[:1]

    hand_prompt = (
        f"Keep the EXACT same chibi character ({prompt_subject}) and art style from the reference image. "
        "Draw a Link/Hand hover mouse cursor: NO big arrow, the cute chibi character leans slightly and extends "
        f"one paw/index finger pointing cleanly toward the upper-left corner to click a link. {common}"
    )
    ibeam_prompt = (
        f"Keep the EXACT same chibi character ({prompt_subject}) and art style from the reference image. "
        "Draw a vertical Text I-Beam mouse cursor: a crisp bold white capital 'I' cursor bar with thick dark outline "
        f"on the left/center, and the cute chibi character peeking happily from behind the right side of the bar. {common}"
    )
    wait1_prompt = (
        f"Keep the EXACT same chibi character ({prompt_subject}) and art style from the reference image. "
        "Draw a Busy/Wait mouse cursor animation frame 1: NO arrow, the chibi character is curled up peacefully sleeping "
        f"in the center, eyes happily closed, blowing a small glossy pastel-blue sleep bubble. {common}"
    )

    with ThreadPoolExecutor(max_workers=3) as pool:
        f_hand = pool.submit(call_vertex_nano, hand_prompt, slot_refs)
        f_ibeam = pool.submit(call_vertex_nano, ibeam_prompt, slot_refs)
        f_wait1 = pool.submit(call_vertex_nano, wait1_prompt, slot_refs)
        hand_raw = f_hand.result()
        ibeam_raw = f_ibeam.result()
        wait1_raw = f_wait1.result()

    wait1_ref = "data:image/jpeg;base64," + base64.b64encode(wait1_raw).decode("ascii")
    wait2_prompt = (
        "Keep the EXACT same curled-up sleeping chibi character in the EXACT same position from the reference image, "
        "NO arrow, pure solid #FFFFFF white background. Draw animation frame 2: the character stays in the exact same pose, "
        f"only its pastel-blue sleep bubble is BIGGER with tiny floating 'zZ' marks above its head. {common}"
    )
    wait2_raw = call_vertex_nano(wait2_prompt, [wait1_ref])

    def process_one(raw_bytes: bytes, mode: str) -> Image.Image:
        return tight_square(remove_white_bg(Image.open(io.BytesIO(raw_bytes))), mode=mode)

    arrow_sq = process_one(arrow_raw, "top_left")
    hand_sq = process_one(hand_raw, "top_left")
    ibeam_sq = process_one(ibeam_raw, "center")
    wait1_sq = process_one(wait1_raw, "center")
    wait2_sq = process_one(wait2_raw, "center")
    app1_sq = make_appstarting(arrow_sq, 0)
    app2_sq = make_appstarting(arrow_sq, 1)

    ahx, ahy = detect_hotspot_32(arrow_sq, "Arrow")
    hhx, hhy = detect_hotspot_32(hand_sq, "Hand")
    ihx, ihy = detect_hotspot_32(ibeam_sq, "IBeam")

    duration_ms = int((time.monotonic() - t0) * 1000)
    return {
        "ok": True,
        "job_id": str(req_data.get("job_id", "")),
        "worker_node": NODE_ID,
        "worker_region": NODE_REGION,
        "worker_mode": NODE_MODE,
        "duration_ms": duration_ms,
        "slots": {
            "Arrow": {"frames_b64": [to_png_b64(arrow_sq)], "hotX": ahx, "hotY": ahy, "delayMs": 320},
            "Hand": {"frames_b64": [to_png_b64(hand_sq)], "hotX": hhx, "hotY": hhy, "delayMs": 320},
            "IBeam": {"frames_b64": [to_png_b64(ibeam_sq)], "hotX": ihx, "hotY": ihy, "delayMs": 320},
            "Wait": {
                "frames_b64": [to_png_b64(wait1_sq), to_png_b64(wait2_sq)],
                "hotX": 16,
                "hotY": 16,
                "delayMs": 360,
            },
            "AppStarting": {
                "frames_b64": [to_png_b64(app1_sq), to_png_b64(app2_sq)],
                "hotX": ahx,
                "hotY": ahy,
                "delayMs": 360,
            },
        },
    }


class CursorFnHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt: str, *args) -> None:
        pass

    def _send_json(self, code: int, obj: dict) -> None:
        raw = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def _check_auth(self) -> bool:
        if not WORKER_SECRET:
            return False
        got = self.headers.get("Authorization", "").strip()
        expected = f"Bearer {WORKER_SECRET}"
        return hmac.compare_digest(got.encode("utf-8"), expected.encode("utf-8"))

    def do_GET(self) -> None:
        if self.path.split("?")[0] in ("/healthz", "/health"):
            with _stats_lock:
                snap = dict(_stats)
            self._send_json(
                200,
                {
                    "ok": True,
                    "node_id": NODE_ID,
                    "region": NODE_REGION,
                    "mode": NODE_MODE,
                    "max_concurrency": MAX_CONCURRENCY,
                    "relay_configured": bool(VERTEX_RELAY_SECRET),
                    **snap,
                },
            )
            return
        self._send_json(404, {"ok": False, "code": "E_NOT_FOUND", "message": "not found"})

    def do_POST(self) -> None:
        if self.path.split("?")[0] != "/generate":
            self._send_json(404, {"ok": False, "code": "E_NOT_FOUND", "message": "not found"})
            return
        if not self._check_auth():
            self._send_json(401, {"ok": False, "code": "E_WORKER_UNAUTHORIZED", "message": "unauthorized"})
            return
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0 or length > 8 * 1024 * 1024:
            self._send_json(413, {"ok": False, "code": "E_PAYLOAD_TOO_LARGE", "message": "payload out of range"})
            return
        try:
            req_data = json.loads(self.rfile.read(length).decode("utf-8"))
        except Exception:
            self._send_json(400, {"ok": False, "code": "E_BAD_JSON", "message": "invalid json"})
            return

        if not _sem.acquire(blocking=False):
            self._send_json(
                503,
                {
                    "ok": False,
                    "code": "E_WORKER_BUSY",
                    "node_id": NODE_ID,
                    "message": "worker at max concurrency, spill over to next node or gcloud",
                },
            )
            return

        with _stats_lock:
            _stats["active_jobs"] += 1
        try:
            result = generate_cursor_pack(req_data)
            with _stats_lock:
                _stats["total_completed"] += 1
                _stats["last_duration_ms"] = result["duration_ms"]
            self._send_json(200, result)
        except ValueError as ve:
            with _stats_lock:
                _stats["total_failed"] += 1
            self._send_json(400, {"ok": False, "code": "E_INVALID_INPUT", "message": str(ve)})
        except Exception as exc:
            with _stats_lock:
                _stats["total_failed"] += 1
            self._send_json(
                502,
                {"ok": False, "code": "E_GEN_FAILED", "node_id": NODE_ID, "message": str(exc)},
            )
        finally:
            with _stats_lock:
                _stats["active_jobs"] = max(0, _stats["active_jobs"] - 1)
            _sem.release()


if __name__ == "__main__":
    srv = ThreadingHTTPServer(("0.0.0.0", PORT), CursorFnHandler)
    print(f"lilyco-cursor-gen-fn ready on :{PORT} (node={NODE_ID}, mode={NODE_MODE}, max={MAX_CONCURRENCY})", flush=True)
    srv.serve_forever()
