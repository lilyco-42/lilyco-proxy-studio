// Shared region detection and free mirror resolution for portal, tutorial,
// and download center so mainland China users never get stuck on slow R2
// international egress ("1 hour remaining" on APKs).

export const QUARK_ROOT_URL = "https://pan.quark.cn/s/bea1bbf2bd71";
export const QUARK_LINK_URL = "https://pan.quark.cn/s/fb28ddfc547a";
const QUARK_LINK_099_URL = "https://pan.quark.cn/s/10b8ce63f35f";
export const QUARK_APP_URL = "https://pan.quark.cn/s/abed67d7c946";
export const QUARK_CAMPUS_URL = "https://pan.quark.cn/s/b5c7aaddf366";

const QUARK_BY_ROUTE: Record<string, string> = {
  "/downloads/lilyco-link-android.apk": QUARK_LINK_URL,
  "/downloads/lilyco-link-0.9.11-android-arm64.apk": QUARK_LINK_URL,
  "/downloads/lilyco-link-0.9.10-android-arm64.apk": QUARK_LINK_URL,
  "/downloads/lilyco-link-0.9.9-android-arm64.apk": QUARK_LINK_099_URL,
  "/downloads/lilyco-link-0.9.8-android-arm64.apk": QUARK_LINK_099_URL,
  "/downloads/lilyco-link-windows-setup.exe": QUARK_LINK_URL,
  "/downloads/lilyco-link-macos-arm64.dmg": QUARK_LINK_URL,
  "/downloads/lilyco-link-macos.dmg": QUARK_LINK_URL,
  "/downloads/lilyco-link-linux.deb": QUARK_LINK_URL,
  "/downloads/lilyco42-app-android.apk": QUARK_APP_URL,
  "/downloads/lilyco42-app-0.5.0-android-universal.apk": QUARK_APP_URL,
  "/downloads/lilyco42-app-windows.msi": QUARK_APP_URL,
  "/campus/PaDouBuPao-v2.5.3-arm64-v8a.apk": QUARK_CAMPUS_URL,
};

export function detectMainlandRegion(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const meta = document
      .querySelector('meta[name="lyco-region"]')
      ?.getAttribute("content")
      ?.trim()
      .toUpperCase();
    if (meta === "CN") return true;
    if (meta && meta !== "ZZ") return false;
  } catch {
    /* ignore */
  }
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    if (
      tz === "Asia/Shanghai" ||
      tz === "Asia/Chongqing" ||
      tz === "Asia/Harbin" ||
      tz === "Asia/Urumqi"
    ) {
      return true;
    }
  } catch {
    /* ignore */
  }
  try {
    const langs =
      typeof navigator !== "undefined"
        ? (navigator.languages ?? [navigator.language])
        : [];
    return (
      langs.some((l) => /^zh[-_]?(?:Hans|CN|SG)?$/i.test(String(l))) ||
      /^zh[-_]CN/i.test(String(navigator.language || ""))
    );
  } catch {
    return false;
  }
}

export function resolveDownloadHref(route: string, isCN: boolean): string {
  if (isCN && QUARK_BY_ROUTE[route]) return QUARK_BY_ROUTE[route];
  return route;
}

export function resolveDownloadTarget(route: string, isCN: boolean): {
  href: string;
  external: boolean;
} {
  const href = resolveDownloadHref(route, isCN);
  return { href, external: href !== route };
}
