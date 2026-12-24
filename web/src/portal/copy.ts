import type { PreferenceLabels } from "./preferences";

// TOML mirrors the existing app catalog followed by Studio links.
export type PortalCopy = PreferenceLabels & {
  opening: string;
  slow: string;
  explore: string;
  palette: string;
  tones: string[];
  top: string;
  home: string;
  headline: string;
  app_hosts: string[];
  app_tags: string[];
  service_tags: string[];
  ribbon_values: string[];
  ribbon_labels: string[];
  ribbon_descs: string[];
} & Record<
    | "title"
    | "intro"
    | "search"
    | "clear"
    | "empty"
    | "results"
    | "apps"
    | "directory"
    | "highlights"
    | "services"
    | "skip"
    | "lead"
    | "kicker"
    | "style_moji"
    | "style_night"
    | "switch_dark"
    | "switch_light"
    | "switch_language"
    | "filter_all"
    | "filter_apps"
    | "filter_creative"
    | "filter_services"
    | "nav_workspace"
    | "nav_create"
    | "open_nav"
    | "close_nav"
    | "collapse_nav"
    | "expand_nav"
    | "ai_draw_name"
    | "ai_draw_desc"
    | "ai_draw_tag"
    | "ai_draw_host"
    | "app_notice_badge"
    | "app_notice_title"
    | "app_notice_body"
    | "app_dl_btn"
    | "app_dl_android"
    | "app_dl_desktop"
    | "app_dl_all"
    | "app_dl_section"
    | "app_dl_card_android_title"
    | "app_dl_card_android_desc"
    | "app_dl_card_android_tag"
    | "app_dl_card_desktop_title"
    | "app_dl_card_desktop_desc"
    | "app_dl_card_desktop_tag",
    string
  > & { names: string[]; details: string[] };

declare const __PORTAL__: Record<"zh" | "en", PortalCopy>;

export const portalCopy = __PORTAL__;
