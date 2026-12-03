# 广告 / 遥测拦截与大陆直连规则集选型（2026-12-03）

## 目标

1. 减少代理额度消耗：拦截 IDE / 客户端后台遥测、广告 SDK、崩溃上报与埋点；
2. 大陆地区完整绕过：所有中国大陆域名（含长尾 .com）与 CN IP 走 DIRECT，
   不再依赖 `GEOIP,CN,DIRECT,no-resolve` 的域名解析盲区；
3. 不误杀业务：ChatGPT、GitHub、Gemini、Claude、OpenAI 等业务域名永不进入拦截集；
4. 许可证干净：商业闭源项目只使用 MIT / Apache-2.0 / BSD / WTFPL 等可商用规则数据；
5. 掉线可降级：规则源不可达时不能导致客户端整体不可用。

## 候选对比（实测于 2026-12-03）

| 规则集 | 许可证 | 规则量 | 覆盖我们 19 个遥测域 | 结论 |
| :--- | :--- | ---: | ---: | :--- |
| [anti-AD](https://github.com/privacy-protection-tools/anti-AD) | **MIT** | 100,562 | 12/19 | **采用**：许可干净、中文广告/追踪覆盖最好、持续更新 |
| [MetaCubeX category-ads-all](https://github.com/MetaCubeX/meta-rules-dat) | GPL-3.0 | 909 | 5/19 | 拒绝：GPL 传染风险 |
| [hagezi pro](https://github.com/hagezi/dns-blocklists) | GPL-3.0 | 224,023 | 14/19 | 拒绝：GPL；且客户端内存开销大 |
| [AWAvenue Ads Rule](https://github.com/TG-Twilight/AWAvenue-Ads-Rule) | GPL-3.0 | 980 | 3/19 | 拒绝：GPL |
| [Cats-Team AdRules](https://github.com/Cats-Team/AdRules) | main 分支产物为混合上游许可（0BSD 仅覆盖 script 分支） | 219,846 | 12/19 | 拒绝：产物许可不干净 |
| [v2fly/domain-list-community](https://github.com/v2fly/domain-list-community) | MIT | 视分类而定 | — | 备选：可补充全球广告分类 |
| [felixonmars/dnsmasq-china-list](https://github.com/felixonmars/dnsmasq-china-list) | **WTFPL-2.0** | 109,506 | — | **采用**：中国大陆域名直连，补齐长尾 .com |

> 覆盖率以本项目 `TELEMETRY_BLOCK_SUFFIXES` 的 19 个域名做后缀匹配统计；社区列表未覆盖的
> `play.googleapis.com`、`dc.services.visualstudio.com`、`cm.bilibili.com`、`mcs.doubao.com`
> 由项目内置精确清单补齐，因此最终覆盖为 19/19。

## 大陆地区绕过为什么需要两层

- `GEOIP,CN,DIRECT,no-resolve` 只对已经是 IP 的连接生效；域名请求因为 `no-resolve` 不会解析，
  未列入显式清单的国内 `.com`（如 meituan.com、dianping.com、ctrip.com、58.com、autohome.com）
  会漏到 `MATCH` 走代理，这是实测确认的漏洞。
- 第一层：`RULE-SET,cn-domains,DIRECT` 用 10.9 万条大陆域名做后缀匹配，不依赖 DNS 解析；
- 第二层：保留 `GEOIP,CN,DIRECT,no-resolve` 处理目标直接是 CN IP 的连接；
- 两层都放在最终 `MATCH` 之前，业务域名（ChatGPT / GitHub / Gemini 等）仍落到代理。

## 落地架构

- **自托管镜像**：服务器每日 04:17 运行 `scripts/sync_ad_rules.py`（按 `ghfast.top` →
  `gh-proxy.com` → jsDelivr / GitHub Raw 的镜像顺序回退），生成：
  - `data/rules/anti-ad.yaml` + `anti-ad-singbox.json`（广告 / 遥测拦截）
  - `data/rules/cn-domains.yaml` + `cn-domains-singbox.json`（中国大陆域名直连）
  - 各自的 `*.LICENSE.txt` / `*.meta.json`（MIT、WTFPL 归属与版本信息）
- **对外路径**：Rust 服务 `GET /rules/*`（经 Pingap 暴露为
  `https://lain42.top/proxy-studio/rules/*`）。
- **Clash**：订阅生成 `rule-providers.anti-ad` 与 `rule-providers.cn-domains`，
  规则顺序 `RULE-SET,anti-ad,🛡️ 遥测省流拦截` → `RULE-SET,cn-domains,DIRECT`；
  mihomo 在规则集下载失败时仍可启动，仅该条规则不生效，内置遥测清单与 `GEOIP,CN` 继续兜底。
- **sing-box**：订阅生成两个远程 `rule_set`（`format: source`），并启用
  `experimental.cache_file`；首次下载成功后，后续离线启动会使用本地缓存。
- **业务保护**：同步脚本会过滤 `PROTECTED_SUFFIXES`（OpenAI / GitHub / Google / Apple /
  Microsoft / Steam / Discord / YouTube / X / Telegram / Cloudflare）下的所有子域。

## 更新与验证

```bash
# 本机/服务器手动同步
python3 scripts/sync_ad_rules.py --out-dir /opt/lilyco-proxy-studio/data/rules

# 验证对外规则文件
curl -fsS https://lain42.top/proxy-studio/rules/anti-ad.meta.json
curl -fsS https://lain42.top/proxy-studio/rules/anti-ad.yaml | head

# 严格 YAML 校验 + 规则命中实测
python3 - <<'PY'
import urllib.request, yaml
url = "https://lain42.top/proxy-studio/studio/api/sub/<token>/clash"
cfg = yaml.safe_load(urllib.request.urlopen(url, timeout=10).read())
assert "anti-ad" in cfg["rule-providers"]
assert any(r == "RULE-SET,anti-ad,🛡️ 遥测省流拦截" for r in cfg["rules"])
print("clash rules:", len(cfg["rules"]))
PY
```

## 许可证归属

anti-AD 版权归其作者所有，采用 MIT License。完整许可证文本随规则文件一同发布在
`/proxy-studio/rules/anti-ad.LICENSE.txt`，本项目仅做格式转换与镜像分发。
