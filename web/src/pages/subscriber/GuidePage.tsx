import { BookOpen, Copy, Download } from "lucide-react";
import { copyText } from "../../api";
import { Card, CardContent, CardHeader } from "../../components/ui";

const androidDownloadUrl = "https://github.com/lilyco-42/lilyco-proxy-studio/releases/download/android-v0.1.1/Lilyco-Proxy-0.1.1-android-arm64.apk";
const desktopDownloadUrl = "https://github.com/lilyco-42/lilyco-proxy-studio/releases/tag/client-v0.1.0";

export function GuidePage({ fullSubUrl }: { fullSubUrl?: string }) {
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title="Lilyco Proxy 客户端"
          description="登录、购买套餐和连接代理都可以在应用内完成。"
          icon={<Download className="h-4 w-4 text-[#ececec]" />}
        />
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <a href={androidDownloadUrl} target="_blank" rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-4 text-base font-medium text-[#171717]">
              <Download className="h-4 w-4" />
              下载 Android ARM64
            </a>
            <a href={desktopDownloadUrl} target="_blank" rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/15 px-4 text-base">
              <Download className="h-4 w-4" />
              下载 Windows 和 Linux
            </a>
          </div>
          <ol className="list-decimal space-y-2 pl-5 text-sm text-[#b4b4b4]">
            <li>Android ARM64 设备安装 APK。Windows 和 Linux 解压便携包后运行 Lilyco Proxy。</li>
            <li>使用已有邮箱或订阅令牌登录。在「套餐与充值」可开通套餐并查询到账。</li>
            <li>Android 点击「连接 VPN」。桌面端点击「连接代理」，把显示的 HTTP / SOCKS5 地址填入需要使用代理的应用。</li>
          </ol>
        </CardContent>
      </Card>
      {fullSubUrl && (
        <Card>
          <CardHeader title="已有客户端" icon={<BookOpen className="h-4 w-4 text-[#ececec]" />} />
          <CardContent>
            <button type="button" onClick={() => copyText(fullSubUrl, "订阅链接")}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/15 px-4 text-base">
              <Copy className="h-4 w-4" />
              复制订阅链接
            </button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
