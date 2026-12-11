export type SubscriptionFormat = "clash" | "shadowrocket";
export type ImportTarget = "verge" | "flclash" | "clashmeta";

export function subscriptionForFormat(source: string, format: SubscriptionFormat) {
  const url = new URL(source);
  url.searchParams.set("format", format);
  return url.href;
}

export function subscriptionImportUrl(subscriptionUrl: string, target: ImportTarget) {
  const query = new URLSearchParams({ url: subscriptionUrl, name: "Lilyco-Proxy" });
  switch (target) {
    case "verge":
      return `clash://install-config?${query}`;
    case "flclash":
      return `flclash://install-config?${query}`;
    case "clashmeta":
      // FlClash also handles clashmeta://. Target the official MetaCubeX package.
      return `intent://install-config?${query}#Intent;scheme=clashmeta;package=com.github.metacubex.clash.meta;end`;
  }
}
