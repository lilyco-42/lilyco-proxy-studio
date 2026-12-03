import { useState } from "react";
import { Package, Plus, Save, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { proxyApi, type PlanRecord } from "../../api";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  Table,
  TableBody,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
} from "../../components/ui";

interface AdminPlansPageProps {
  adminToken: string;
  plans: PlanRecord[];
  onRefresh: () => Promise<void>;
}

interface PlanDraft {
  name: string;
  price: string;
  gb: string;
  days: string;
  speed: string;
}

const INPUT_CLS =
  "h-9 rounded-xl border border-slate-700/80 bg-slate-950/75 px-3 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-indigo-500";
const CELL_INPUT_CLS =
  "h-8 rounded-lg border border-slate-700/80 bg-slate-950/80 px-2 font-mono text-xs text-slate-100 outline-none focus:border-indigo-500";

export function AdminPlansPage({ adminToken, plans, onRefresh }: AdminPlansPageProps) {
  const [drafts, setDrafts] = useState<Record<number, PlanDraft>>({});
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [price, setPrice] = useState("20");
  const [gb, setGb] = useState("150");
  const [days, setDays] = useState("30");
  const [speed, setSpeed] = useState("0");

  const getDraft = (p: PlanRecord): PlanDraft =>
    drafts[p.id] ?? {
      name: p.name,
      price: String(p.price_cny),
      gb: String(p.traffic_gb),
      days: String(p.duration_days),
      speed: String(p.speed_limit_mbps),
    };

  const setDraftField = (p: PlanRecord, field: keyof PlanDraft, value: string) => {
    const cur = getDraft(p);
    setDrafts((prev) => ({ ...prev, [p.id]: { ...cur, [field]: value } }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    try {
      await proxyApi.adminCreatePlan(adminToken, {
        code: code.trim(),
        name: name.trim(),
        tagline: tagline.trim() || "高速专线订阅套餐",
        price_cny: Number(price) || 15,
        traffic_gb: Number(gb) || 100,
        duration_days: Number(days) || 30,
        speed_limit_mbps: Number(speed) || 0,
        featured: false,
      });
      toast.success(`已新增套餐「${name.trim()}」`);
      setCode("");
      setName("");
      setTagline("");
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "新增套餐失败");
    }
  };

  const handleSave = async (p: PlanRecord) => {
    const d = getDraft(p);
    try {
      await proxyApi.adminUpdatePlan(adminToken, p.id, {
        name: d.name.trim() || p.name,
        price_cny: Number(d.price),
        traffic_gb: Number(d.gb),
        duration_days: Number(d.days),
        speed_limit_mbps: Number(d.speed),
      });
      toast.success(`已保存套餐「${d.name || p.name}」`);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "保存套餐失败");
    }
  };

  const handleToggle = async (p: PlanRecord, patch: { enabled?: boolean; featured?: boolean }) => {
    try {
      await proxyApi.adminUpdatePlan(adminToken, p.id, patch);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "更新状态失败");
    }
  };

  const handleDelete = async (p: PlanRecord) => {
    if (!window.confirm(`确认删除套餐「${p.name}」？`)) return;
    try {
      await proxyApi.adminDeletePlan(adminToken, p.id);
      toast.success(`已删除套餐 ${p.name}`);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "删除套餐失败");
    }
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title="新增订阅套餐"
          description="创建后即时同步至用户端商店，限速填 0 表示不限速"
          icon={<Plus className="h-4 w-4 text-indigo-400" />}
        />
        <CardContent>
          <form onSubmit={handleCreate} className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="代码 (quarter_300g)"
              className={`${INPUT_CLS} font-mono`}
            />
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="套餐名称"
              className={INPUT_CLS}
            />
            <input
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="副标题 / 卖点"
              className={INPUT_CLS}
            />
            <input
              type="number"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="价格 ¥"
              className={`${INPUT_CLS} font-mono`}
            />
            <input
              type="number"
              value={gb}
              onChange={(e) => setGb(e.target.value)}
              placeholder="流量 GB"
              className={`${INPUT_CLS} font-mono`}
            />
            <input
              type="number"
              value={days}
              onChange={(e) => setDays(e.target.value)}
              placeholder="天数"
              className={`${INPUT_CLS} font-mono`}
            />
            <div className="flex gap-2">
              <input
                type="number"
                value={speed}
                onChange={(e) => setSpeed(e.target.value)}
                placeholder="限速"
                title="限速 (Mbps, 0=不限速)"
                className={`${INPUT_CLS} w-20 font-mono`}
              />
              <button
                type="submit"
                className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                <Plus className="h-3.5 w-3.5" />
                新增
              </button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader
          title={`套餐列表 (${plans.length})`}
          description="支持行内直接修改名称、价格、流量、天数与限速并保存"
          icon={<Package className="h-4 w-4 text-cyan-400" />}
        />
        <CardContent>
          {plans.length === 0 ? (
            <EmptyState title="暂无套餐" description="请在上方表单创建首个商业套餐" />
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableTh>代码 / 名称</TableTh>
                  <TableTh>价格 (¥)</TableTh>
                  <TableTh>流量 (GB)</TableTh>
                  <TableTh>天数</TableTh>
                  <TableTh>限速 (Mbps)</TableTh>
                  <TableTh>状态</TableTh>
                  <TableTh className="text-right">操作</TableTh>
                </TableRow>
              </TableHead>
              <TableBody>
                {plans.map((p) => {
                  const d = getDraft(p);
                  return (
                    <TableRow key={p.id}>
                      <TableTd>
                        <input
                          value={d.name}
                          onChange={(e) => setDraftField(p, "name", e.target.value)}
                          className={`${CELL_INPUT_CLS} w-36 font-sans font-semibold`}
                        />
                        <div className="mt-0.5 font-mono text-[10px] text-slate-500">{p.code}</div>
                      </TableTd>
                      <TableTd>
                        <input
                          type="number"
                          step="0.01"
                          value={d.price}
                          onChange={(e) => setDraftField(p, "price", e.target.value)}
                          className={`${CELL_INPUT_CLS} w-20`}
                        />
                      </TableTd>
                      <TableTd>
                        <input
                          type="number"
                          value={d.gb}
                          onChange={(e) => setDraftField(p, "gb", e.target.value)}
                          className={`${CELL_INPUT_CLS} w-20`}
                        />
                      </TableTd>
                      <TableTd>
                        <input
                          type="number"
                          value={d.days}
                          onChange={(e) => setDraftField(p, "days", e.target.value)}
                          className={`${CELL_INPUT_CLS} w-16`}
                        />
                      </TableTd>
                      <TableTd>
                        <input
                          type="number"
                          value={d.speed}
                          onChange={(e) => setDraftField(p, "speed", e.target.value)}
                          className={`${CELL_INPUT_CLS} w-20`}
                        />
                      </TableTd>
                      <TableTd>
                        <div className="flex items-center gap-1.5">
                          <Badge tone={p.enabled ? "success" : "default"} dot>
                            {p.enabled ? "已上架" : "已下架"}
                          </Badge>
                          {p.featured && <Badge tone="purple">主推</Badge>}
                        </div>
                      </TableTd>
                      <TableTd className="text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleSave(p)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg bg-indigo-600 px-2.5 text-[11px] font-semibold text-white hover:bg-indigo-500"
                          >
                            <Save className="h-3 w-3" />
                            保存
                          </button>
                          <button
                            type="button"
                            title="切换主推标记"
                            onClick={() => void handleToggle(p, { featured: !p.featured })}
                            className={`h-8 rounded-lg border px-2 text-[11px] ${
                              p.featured
                                ? "border-indigo-500/40 bg-indigo-500/15 text-indigo-300"
                                : "border-slate-700 bg-slate-800 text-slate-400 hover:text-slate-200"
                            }`}
                          >
                            <Star className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggle(p, { enabled: !p.enabled })}
                            className="h-8 rounded-lg border border-slate-700 bg-slate-800 px-2.5 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
                          >
                            {p.enabled ? "下架" : "上架"}
                          </button>
                          <button
                            type="button"
                            title="删除套餐"
                            onClick={() => void handleDelete(p)}
                            className="h-8 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 text-rose-400 hover:bg-rose-500/20"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </TableTd>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
