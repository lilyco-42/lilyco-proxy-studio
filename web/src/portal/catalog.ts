import {
  Activity,
  BookOpen,
  CodeXml,
  Wallet,
  Store,
  Sparkles,
  Download,
  Globe,
  Images,
  Music2,
  Route,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { resourcesCatalog } from "../lib/resources";

const icons = [
  BookOpen,
  Music2,
  Images,
  Route,
  Activity,
  ShieldCheck,
  Globe,
  Download,
  UserRound,
  CodeXml,
  Wallet,
  Sparkles,
  Store,
];

export const destinations = [
  ...resourcesCatalog.items.map((item) => item.href),
  "/campus/",
  "/#/home",
  "/#/vpn/plans",
  "/#/nodes",
  "/#/guide",
  "/#/resources",
  "/docs",
  "/#/wallet",
  "/#/memberships",
  "/market/",
];

export const appCount = resourcesCatalog.items.length + 1;
export const entries = destinations.map((href, id) => ({
  href,
  id,
  Icon: icons[id],
}));
