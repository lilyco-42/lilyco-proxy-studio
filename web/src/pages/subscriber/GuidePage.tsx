import { useState } from "react";
import { BookOpen, Copy, Download, Zap } from "lucide-react";
import { copyText } from "../../api";
import { Card, CardContent, CardHeader } from "../../components/ui";

type GuideOs = "desktop" | "android" | "ios";

interface GuidePageProps {
  fullSubUrl: string;
}

export function GuidePage({ fullSubUrl }: GuidePageProps) {
  const [guideOs, setGuideOs] = useState<GuideOs>("desktop");
  const clashVergeUri = `clash://install-config?url=${encodeURIComponent(fullSubUrl)}&name=${encodeURIComponent("Lilyco-Proxy")}`;

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title="客户端配置与 Clash Verge 使用引导"
          description="按设备类型切换教程，30 秒完成导入并实时同步剩余流量与到期日"
          icon={<BookOpen className="h-4 w-4 text-[#ececec]" />}
          action={
            <div className="inline-flex rounded-xl border border-white/[0.08] bg-[#171717] p-1">
              {(
                [
                  { id: "desktop", label: "Windows / macOS / Linux" },
                  { id: "android", label: "Android (FlClash)" },
                  { id: "ios", label: "iOS (Shadowrocket)" },
                ] as const
              ).map((os) => (
                <button
                  key={os.id}
                  type="button"
                  onClick={() => setGuideOs(os.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    guideOs === os.id
                      ? "bg-white text-[#171717]"
                      : "text-[#9b9b9b] hover:text-[#d4d4d4]"
                  }`}
                >
                  {os.label}
                </button>
              ))}
            </div>
          }
        />
      </Card>

      {guideOs === "desktop" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Card>
            <CardContent>
              <div className="font-mono text-[11px] font-bold text-[#ececec]">STEP 01 · 下载</div>
              <h3 className="mt-1.5 text-sm font-bold text-[#ececec]">安装 Clash Verge Rev</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#9b9b9b]">
                推荐使用开源 Mihomo 内核的 Clash Verge Rev，原生支持本平台下发的字节级流量进度条与自动更新。
              </p>
              <a
                href="https://github.com/clash-verge-rev/clash-verge-rev/releases"
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-[#ececec] hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                GitHub 官方下载
              </a>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <div className="font-mono text-[11px] font-bold text-cyan-400">STEP 02 · 导入</div>
              <h3 className="mt-1.5 text-sm font-bold text-[#ececec]">一键唤起或手动粘贴</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#9b9b9b]">
                点击下方按钮直接唤起 Clash Verge；若浏览器拦截，复制订阅链接 → 左侧「订阅」→ 粘贴 URL 导入。
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href={clashVergeUri}
                  className="inline-flex items-center gap-1 rounded-xl rounded-full bg-white px-3.5 py-2 text-xs font-medium text-[#171717] hover:bg-[#e3e3e3]"
                >
                  <Zap className="h-3.5 w-3.5" />
                  一键导入
                </a>
                <button
                  type="button"
                  onClick={() => copyText(fullSubUrl, "订阅链接")}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-[#d4d4d4] hover:bg-slate-700"
                >
                  <Copy className="h-3.5 w-3.5" />
                  复制链接
                </button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <div className="font-mono text-[11px] font-bold text-emerald-400">STEP 03 · 启用</div>
              <h3 className="mt-1.5 text-sm font-bold text-[#ececec]">开启系统代理 & 核对额度</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#9b9b9b]">
                在「设置」中打开「系统代理」。订阅卡片会自动显示精确的已用 / 总流量与到期日期，续费后刷新即刻同步。
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {guideOs === "android" && (
        <Card>
          <CardContent className="space-y-2 text-xs leading-relaxed text-[#b4b4b4]">
            <h3 className="text-sm font-bold text-[#ececec]">
              Android 推荐使用 FlClash / Clash Meta for Android
            </h3>
            <ol className="list-decimal space-y-2 pl-4 text-[#9b9b9b]">
              <li>下载安装 FlClash（基于 Mihomo 内核，完整支持 Subscription-Userinfo 额度展示）。</li>
              <li>复制订阅链接，打开 FlClash → 配置 → 通过 URL 导入并粘贴。</li>
              <li>回到首页点击右下角启动按钮即可自动测速连接。</li>
            </ol>
          </CardContent>
        </Card>
      )}

      {guideOs === "ios" && (
        <Card>
          <CardContent className="space-y-2 text-xs leading-relaxed text-[#b4b4b4]">
            <h3 className="text-sm font-bold text-[#ececec]">
              iOS 推荐使用 Shadowrocket（小火箭）或 Stash
            </h3>
            <ol className="list-decimal space-y-2 pl-4 text-[#9b9b9b]">
              <li>在非国区 App Store 安装 Shadowrocket 或 Stash。</li>
              <li>复制本平台订阅链接 → 右上角 + → 类型选择「Subscribe」→ 粘贴 URL 并保存。</li>
              <li>开启顶部连接开关，下滑刷新订阅即可同步最新流量与到期时间。</li>
            </ol>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
