#!/usr/bin/env python3
"""4-Hour Real Proxy Traffic, Billing, lain42-Compat & Memory Stability Soak Test (48 cycles x 5 min = 240 min)."""
import json
import os
import re
import subprocess
import time
import urllib.request

API_BASE = "http://127.0.0.1:4820"
SUB_URL = f"{API_BASE}/sub/demo_token_2026"
LOG_PATH = "/opt/lilyco-proxy-studio/data/soak_4h.jsonl"
CLIENT_CFG = "/tmp/soak_4h_client.json"
SOCKS_PORT = 17894
TOTAL_CYCLES = 48
INTERVAL_SEC = 300
DOWNLOAD_BYTES = 2 * 1024 * 1024  # 2 MiB real HTTPS traffic per cycle (96 MiB total over 4h)


def parse_userinfo(url: str):
    req = urllib.request.Request(url, method="HEAD")
    with urllib.request.urlopen(req, timeout=10) as resp:
        hdr = resp.headers.get("subscription-userinfo", "")
    vals = {}
    for k, v in re.findall(r"(\w+)=(\d+)", hdr):
        vals[k] = int(v)
    return vals, hdr


def check_http_200(url: str) -> bool:
    try:
        with urllib.request.urlopen(url, timeout=10) as r:
            _ = r.read()
            return r.status == 200
    except Exception:
        return False


def get_pid_and_rss_kb(proc_pattern: str) -> tuple[int, int]:
    try:
        out = subprocess.check_output(["pgrep", "-f", proc_pattern], text=True).strip().splitlines()
        if not out:
            return 0, 0
        pid = int(out[0])
        with open(f"/proc/{pid}/status", "r", encoding="utf-8") as f:
            for line in f:
                if line.startswith("VmRSS:"):
                    return pid, int(line.split()[1])
        return pid, 0
    except Exception:
        return 0, 0


def run_cycle(idx: int):
    t0 = time.time()
    record = {
        "cycle": idx,
        "total_cycles": TOTAL_CYCLES,
        "ts": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(t0)),
        "ok": False,
    }
    cp = None
    try:
        before, _ = parse_userinfo(SUB_URL)

        # Verify lain42.top compat endpoints every cycle
        compat_ok = (
            check_http_200(f"{API_BASE}/api/proxy/quality")
            and check_http_200(f"{API_BASE}/studio/api/sub/demo_token_2026/clash")
            and check_http_200(f"{API_BASE}/api/announcements")
        )

        # Fetch fresh sing-box subscription
        with urllib.request.urlopen(f"{SUB_URL}?format=singbox", timeout=10) as r:
            cfg = json.loads(r.read().decode("utf-8"))
        cfg["inbounds"] = [
            {"type": "socks", "tag": "socks-in", "listen": "127.0.0.1", "listen_port": SOCKS_PORT}
        ]
        with open(CLIENT_CFG, "w", encoding="utf-8") as f:
            json.dump(cfg, f)

        cp = subprocess.Popen(
            ["/usr/local/bin/sing-box", "run", "-c", CLIENT_CFG],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        time.sleep(2.0)

        # Real 2 MiB HTTPS download via live Hysteria2 proxy (1 retry on transient upstream TLS glitch)
        got_bytes = 0
        last_err = None
        for attempt in range(2):
            try:
                dl_out = subprocess.check_output(
                    [
                        "curl", "-sf", "--max-time", "30",
                        "--proxy", f"socks5h://127.0.0.1:{SOCKS_PORT}",
                        f"https://speed.cloudflare.com/__down?bytes={DOWNLOAD_BYTES}",
                    ],
                    stderr=subprocess.DEVNULL,
                )
                got_bytes = len(dl_out)
                last_err = None
                break
            except Exception as e:
                last_err = str(e)
                time.sleep(2.0)

        if last_err is not None:
            raise RuntimeError(last_err)

        time.sleep(8.0)

        after, after_hdr = parse_userinfo(SUB_URL)
        delta_down = after.get("download", 0) - before.get("download", 0)
        delta_up = after.get("upload", 0) - before.get("upload", 0)

        studio_pid, studio_rss = get_pid_and_rss_kb("/opt/lilyco-proxy-studio/lilyco-proxy-studio")
        singbox_pid, singbox_rss = get_pid_and_rss_kb("singbox-server.json")
        agent_pid, agent_rss = get_pid_and_rss_kb("node_agent.py")

        record.update({
            "downloaded_bytes": got_bytes,
            "billed_download_delta": delta_down,
            "billed_upload_delta": delta_up,
            "compat_routes_ok": compat_ok,
            "after_userinfo": after_hdr,
            "studio_pid": studio_pid,
            "studio_rss_kb": studio_rss,
            "singbox_pid": singbox_pid,
            "singbox_rss_kb": singbox_rss,
            "agent_pid": agent_pid,
            "agent_rss_kb": agent_rss,
            "elapsed_sec": round(time.time() - t0, 2),
            "ok": compat_ok and got_bytes == DOWNLOAD_BYTES and delta_down >= DOWNLOAD_BYTES,
        })
    except Exception as e:
        record["error"] = str(e)
    finally:
        if cp is not None:
            cp.terminate()
            try:
                cp.wait(timeout=3)
            except Exception:
                cp.kill()

    with open(LOG_PATH, "a", encoding="utf-8") as f:
        f.write(json.dumps(record, ensure_ascii=False) + "\n")
    print(json.dumps(record, ensure_ascii=False), flush=True)


def main():
    if os.path.exists(LOG_PATH):
        os.remove(LOG_PATH)
    for i in range(1, TOTAL_CYCLES + 1):
        start = time.monotonic()
        run_cycle(i)
        if i < TOTAL_CYCLES:
            sleep_left = max(1.0, INTERVAL_SEC - (time.monotonic() - start))
            time.sleep(sleep_left)
    print("SOAK_4H_COMPLETE", flush=True)


if __name__ == "__main__":
    main()
