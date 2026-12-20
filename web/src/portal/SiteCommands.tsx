import { useNavigation } from "../lib/navigation";
import type { LucideIcon } from "lucide-react";
import {
  CommandPalette,
  commandLabels,
  type ClarityCommand,
} from "@lyco-team/lilyco-ui/clarity";
import {
  BookOpen,
  House,
  Languages,
  Moon,
  PanelsTopLeft,
  Sun,
} from "lucide-react";
import type { RoutePath } from "../lib/router";
import type { usePreferences } from "./preferences";
import { appCount, entries } from "./catalog";
import "@lyco-team/lilyco-ui/clarity.css";
import "./commands.css";

declare const __PORTAL__: Record<
  "zh" | "en",
  {
    names: string[];
    home: string;
    theme: string;
    apps: string;
    services: string;
    directory: string;
    commands: string;
    actions: string;
    switch_dark: string;
    switch_light: string;
    switch_language: string;
  }
>;

// Never put session data, order IDs or credentials in search labels or history.
export function SiteCommands({
  state,
  onNavigate,
  signedIn = false,
  adminNav = [],
}: {
  signedIn?: boolean;
  adminNav?: { path: RoutePath; label: string; icon: LucideIcon }[];
  state?: ReturnType<typeof usePreferences>;
  onNavigate?: (path: RoutePath) => void;
}) {
  const language = state?.language ?? "zh";
  const mode = state?.mode ?? "dark";
  const t = __PORTAL__[language];
  const other = language === "zh" ? "en" : "zh";
  const nodes = useNavigation(signedIn);
  const commands: ClarityCommand[] = entries
    .filter(({ href }) => !href.startsWith("/#/"))
    .map(({ id, href, Icon }) => ({
      id: href,
      label: t.names[id],
      group: id < appCount ? t.apps : t.services,
      keywords: [__PORTAL__[other].names[id]],
      icon: <Icon />,
      run: () => location.assign(href),
    }));
  for (const node of nodes) {
    const Icon = node.icon;
    if ("path" in node) {
      const legacy = entries.find(entry => entry.href === node.id);
      const aliases = legacy ? [__PORTAL__.zh.names[legacy.id], __PORTAL__.en.names[legacy.id]] : [];
      commands.push({
        id: node.id,
        label: language === "zh" ? node.label : node.english,
        group: t.services,
        keywords: [node.label, node.english, ...aliases, ...(node.keywords ?? [])],
        icon: <Icon />,
        run: () => onNavigate ? onNavigate(node.path) : location.assign("/#" + node.path),
      });
    } else {
      commands.push({ ...node, id: "action:" + node.id, group: t.actions, icon: <Icon /> });
    }
  }
  if (onNavigate) {
    for (const { path, label, icon: Icon } of adminNav) {
      commands.push({ id: "/#" + path, label, group: "管理后台", icon: <Icon />, run: () => onNavigate(path) });
    }
  }
  commands.push(
    {
      id: "directory",
      label: t.directory,
      group: t.apps,
      icon: <PanelsTopLeft />,
      run: () => location.assign("/apps/" + language + "/"),
    },
    {
      id: "tutorial",
      label: __BOOT__[language].tutorial,
      group: t.services,
      icon: <BookOpen />,
      keywords: [__BOOT__[other].tutorial],
      run: () => location.assign("/?setup=verge"),
    },
  );
  if (onNavigate || location.search) {
    commands.push({
      id: "home",
      label: t.home,
      group: t.actions,
      icon: <House />,
      run: () => location.assign("/"),
    });
  }
  if (state) {
    commands.push(
      {
        id: "theme",
        label: mode === "dark" ? t.switch_light : t.switch_dark,
        group: t.actions,
        keywords: [__PORTAL__.zh.theme, __PORTAL__.en.theme],
        icon: mode === "dark" ? <Sun /> : <Moon />,
        run: () => state.chooseMode(mode === "dark" ? "light" : "dark"),
      },
      {
        id: "language",
        label: t.switch_language,
        group: t.actions,
        keywords: [__PORTAL__[other].switch_language, "English", "中文"],
        icon: <Languages />,
        run: () => state.chooseLanguage(other),
      },
    );
  }
  return (
    <CommandPalette
      commands={commands}
      triggerLabel={t.commands}
      labels={commandLabels[language]}
      mode={mode}
      historyKey={adminNav.length ? "lyco.admin.commands.v1" : "lyco.portal.commands.v1"}
    />
  );
}
