import { BookOpen, Copy, Download, Zap } from "lucide-react";
import { copyText } from "../../api";
import { Card, CardContent, CardHeader } from "../../components/ui";

const desktopDownloadUrl = "https://github.com/clash-verge-rev/clash-verge-rev/releases";
const androidDownloadUrl = "https://github.com/MetaCubeX/ClashMetaForAndroid/releases";

export function clashImportUrl(subscriptionUrl: string) {
  const query = new URLSearchParams({ url: subscriptionUrl, name: "Lilyco-Proxy" });
  return `clash://install-config?${query}`;
}

export function GuidePage({ fullSubUrl }: { fullSubUrl?: string }) {
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title="Clash 客户端"
          description="按设备下载客户端，然后导入 Lilyco 订阅。"
          icon={<Download className="h-4 w-4 text-[#ececec]" />}
        />
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <h3 className="text-sm font-medium">Windows / macOS / Linux</h3>
            <a href={desktopDownloadUrl} target="_blank" rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-4 text-base font-medium text-[#171717]">
              <Download className="h-4 w-4" />
              下载 Clash Verge Rev
            </a>
            <p className="text-sm text-[#b4b4b4]">安装后可一键导入订阅，也可以在客户端中粘贴订阅链接。</p>
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium">Android</h3>
            <a href={androidDownloadUrl} target="_blank" rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-4 text-base font-medium text-[#171717]">
              <Download className="h-4 w-4" />
              下载 Clash Meta for Android
            </a>
            <p className="text-sm text-[#b4b4b4]">安装后，在客户端的配置页面通过 URL 导入订阅链接。</p>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader title="导入订阅" icon={<BookOpen className="h-4 w-4 text-[#ececec]" />} />
        <CardContent className="flex flex-wrap gap-2">
          {fullSubUrl ? (
            <>
              <a href={clashImportUrl(fullSubUrl)}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-4 text-base text-[#171717]">
                <Zap className="h-4 w-4" />
                一键导入 Clash Verge
              </a>
              <button type="button" onClick={() => copyText(fullSubUrl, "订阅链接")}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/15 px-4 text-base">
                <Copy className="h-4 w-4" />
                复制订阅链接
              </button>
            </>
          ) : (
            <a href="#/home" className="inline-flex min-h-11 items-center text-base text-[#75d6b2] underline">
              登录后获取订阅链接
            </a>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
