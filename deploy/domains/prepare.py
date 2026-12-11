"""Prepare candidate pages and edge config from a snapshot of the current origin."""

import argparse
import json
import re
import shutil
import tomllib
from pathlib import Path

SOURCE = Path(__file__).resolve().parent


def swap_once(text, pattern, replacement, label, flags=0):
    result, hits = re.subn(pattern, lambda _: replacement, text, flags=flags)
    if hits != 1:
        raise ValueError(f"{label}: expected one match, got {hits}")
    return result


def domestic_page(text, site):
    for pattern, value, label in (
        (r"<title>[^<]+</title>", f"<title>{site['title']}</title>", "title"),
        (r'<meta name="description" content="[^"]+">', f'<meta name="description" content="{site["description"]}">', "description"),
        (r'<meta property="og:title" content="[^"]+">', f'<meta property="og:title" content="{site["title"]}">', "Open Graph title"),
        (r'<meta property="og:description" content="[^"]+">', f'<meta property="og:description" content="{site["description"]}">', "Open Graph description"),
    ):
        text = swap_once(text, pattern, value, label)
    catalog = (SOURCE / "domestic.html").read_text()
    text = swap_once(
        text, r'<main[^>]+id="main"[^>]*>.*?</main>',
        f'<main class="catalog-main" id="main">\n{catalog}</main>',
        "homepage content", flags=re.S,
    )
    return text.replace("</head>", '  <link rel="stylesheet" href="/assets/catalog.css">\n</head>', 1)


def shop_page(text):
    # The legacy store script binds fields in this section. Keep the fields inert
    # so order lookup and the active checkout methods still initialize.
    return swap_once(
        text, r'<details class="section" id="usdtTopup">',
        '<details id="usdtTopup" hidden inert aria-hidden="true">',
        "legacy topup drawer",
    )


def compute_page(text, notice):
    text = swap_once(
        text, r'<h2>我的积分</h2><p>[^<]*</p>',
        f"<h2>我的积分</h2><p>{notice}</p>", "compute balance intro",
    )
    text = swap_once(
        text, r"<footer>.*?</footer>",
        '<footer><b>lain42.top</b> · 算力市场试用 · <a href="/help.html">订单帮助</a></footer>',
        "compute footer", flags=re.S,
    )
    text = swap_once(
        text, r"function renderRecharge\(\)\{.*?\n\}\n(?=function loadCredits)",
        'function renderRecharge(){\n  document.getElementById("rechargeBox").innerHTML = \'<p><a href="/help.html">历史订单与积分帮助</a></p>\';\n}\n',
        "compute recharge controls", flags=re.S,
    )
    text = swap_once(
        text, r"    var _wd=document.createElement.*?\n    document.getElementById\(\"creditBox\"\).appendChild\(_wd\);\n",
        "", "compute withdrawal form", flags=re.S,
    )
    text = swap_once(
        text, r'    document.getElementById\("wdGo"\).addEventListener.*?\n      \.catch\(function\(e\)\{alert\("失败: "\+e.message\)\}\);\}\);\n',
        "", "compute withdrawal handler", flags=re.S,
    )
    return text.replace("登录后查看积分与提现", "登录后查看积分")


def section(kind, name, fields):
    encoded = "\n".join(f"{key} = {json.dumps(value, ensure_ascii=False)}" for key, value in fields.items())
    return f"\n[{kind}.{name}]\n{encoded}\n"


def edge_config(text, policy):
    site = policy["site"]
    downloads = policy["downloads"]
    payment = policy["payment"]
    config = tomllib.loads(text)
    current = config["servers"]["https"]["locations"]
    fragment = ""

    for name, status, data, mime in (
        ("catalog_download_retired", 410, downloads["message"], "text/plain; charset=utf-8"),
        ("catalog_payment_unavailable", 403,
         json.dumps({"error": payment["message"], "message": payment["message"]}, ensure_ascii=False),
         "application/json; charset=utf-8"),
    ):
        plugin = {"category": "mock", "status": status, "data": data,
                  "headers": ["Cache-Control:no-store", f"Content-Type:{mime}"]}
        fragment += section("plugins", name, plugin)

    routes = {
        "catalog_dev_home": {
            "host": site["developer_host"], "path": "=/", "rewrite": "^/$ /catalog/developer.html",
            "plugins": ["studio_assets_dir", "site_security_headers"],
        },
        "catalog_dev_css": {
            "host": site["developer_host"], "path": "=/developer.css",
            "rewrite": "^/developer.css$ /assets/catalog.css",
            "plugins": ["studio_assets_dir", "site_security_headers"],
        },
        "catalog_compute_home": {
            "host": site["hosts"], "path": r"~^/compute(?:/(?:app|index\.html)?)?/?$",
            "rewrite": "^.*$ /catalog/compute.html", "plugins": ["studio_assets_dir", "site_security_headers"],
        },
        "catalog_old_download": {
            "host": site["hosts"], "path": downloads["path"], "plugins": ["catalog_download_retired"],
        },
        "catalog_store_payment": {
            "host": site["hosts"], "path": payment["store_path"], "plugins": ["catalog_payment_unavailable"],
        },
        "catalog_compute_payment": {
            "path": payment["compute_path"], "plugins": ["catalog_payment_unavailable"],
        },
    }
    if set(routes) & set(config["locations"]):
        raise ValueError("catalog routes already exist in edge configuration")
    for name, route in routes.items():
        fragment += section("locations", name, {"upstream": "placeholder", "weight": site["priority"], **route})

    start = text.index("[servers.https]")
    end_match = re.search(r"^\[", text[start + len("[servers.https]"):], flags=re.M)
    end = start + len("[servers.https]") + end_match.start() if end_match else len(text)
    https = swap_once(
        text[start:end], r"(?m)^locations\s*=\s*\[.*?\]",
        "locations = " + json.dumps([*current, *routes]),
        "HTTPS locations", flags=re.S,
    )
    candidate = text[:start] + https + text[end:] + fragment
    updated = tomllib.loads(candidate)
    if set(updated["locations"]) != set(config["locations"]) | set(routes):
        raise ValueError("unexpected change to location inventory")
    return candidate


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", type=Path)
    parser.add_argument("candidate", type=Path)
    args = parser.parse_args()
    snapshot, target = args.snapshot, args.candidate
    target.mkdir()
    policy = tomllib.loads((SOURCE / "policy.toml").read_text())
    (target / "index.html").write_text(domestic_page((snapshot / "index.html").read_text(), policy["site"]))
    (target / "shop.html").write_text(shop_page((snapshot / "shop.html").read_text()))
    (target / "compute.html").write_text(compute_page((snapshot / "compute.html").read_text(), policy["payment"]["compute_notice"]))
    (target / "pingap.toml").write_text(edge_config((snapshot / "pingap.toml").read_text(), policy))
    for name in ("developer.html", "catalog.css"):
        shutil.copyfile(SOURCE / name, target / name)


if __name__ == "__main__":
    main()
