import type { ImportTarget, SubscriptionFormat } from "./subscription";

// These types describe the data in web/client-guide.toml.
export type GuideClient = {
  name: string;
  download_url: string;
  download_label?: string;
  install_guide?: string;
  install_guide_label?: string;
  steps: string;
  format: SubscriptionFormat;
  import_target?: ImportTarget;
};

export type GuidePlatform = {
  id: "android" | "harmony" | "apple" | "desktop";
  title: string;
  note?: string;
  clients: GuideClient[];
};

type ClientGuide = {
  title: string;
  description: string;
  sign_in: string;
  copy: string;
  copy_label: string;
  manual_copy: string;
  manual: string;
  open_with: string;
  download: string;
  platforms: GuidePlatform[];
};

declare const __CLIENT_GUIDE__: ClientGuide;
export const clientGuide = __CLIENT_GUIDE__;
