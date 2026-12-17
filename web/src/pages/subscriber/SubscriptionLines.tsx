import { useState } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { API_BASE, copyText, formatBytes, formatDate, request, type SubscriptionLine } from "../../api";

type Props = {
  lines: SubscriptionLine[];
  token: string;
  refresh: () => Promise<void>;
  resetMain: () => Promise<void>;
};

export function SubscriptionLines({ lines, token, refresh, resetMain }: Props) {
  const [busy, setBusy] = useState(false);
  async function change(line: SubscriptionLine, action: "rename" | "pause" | "resume" | "reset") {
    if (busy) return;
    if (action === "reset" && line.main) return resetMain();
    const label = action === "rename" ? window.prompt("订阅名称（最多 32 字，留空恢复默认）", line.label) : undefined;
    if (label === null) return;
    if (action === "reset" && !window.confirm("重置后此链接和设备凭据失效，需重新导入。其他订阅不变。")) return;
    if (action === "pause" && !window.confirm("暂停后，使用此订阅的设备将在节点同步后停止联网。到期时间不变。")) return;
    setBusy(true);
    try {
      await request("/api/v1/me/subscriptions/change", {method:"POST",body:JSON.stringify({id:line.id,sub_token:token,action,label})});
      await refresh();
      toast.success(action === "reset" ? "链接已更新，请重新导入客户端" : "订阅已更新");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "更新失败，请刷新重试");
    } finally { setBusy(false); }
  }
  return <section className="space-y-4">
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-lg font-semibold">独立订阅 · {lines.length} 份</h2>
      <a href="#/vpn/plans" className="text-sm text-[#75d6b2] hover:underline">＋ 新购订阅</a>
    </div>
    <p className="text-sm leading-6 text-[#b4b4b4]">每份独立计量，用完后不会扣用其他订阅。原链接仍可用，主链接可登录账号，请勿分享。</p>
    <div className="grid gap-4 lg:grid-cols-2">
      {lines.map((s,i) => {
        const url = window.location.origin + API_BASE + s.path;
        const status = s.paused ? "已暂停" : s.expires <= Date.now()/1000 ? "已到期" :
          s.used >= s.total ? "已用完" : !s.enabled ? "已停用" : "运行中";
        const name = s.label || (s.main ? "主订阅" : "订阅 " + String(i+1).padStart(2,"0"));
        return <article key={s.id} className="min-w-0 rounded-2xl border border-white/10 bg-[#222] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="break-all font-semibold">{name} <span className="text-sm font-normal text-[#b4b4b4]">· {s.plan}{s.main && s.label ? " · 主链接" : ""}</span></h3>
            <span className={status==="运行中" ? "text-xs text-[#75d6b2]" : "text-xs text-amber-300"}>{status}</span>
          </div>
          <p className="mt-2 text-xs text-[#b4b4b4]">{formatDate(s.expires)} 到期{s.order_suffix && " · 订单尾号 " + s.order_suffix}</p>
          <div className="mt-5 flex flex-wrap justify-between gap-1 text-sm tabular-nums">
            <span>剩余 {formatBytes(Math.max(0,s.total-s.used))}</span>
            <span className="text-[#b4b4b4]">已用 {formatBytes(s.used)} / {formatBytes(s.total)}</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-[#75d6b2]" style={{width:Math.min(100,100*s.used/Math.max(1,s.total))+"%"}} />
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#171717] p-2 pl-3">
            <input aria-label={name+"订阅链接"} className="min-w-0 flex-1 truncate bg-transparent font-mono text-xs text-[#b4b4b4]" readOnly value={url} onFocus={e=>e.target.select()} />
            <button className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-2 text-xs font-medium text-black" onClick={()=>copyText(url,name+"链接")}><Copy size={14}/>复制</button>
          </div>
          <div className="mt-3 flex flex-wrap gap-5 text-xs text-[#ccc]">
            <button disabled={busy} className="py-2 hover:underline" onClick={()=>change(s,"rename")}>重命名</button>
            <button disabled={busy} className="py-2 hover:underline" onClick={()=>change(s,s.paused?"resume":"pause")}>{s.paused?"恢复":"暂停"}</button>
            <button disabled={busy} className="py-2 hover:underline" onClick={()=>change(s,"reset")}>重置链接</button>
          </div>
        </article>;
      })}
    </div>
  </section>;
}
