"""Alipay certificate-mode (证书模式) transport helpers.

The official Python SDK (alipay_sdk_python 3.7.x) only supports the public-key
mode: it does not send app_cert_sn / alipay_root_cert_sn and its response
parser cannot handle the `alipay_cert_sn` field placed between the response
object and `sign`. This module adds certificate-mode request signing and
response verification while reusing SDK request/domain models for serialization.
"""
from __future__ import annotations

import base64
import json
import time
import urllib.parse
import urllib.request

GATEWAYS = {
    "production": "https://openapi.alipay.com/gateway.do",
    "sandbox": "https://openapi-sandbox.dl.alipaydev.com/gateway.do",
}


def is_cert_mode(cfg: dict) -> bool:
    return cfg.get("sign_mode") == "certificate" or bool(cfg.get("app_cert_sn"))


def add_cert_params(req, cfg: dict):
    """Attach cert SNs to an SDK request so they are included in signing."""
    if not is_cert_mode(cfg):
        return req
    if cfg.get("app_cert_sn"):
        req.add_other_text_param("app_cert_sn", cfg["app_cert_sn"])
    if cfg.get("alipay_root_cert_sn"):
        req.add_other_text_param("alipay_root_cert_sn", cfg["alipay_root_cert_sn"])
    return req


def _private_pem(key_b64: str) -> bytes:
    key_b64 = "".join(key_b64.split())
    lines = [key_b64[i:i + 64] for i in range(0, len(key_b64), 64)]
    return ("-----BEGIN RSA PRIVATE KEY-----\n" + "\n".join(lines) + "\n-----END RSA PRIVATE KEY-----\n").encode()


def _public_pem(key: str) -> bytes:
    if "BEGIN" in key and "PUBLIC KEY" in key:
        return key.encode()
    key = "".join(key.split())
    lines = [key[i:i + 64] for i in range(0, len(key), 64)]
    return ("-----BEGIN PUBLIC KEY-----\n" + "\n".join(lines) + "\n-----END PUBLIC KEY-----\n").encode()


def _sign_params(params: dict, private_key: str) -> dict:
    import rsa
    sign_content = "&".join(f"{k}={params[k]}" for k in sorted(params))
    key = rsa.PrivateKey.load_pkcs1(_private_pem(private_key))
    out = dict(params)
    out["sign"] = base64.b64encode(rsa.sign(sign_content.encode("utf-8"), key, "SHA-256")).decode()
    return out


def _build_params(req, cfg: dict) -> dict:
    params = {}
    for k, v in req.get_params().items():
        if v is None:
            continue
        if not isinstance(v, str):
            v = json.dumps(v, ensure_ascii=False)
        if v == "":
            continue
        params[k] = v
    params.setdefault("app_id", cfg["app_id"])
    params.setdefault("charset", cfg.get("charset", "utf-8"))
    params.setdefault("sign_type", "RSA2")
    params.setdefault("timestamp", time.strftime("%Y-%m-%d %H:%M:%S"))
    params.setdefault("version", "1.0")
    params.setdefault("format", "json")
    if is_cert_mode(cfg):
        if cfg.get("app_cert_sn"):
            params["app_cert_sn"] = cfg["app_cert_sn"]
        if cfg.get("alipay_root_cert_sn"):
            params["alipay_root_cert_sn"] = cfg["alipay_root_cert_sn"]
    return params


def _load_public_key(key: str):
    import rsa
    if "BEGIN RSA PUBLIC KEY" in key:
        return rsa.PublicKey.load_pkcs1(key.encode())
    if "BEGIN PUBLIC KEY" in key:
        return rsa.PublicKey.load_pkcs1_openssl_pem(key.encode())
    raw = "".join(key.split())
    lines = [raw[i:i + 64] for i in range(0, len(raw), 64)]
    body = "\n".join(lines)
    for marker, loader in (("PUBLIC KEY", rsa.PublicKey.load_pkcs1_openssl_pem),
                           ("RSA PUBLIC KEY", rsa.PublicKey.load_pkcs1)):
        try:
            return loader(f"-----BEGIN {marker}-----\n{body}\n-----END {marker}-----\n".encode())
        except Exception:
            continue
    raise ValueError("unsupported Alipay public key format")


def _extract_json_object(raw: str, start: int) -> int:
    depth = 0
    in_str = False
    esc = False
    for i in range(start, len(raw)):
        ch = raw[i]
        if in_str:
            if esc:
                esc = False
            elif ch == "\\":
                esc = True
            elif ch == '"':
                in_str = False
            continue
        if ch == '"':
            in_str = True
        elif ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                return i + 1
    raise ValueError("unbalanced Alipay response object")


def _parse_response(raw: str, cfg: dict, expected_cert_sn: str = "") -> dict:
    data = json.loads(raw)
    resp_key = next((k for k in data if k.endswith("_response")), None)
    if resp_key is None:
        raise ValueError("no *_response in Alipay body")
    inner = data.get(resp_key)
    if not isinstance(inner, dict):
        raise ValueError("invalid Alipay response inner object")
    cert_sn = str(data.get("alipay_cert_sn") or "")
    if expected_cert_sn and cert_sn and cert_sn != expected_cert_sn:
        raise ValueError("alipay_cert_sn mismatch")
    sign = str(data.get("sign") or "")
    if not sign:
        raise ValueError("missing Alipay response sign")
    key_pos = raw.find(f'"{resp_key}"')
    brace = raw.find("{", key_pos)
    end = _extract_json_object(raw, brace)
    import rsa
    pub = _load_public_key(cfg["alipay_public_key"])
    try:
        ok = rsa.verify(raw[brace:end].encode("utf-8"), base64.b64decode(sign), pub)
    except Exception as exc:
        raise ValueError("Alipay response signature verify failed") from exc
    if not ok:
        raise ValueError("Alipay response signature verify failed")
    return inner


def execute(req, cfg: dict, timeout: int = 12) -> str:
    """Send an SDK request in certificate mode and return the inner response JSON."""
    params = _sign_params(_build_params(req, cfg), cfg["app_private_key"])
    body = urllib.parse.urlencode(params).encode("utf-8")
    url = GATEWAYS.get(cfg.get("environment", "production"), GATEWAYS["production"])
    request = urllib.request.Request(
        url, data=body,
        headers={"Content-Type": "application/x-www-form-urlencoded;charset=utf-8"},
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=timeout) as r:
        raw = r.read().decode("utf-8")
    inner = _parse_response(raw, cfg, cfg.get("alipay_cert_sn", ""))
    return json.dumps(inner, ensure_ascii=False)


def page_url(req, cfg: dict) -> str:
    """Build a GET cashier URL for page.pay in certificate mode."""
    params = _sign_params(_build_params(req, cfg), cfg["app_private_key"])
    url = GATEWAYS.get(cfg.get("environment", "production"), GATEWAYS["production"])
    return url + "?" + urllib.parse.urlencode(params)
