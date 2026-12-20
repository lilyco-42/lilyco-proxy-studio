export type SubscriptionFormat = "clash" | "shadowrocket";
export type ImportTarget = "verge" | "flclash" | "clashmeta";

export function subscriptionForFormat(
  source: string,
  format: SubscriptionFormat,
) {
  const url = new URL(source);
  url.searchParams.set("format", format);
  return url.href;
}

export function subscriptionImportUrl(
  subscriptionUrl: string,
  target: ImportTarget,
) {
  const query = new URLSearchParams({
    url: subscriptionUrl,
    name: "Lilyco-Proxy",
  });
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

export const subscriptionOrigins = [
  "https://sub.lilyco42.top",
  "https://sub2.lilyco42.top:8443",
  "https://subhk.lilyco42.top:8443",
] as const;

export function subscriptionLinks(path: string) {
  const source = new URL(path, window.location.origin);
  const token =
    source.searchParams.get("token") ||
    source.pathname.match(/\/sub\/([\w-]+)/)?.[1];
  if (!token) return [];
  return subscriptionOrigins.map((origin) => {
    const url = new URL("/api/v1/client/subscribe", origin);
    url.searchParams.set("token", token);
    return url.href;
  });
}

export async function probeEntry(origin: string, signal: AbortSignal) {
  const started = performance.now();
  const response = await fetch(origin + "/api/v1/client/subscribe?probe=1", {
    signal,
    credentials: "omit",
    cache: "no-store",
    referrerPolicy: "no-referrer",
    redirect: "error",
  });
  const data = await response.json();
  if (
    !response.ok ||
    data.ok !== true ||
    data.service !== "lilyco-subscription"
  )
    throw new Error("不可用");
  return Math.max(1, Math.round(performance.now() - started));
}
