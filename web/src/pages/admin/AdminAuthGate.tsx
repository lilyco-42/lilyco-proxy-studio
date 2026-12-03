import { useState } from "react";
import { Lock, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "../../components/ui";

interface AdminAuthGateProps {
  onUnlock: (token: string) => Promise<void>;
}

export function AdminAuthGate({ onUnlock }: AdminAuthGateProps) {
  const [tokenInput, setTokenInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const tok = tokenInput.trim();
    if (!tok) return;
    setSubmitting(true);
    try {
      await onUnlock(tok);
      setTokenInput("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-10">
      <Card>
        <CardContent className="p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-300">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100">管理员鉴权</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                输入服务端配置的 Admin Token（X-Admin-Token）以进入后台
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="password"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="输入 PROXY_STUDIO_ADMIN_TOKEN…"
              autoComplete="current-password"
              className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3.5 font-mono text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={submitting || !tokenInput.trim()}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              <ShieldCheck className="h-4 w-4" />
              {submitting ? "验证中…" : "验证并解锁管理后台"}
            </button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
