#!/usr/bin/env python3
"""同步社区规则集到 Clash rule-provider 与 sing-box source rule-set JSON。

当前包含两类数据：
- anti-AD（MIT）：广告 / 追踪 / 遥测拦截；
- dnsmasq-china-list（WTFPL v2）：中国大陆域名直连，补齐 GEOIP no-resolve 无法解析域名的缺口。

设计目标：
- 许可证干净：只用 MIT / WTFPL 等可商用规则数据，不引入 GPL/AGPL；
- 稳定兜底：先写临时文件再原子替换，下载/校验失败时保留旧文件；
- 业务保护：anti-AD 过滤 ChatGPT / GitHub / Google / Apple / Microsoft 等业务关键域名的子域。

用法：
    python3 scripts/sync_ad_rules.py --out-dir data/rules
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import tempfile
import urllib.request
from pathlib import Path
from typing import Iterable

ANTIAD_SOURCES = (
    "https://ghfast.top/https://raw.githubusercontent.com/privacy-protection-tools/anti-AD/master/anti-ad-clash.yaml",
    "https://gh-proxy.com/https://raw.githubusercontent.com/privacy-protection-tools/anti-AD/master/anti-ad-clash.yaml",
    "https://cdn.jsdelivr.net/gh/privacy-protection-tools/anti-AD@master/anti-ad-clash.yaml",
    "https://raw.githubusercontent.com/privacy-protection-tools/anti-AD/master/anti-ad-clash.yaml",
)
CN_SOURCES = (
    "https://ghfast.top/https://raw.githubusercontent.com/felixonmars/dnsmasq-china-list/master/accelerated-domains.china.conf",
    "https://gh-proxy.com/https://raw.githubusercontent.com/felixonmars/dnsmasq-china-list/master/accelerated-domains.china.conf",
    "https://raw.githubusercontent.com/felixonmars/dnsmasq-china-list/master/accelerated-domains.china.conf",
)
ANTIAD_LICENSE_URL = "https://raw.githubusercontent.com/privacy-protection-tools/anti-AD/master/LICENSE"
CN_LICENSE_URL = "https://raw.githubusercontent.com/felixonmars/dnsmasq-china-list/master/LICENSE"
USER_AGENT = "lilyco-proxy-studio-rules-sync/1.0"
MIN_ANTIAD_RULES = 50_000
MIN_CN_RULES = 50_000
ANTIAD_DOMAIN_RE = re.compile(r"^\s*-\s*'?\+\.([A-Za-z0-9._-]+)'?\s*$")
CN_DOMAIN_RE = re.compile(r"^server=/([A-Za-z0-9._-]+)/")

# 这些父域名下的所有子域都不进入拦截集：业务可用性优先于广告拦截。
PROTECTED_SUFFIXES = (
    "openai.com",
    "chatgpt.com",
    "oaistatic.com",
    "github.com",
    "githubusercontent.com",
    "anthropic.com",
    "claude.ai",
    "google.com",
    "googleapis.com",
    "gstatic.com",
    "apple.com",
    "icloud.com",
    "microsoft.com",
    "live.com",
    "office.com",
    "windows.com",
    "steampowered.com",
    "steamcommunity.com",
    "discord.com",
    "youtube.com",
    "googlevideo.com",
    "x.com",
    "twitter.com",
    "telegram.org",
    "cloudflare.com",
)

# 个别具体域名单独保护（不整段保护 bilibili.com，否则会丢掉大量 B 站广告/埋点规则）。
PROTECTED_EXACT = ("miniapp.bilibili.com",)

MIT_FALLBACK = """MIT License

Copyright (c) 2017-2019 gently

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
"""

WTFPL_FALLBACK = """Copyright © 2013 Felix Yan <felixonmars@archlinux.org>

This work is free. You can redistribute it and/or modify it under the
terms of the Do What The Fuck You Want To Public License, Version 2,
as published by Sam Hocevar.

            DO WHAT THE FUCK YOU WANT TO PUBLIC LICENSE
                    Version 2, December 2004

Everyone is permitted to copy and distribute verbatim or modified copies
of this license document, and changing it is allowed as long as the name
is changed.

  0. You just DO WHAT THE FUCK YOU WANT TO.
"""


def fetch(url: str, timeout: int = 60) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return response.read()


def is_protected(domain: str) -> bool:
    if domain in PROTECTED_EXACT:
        return True
    return any(
        domain == suffix or domain.endswith("." + suffix)
        for suffix in PROTECTED_SUFFIXES
    )


def parse_antiad(text: str) -> tuple[list[str], str]:
    version = ""
    domains: list[str] = []
    for line in text.splitlines():
        if line.startswith("#VER="):
            version = line.split("=", 1)[1].strip()
            continue
        match = ANTIAD_DOMAIN_RE.match(line)
        if match:
            domain = match.group(1).lower()
            if not is_protected(domain):
                domains.append(domain)
    return sorted(set(domains)), version


def parse_cn_domains(text: str) -> list[str]:
    domains: list[str] = []
    for line in text.splitlines():
        match = CN_DOMAIN_RE.match(line.strip())
        if match:
            domains.append(match.group(1).lower())
    return sorted(set(domains))


def atomic_write(path: Path, data: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=path.name + ".", suffix=".tmp", dir=str(path.parent))
    try:
        with os.fdopen(fd, "wb") as handle:
            handle.write(data)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(tmp_name, path)
        os.chmod(path, 0o644)
    finally:
        if os.path.exists(tmp_name):
            os.unlink(tmp_name)


def download_first(sources: tuple[str, ...]) -> tuple[bytes, str, str]:
    failures: list[str] = []
    for url in sources:
        try:
            return fetch(url), url, ""
        except Exception as exc:  # noqa: BLE001 - 汇总所有镜像失败原因后退出
            failures.append(f"{url}: {exc}")
    raise RuntimeError("all mirrors failed: " + " | ".join(failures))


def sync_antiad(out_dir: Path) -> None:
    raw, source_url, _ = download_first(ANTIAD_SOURCES)
    text = raw.decode("utf-8", errors="replace")
    if "#TITLE=anti-AD" not in text[:256]:
        raise RuntimeError(f"{source_url}: not an anti-AD payload")
    domains, version = parse_antiad(text)
    if len(domains) < MIN_ANTIAD_RULES:
        raise RuntimeError(f"anti-AD rule count {len(domains)} < {MIN_ANTIAD_RULES}")
    if not raw.endswith(b"\n"):
        raw += b"\n"
    atomic_write(out_dir / "anti-ad.yaml", raw)
    atomic_write(
        out_dir / "anti-ad-singbox.json",
        json.dumps(
            {"version": 2, "rules": [{"domain_suffix": domains}]},
            ensure_ascii=False,
            separators=(",", ":"),
        ).encode("utf-8"),
    )
    try:
        license_text = fetch(ANTIAD_LICENSE_URL).decode("utf-8", errors="replace")
    except Exception:  # noqa: BLE001 - 许可证获取失败时使用内置同一份 MIT 文本
        license_text = MIT_FALLBACK
    atomic_write(out_dir / "anti-ad.LICENSE.txt", license_text.encode("utf-8"))
    atomic_write(
        out_dir / "anti-ad.meta.json",
        json.dumps(
            {
                "source": source_url,
                "upstream_version": version,
                "rule_count": len(domains),
                "format": ["clash-rule-provider-yaml", "singbox-source-json"],
            },
            ensure_ascii=False,
            indent=2,
        ).encode("utf-8"),
    )
    print(f"anti-AD synced: version={version or 'unknown'} rules={len(domains)} source={source_url}")


def sync_cn_domains(out_dir: Path) -> None:
    raw, source_url, _ = download_first(CN_SOURCES)
    text = raw.decode("utf-8", errors="replace")
    domains = parse_cn_domains(text)
    if len(domains) < MIN_CN_RULES:
        raise RuntimeError(f"CN domain count {len(domains)} < {MIN_CN_RULES}")
    payload = ["payload:"] + [f"  - '+.{domain}'" for domain in domains]
    atomic_write(out_dir / "cn-domains.yaml", ("\n".join(payload) + "\n").encode("utf-8"))
    atomic_write(
        out_dir / "cn-domains-singbox.json",
        json.dumps(
            {"version": 2, "rules": [{"domain_suffix": domains}]},
            ensure_ascii=False,
            separators=(",", ":"),
        ).encode("utf-8"),
    )
    try:
        license_text = fetch(CN_LICENSE_URL).decode("utf-8", errors="replace")
    except Exception:  # noqa: BLE001 - 许可证获取失败时使用内置 WTFPL 文本
        license_text = WTFPL_FALLBACK
    atomic_write(out_dir / "cn-domains.LICENSE.txt", license_text.encode("utf-8"))
    atomic_write(
        out_dir / "cn-domains.meta.json",
        json.dumps(
            {
                "source": source_url,
                "rule_count": len(domains),
                "format": ["clash-rule-provider-yaml", "singbox-source-json"],
            },
            ensure_ascii=False,
            indent=2,
        ).encode("utf-8"),
    )
    print(f"CN domains synced: rules={len(domains)} source={source_url}")


def main(argv: Iterable[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Sync community rules for Clash and sing-box")
    parser.add_argument("--out-dir", default="data/rules", help="output directory")
    args = parser.parse_args(argv)

    out_dir = Path(args.out_dir)
    failures: list[str] = []
    for name, sync in (("anti-AD", sync_antiad), ("CN domains", sync_cn_domains)):
        try:
            sync(out_dir)
        except Exception as exc:  # noqa: BLE001 - 单个规则源失败不阻断另一个源更新
            failures.append(f"{name}: {exc}")
            print(f"{name} sync failed: {exc}", file=sys.stderr)
    if failures:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
