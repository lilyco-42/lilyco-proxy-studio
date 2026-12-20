import { Activity, BookOpen, Globe, ShieldCheck, Sparkles, UserRound, Wallet, type LucideIcon } from "lucide-react";
import type { RoutePath } from "./router";
import { resourcesCatalog } from "./resources";
// Mirror of Lilyco UI web/src/clarity/registry.ts until the next npm release.
import { createCommandRegistry } from "../vendor/lilyco-registry";

type Base = { label: string; icon: LucideIcon; keywords?: string[]; requiresAuth?: boolean };
type Service = Base & { path: Exclude<RoutePath, `/admin/${string}`>; english: string };
type Action = Base & { id: string; run: () => void };
export type NavigationNode = (Service & { id: string }) | Action;

const services: Service[] = [
  { path: "/resources", label: resourcesCatalog.title, english: "Account center", icon: UserRound, keywords: ["账号中心", "账户", "密码", "zhanghaozhongxin", "zhzx"] },
  { path: "/wallet", label: "钱包充值", english: "Wallet top-up", icon: Wallet, keywords: ["余额", "积分", "支付宝", "微信", "爱发电", "qianbao", "chongzhi", "qbcz"] },
  { path: "/memberships", label: "应用会员", english: "App memberships", icon: Sparkles, keywords: ["兑换", "激活", "yingyonghuiyuan", "yyhy"] },
  { path: "/home", label: "我的订阅", english: "My subscription", icon: Activity, keywords: ["订阅链接", "wodedingyue", "wddy"] },
  { path: "/vpn/plans", label: "VPN 套餐", english: "VPN plans", icon: ShieldCheck, keywords: ["购买", "续费", "taocan"] },
  { path: "/nodes", label: "节点状态", english: "Node status", icon: Globe, keywords: ["线路", "延迟", "jiedianzhuangtai", "jdzt"] },
  { path: "/guide", label: "使用引导", english: "Client guide", icon: BookOpen, keywords: ["配置", "教程", "shiyongyindao", "syyd"] },
];

export const navigation = createCommandRegistry<NavigationNode>([
  ...services.map(item => ({ ...item, id: "/#" + item.path })),
  {
    id: "external:ai-image",
    label: "AI 绘图",
    icon: Sparkles,
    keywords: ["生图", "画画", "flux", "nano banana", "draw", "ai绘图", "2x"],
    run: () => {
      if (typeof window !== "undefined") window.location.assign("https://draw.lilyco42.top/");
    },
  },
]);
export function useNavigation(signedIn: boolean) {
  return navigation.useCommands(item => !item.requiresAuth || signedIn);
}
