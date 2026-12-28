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
  cn_warn_items: string[];
  guide_step_badges: string[];
  guide_step_titles: string[];
  guide_step_descs: string[];
  need_badges: string[];
  need_titles: string[];
  need_descs: string[];
  need_primary_ctas: string[];
  need_secondary_ctas: string[];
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
    | "app_dl_card_desktop_tag"
    | "link_dl_android_title"
    | "link_dl_android_desc"
    | "link_dl_android_tag"
    | "link_dl_desktop_title"
    | "link_dl_desktop_desc"
    | "link_dl_desktop_tag"
    | "link_dl_btn"
    | "dl_center_title"
    | "dl_center_desc"
    | "dl_center_tag"
    | "dl_center_cta"
    | "cn_warn_badge"
    | "cn_warn_bar"
    | "cn_warn_bar_btn"
    | "cn_warn_title"
    | "cn_warn_subtitle"
    | "cn_warn_accept"
    | "cn_warn_leave"
    | "cn_warn_footer_link"
    | "cn_warn_left_msg"
    | "guide_section"
    | "guide_subtitle"
    | "guide_step1_cta"
    | "guide_step2_cta"
    | "guide_step2_alt"
    | "guide_step3_cta"
    | "guide_step3_alt"
    | "need_section"
    | "need_subtitle"
    | "need_guide_cta"
    | "guides_hub_cta"
    | "openapi_cta"
    | "hero_ai_cta",
    string
  > & { names: string[]; details: string[] };

declare const __PORTAL__: Record<"zh" | "en", PortalCopy>;

export const portalCopy = __PORTAL__;
