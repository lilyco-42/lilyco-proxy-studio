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
    | "switch_language",
    string
  > & { names: string[]; details: string[] };

declare const __PORTAL__: Record<"zh" | "en", PortalCopy>;

export const portalCopy = __PORTAL__;
