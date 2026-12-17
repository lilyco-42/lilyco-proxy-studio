import { resourcesCatalog } from "./resources";
import { useEffect, useState } from "react";

export type RoutePath =
  | "/home"
  | "/wallet"
  | "/memberships"
  | "/vpn/plans"
  | "/nodes"
  | "/guide"
  | "/resources"
  | "/admin/overview"
  | "/admin/plans"
  | "/admin/nodes"
  | "/admin/commerce"
  | "/admin/payments"
  | "/admin/points"
  | "/admin/wallet-audit"
  | "/admin/accounts"
  | "/admin/labs"
  | "/admin/labs/witch"
  | "/admin/roles"
  | "/admin/users"
  | "/admin/audit";

export interface RouteMeta {
  path: RoutePath;
  title: string;
  subtitle: string;
  section: "subscriber" | "admin";
}

export const ROUTES: Record<RoutePath, RouteMeta> = {
  "/home": {
    path: "/home",
    title: "我的订阅",
    subtitle: "专线状态、实时流量账本与客户端一键导入",
    section: "subscriber",
  },
  "/wallet": {
    path: "/wallet",
    title: "Lilyco 钱包",
    subtitle: "充值积分与交易明细",
    section: "subscriber",
  },
  "/memberships": {
    path: "/memberships",
    title: "应用会员",
    subtitle: "兑换会员、查看记录与激活权益",
    section: "subscriber",
  },
  "/vpn/plans": {
    path: "/vpn/plans",
    title: "VPN 套餐",
    subtitle: "选择高速专线套餐，支持优惠码自动折算",
    section: "subscriber",
  },
  "/nodes": {
    path: "/nodes",
    title: "节点状态",
    subtitle: "全网在线线路与实时延迟负载监测",
    section: "subscriber",
  },
  "/guide": {
    path: "/guide",
    title: "使用引导",
    subtitle: "Clash Verge / FlClash / Shadowrocket 极速配置",
    section: "subscriber",
  },
  "/resources": {
    path: "/resources",
    title: resourcesCatalog.title,
    subtitle: "",
    section: "subscriber",
  },
  "/admin/overview": {
    path: "/admin/overview",
    title: "运营概览",
    subtitle: "核心营收、活跃用户与待确认收款队列",
    section: "admin",
  },
  "/admin/plans": {
    path: "/admin/plans",
    title: "套餐管理",
    subtitle: "套餐 CRUD、定价策略、流量额度与上下架控制",
    section: "admin",
  },
  "/admin/nodes": {
    path: "/admin/nodes",
    title: "节点与流量",
    subtitle: "线路增删启停、主动测速巡检与全网流量消费统计",
    section: "admin",
  },
  "/admin/commerce": {
    path: "/admin/commerce",
    title: "订单 · 工单 · 卡密",
    subtitle: "订单确认发货、工单客服处理与礼品卡批量发卡",
    section: "admin",
  },
  "/admin/payments": {path:"/admin/payments",title:"积分充值",subtitle:"各渠道充值订单与付款状态",section:"admin"},
  "/admin/points": {path:"/admin/points",title:"积分流水",subtitle:"积分入账、消费与变动后余额",section:"admin"},
  "/admin/wallet-audit": {path:"/admin/wallet-audit",title:"钱包审计",subtitle:"支付与购买事件",section:"admin"},
  "/admin/accounts": {path: "/admin/accounts",title:"统一账号管理",subtitle:"账号、权益、流水与登录状态",section:"admin"},
  "/admin/labs": {path:"/admin/labs",title:"灰度测试中心",subtitle:"仅管理员可见",section:"admin"},
  "/admin/labs/witch": {path:"/admin/labs/witch",title:"魔女动效",subtitle:"Lilyco UI · 动效测试",section:"admin"},
  "/admin/roles": {path: "/admin/roles",title:"权限管理",subtitle:"角色、授权与撤销",section:"admin"},
  "/admin/users": {
    path: "/admin/users",
    title: "用户与营销",
    subtitle: "用户额度调配、优惠码与全站公告发布",
    section: "admin",
  },
  "/admin/audit": {
    path: "/admin/audit",
    title: "审计日志",
    subtitle: "管理员关键操作流水追踪与检索",
    section: "admin",
  },
};

function parseHash(): RoutePath {
  const raw = window.location.hash.replace(/^#/, "").split("?", 1)[0].trim();
  const payment = new URLSearchParams(window.location.search);
  if (raw === "/shop" || raw === "/wallet" || !raw) {
    const query = new URLSearchParams(location.hash.split("?")[1]);
    for (const key of ["order_no", "out_trade_no"]) {
      const value = query.get(key);
      if (value && !payment.has(key)) { payment.set(key, value); query.delete(key); }
    }
    const returning = payment.has("order_no") || payment.has("out_trade_no");
    if (raw === "/shop" || returning) {
      const route = returning || query.has("pack") || query.get("tab") === "wallet" ? "/wallet"
        : query.has("sku") || query.get("tab") === "ecosystem" ? "/memberships" : "/vpn/plans";
      query.delete("tab");
      const url = new URL(location.href);
      url.search = payment.toString();
      url.hash = route + (query.size ? "?" + query : "");
      history.replaceState(history.state, "", url);
      return route;
    }
  }
  if (raw === "" || raw === "/") return "/home";
  if (raw === "/admin/accounts") {
    const channel = new URLSearchParams(location.hash.split("?")[1]).get("channel");
    if (channel && ["afdian","wechat","alipay"].includes(channel)) {
      history.replaceState(history.state,"","#/admin/payments?channel="+channel);
      return "/admin/payments";
    }
  }
  if (raw === "/admin") return "/admin/accounts";
  if (raw in ROUTES) return raw as RoutePath;
  return "/home";
}

export function navigate(path: RoutePath): void {
  const target = `#${path}`;
  if (window.location.hash !== target) {
    window.location.hash = target;
  }
}

export function useHashRoute(): [RoutePath, (path: RoutePath) => void] {
  const [route, setRoute] = useState<RoutePath>(() => parseHash());

  useEffect(() => {
    if (!window.location.hash) {
      window.location.hash = `#${parseHash()}`;
    }
    const onHashChange = () => setRoute(parseHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  return [route, navigate];
}
