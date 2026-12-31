import catalog from "./downloads-catalog.json" with { type: "json" };

// Public release paths point to curated objects in the private R2 bucket.
// Never treat the requested path as an arbitrary R2 object key.
// Value shape: { key, filename?, zst?, gz? }
// Pre-compressed zstd/gzip streams are only attached when empirical savings >= 10%
// (already-compressed binaries like ZIP/APK-deflate/DMG/EXE serve raw + HTTP Range resume).
export const releases = new Map([
  // Lilyco Link v0.9.11 (core R2-hosted binaries; legacy v0.9.10 / v0.9.9 / v0.9.8 routes preserved)
  [
    "/downloads/lilyco-link-android.apk",
    {
      key: "link/lilyco-link-0.9.11-android-arm64.apk",
      filename: "lilyco-link-0.9.11-android-arm64.apk",
    },
  ],
  [
    "/downloads/lilyco-link-0.9.11-android-arm64.apk",
    {
      key: "link/lilyco-link-0.9.11-android-arm64.apk",
      filename: "lilyco-link-0.9.11-android-arm64.apk",
    },
  ],
  [
    "/downloads/lilyco-link-0.9.10-android-arm64.apk",
    {
      key: "link/lilyco-link-0.9.10-android-arm64.apk",
      filename: "lilyco-link-0.9.10-android-arm64.apk",
    },
  ],
  [
    "/downloads/lilyco-link-0.9.9-android-arm64.apk",
    {
      key: "link/lilyco-link-0.9.9-android-arm64.apk",
      filename: "lilyco-link-0.9.9-android-arm64.apk",
    },
  ],
  [
    "/downloads/lilyco-link-0.9.8-android-arm64.apk",
    {
      key: "link/lilyco-link-0.9.8-android-arm64.apk",
      filename: "lilyco-link-0.9.8-android-arm64.apk",
    },
  ],
  [
    "/downloads/lilyco-link-windows-setup.exe",
    {
      key: "link/lilyco-link-0.9.11-windows-amd64-setup.exe",
      filename: "lilyco-link-0.9.11-windows-amd64-setup.exe",
    },
  ],
  [
    "/downloads/lilyco-link-macos-arm64.dmg",
    {
      key: "link/lilyco-link-0.9.11-macos-arm64.dmg",
      filename: "lilyco-link-0.9.11-macos-arm64.dmg",
    },
  ],
  [
    "/downloads/lilyco-link-macos.dmg",
    {
      key: "link/lilyco-link-0.9.10-macos-amd64.dmg",
      filename: "lilyco-link-0.9.10-macos-amd64.dmg",
    },
  ],
  [
    "/downloads/lilyco-link-linux.deb",
    {
      key: "link/lilyco-link-0.9.11-linux-amd64.deb",
      filename: "lilyco-link-0.9.11-linux-amd64.deb",
    },
  ],
  [
    "/downloads/lilyco-link-SHA256SUMS.txt",
    {
      key: "link/Lilyco-Link-0.9.11-SHA256SUMS.txt",
      filename: "Lilyco-Link-0.9.11-SHA256SUMS.txt",
    },
  ],
  // Lilyco App v0.5.2 (core R2-hosted binaries; legacy v0.5.0 route preserved)
  [
    "/downloads/lilyco42-app-0.5.0-android-universal.apk",
    {
      key: "app/b1d7579e436f8f156622c5b01c6fbb0d604e681c42e63daaa401ee996393c935.apk",
      filename: "lilyco42-app-0.5.0-android-universal.apk",
    },
  ],
  [
    "/downloads/lilyco42-app-0.5.2-android-universal.apk",
    {
      key: "app/48853b1508b991b30bd36e036eaf32b26a9c9801733b9bb9e4ce2f3b2504e583.apk",
      filename: "lilyco42-app-0.5.2-android-universal.apk",
    },
  ],
  [
    "/downloads/lilyco42-app-android.apk",
    {
      key: "app/48853b1508b991b30bd36e036eaf32b26a9c9801733b9bb9e4ce2f3b2504e583.apk",
      filename: "lilyco42-app-0.5.2-android-universal.apk",
    },
  ],
  [
    "/downloads/lilyco42-app-windows.msi",
    {
      key: "app/5dff330800879e3a5bf0065d8f2b5526b0537a28cd3af524b9d9669637fcd18a.msi",
      filename: "lilyco42-app-0.5.2-windows-x86_64.msi",
    },
  ],
  // Lilyco Cursor Clipper Chrome / Edge Extension
  [
    "/downloads/LilycoCursorClipper-v1.0.0.zip",
    {
      key: "tools/LilycoCursorClipper-v1.0.0.zip",
      filename: "LilycoCursorClipper-v1.0.0.zip",
    },
  ],
  // Campus APKs
  [
    "/campus/PaDouBuPao-v2.5.1-arm64-v8a.apk",
    {
      key: "campus/0b854ede5a55acc9db41cb5bf29430f2ed5ef25f0afa2cb9efc83d15e834c1ad.apk",
      filename: "PaDouBuPao-v2.5.1-arm64-v8a.apk",
    },
  ],
  [
    "/campus/PaDouBuPao-v2.5.2-arm64-v8a.apk",
    {
      key: "campus/e2b39078202bd806cc01061f4877624bdac35a8bf1f0e809c6a090cf08d0a966.apk",
      filename: "PaDouBuPao-v2.5.2-arm64-v8a.apk",
    },
  ],
  [
    "/campus/PaDouBuPao-v2.5.3-arm64-v8a.apk",
    {
      key: "campus/25166521ca74678727ef71e3d7906d161f0dda9e9ed3ed54700a085c1c9d07c6.apk",
      filename: "PaDouBuPao-v2.5.3-arm64-v8a.apk",
    },
  ],
  // Legacy proxy configs
  ["/lyco/clash", { key: "legacy/clash-lain42.yaml" }],
  ["/lyco/clash/", { key: "legacy/clash-lain42.yaml" }],
  ["/lyco/v2rayn-free", { key: "legacy/v2rayn-free.txt" }],
  ["/lyco/v2rayn-free/", { key: "legacy/free-proxy-links.html" }],
  ["/lyco/v2rayn-free/raw", { key: "legacy/v2rayn-free.raw.txt" }],
  ["/lyco/v2rayn-free/all", { key: "legacy/v2rayn-free-all.txt" }],
  ["/lyco/v2rayn-free/json", { key: "legacy/public-full-catalog.json" }],
  ["/downloads/clash-lain42.yaml", { key: "legacy/clash-lain42.yaml" }],
  ["/downloads/clash-seattle-final.yaml", { key: "legacy/clash-seattle-final.yaml" }],
  ["/downloads/free-proxy-links.html", { key: "legacy/free-proxy-links.html" }],
  ["/downloads/public-full-catalog.json", { key: "legacy/public-full-catalog.json" }],
  ["/downloads/v2rayn-free.txt", { key: "legacy/v2rayn-free.txt" }],
  ["/downloads/v2rayn-free.raw.txt", { key: "legacy/v2rayn-free.raw.txt" }],
  ["/downloads/v2rayn-free-all.txt", { key: "legacy/v2rayn-free-all.txt" }],
]);

function contentTypeFor(key, object) {
  if (key.endsWith(".apk")) return "application/vnd.android.package-archive";
  if (key.endsWith(".yaml")) return "text/x-yaml; charset=utf-8";
  if (key.endsWith(".html")) return "text/html; charset=utf-8";
  if (key.endsWith(".json")) return "application/json; charset=utf-8";
  if (key.endsWith(".txt")) return "text/plain; charset=utf-8";
  if (key.endsWith(".dmg")) return "application/x-apple-diskimage";
  if (key.endsWith(".msi")) return "application/x-msi";
  if (key.endsWith(".zip")) return "application/zip";
  if (key.endsWith(".deb")) return "application/vnd.debian.binary-package";
  if (key.endsWith(".exe") || key.endsWith(".AppImage"))
    return "application/octet-stream";
  if (object?.httpMetadata?.contentType) return object.httpMetadata.contentType;
  return "application/vnd.android.package-archive";
}

function pickEncoding(request, entry) {
  // Never wrap binary installers/archives in pre-compressed Content-Encoding:
  // Android DownloadManager/WebViews can save raw .gz/.zst bytes as .apk, and
  // Cloudflare Workers require encodeBody:"manual" or they double-compress.
  if (/\.(?:apk|dmg|msi|exe|deb|zip|AppImage)$/i.test(entry.key || "")) {
    return null;
  }
  const url = new URL(request.url);
  const forced = (url.searchParams.get("encoding") || "").toLowerCase();
  if (forced === "raw" || forced === "identity") return null;
  if (forced === "zstd" && entry.zst) return { enc: "zstd", key: entry.zst };
  if (forced === "gzip" && entry.gz) return { enc: "gzip", key: entry.gz };
  if (request.headers.has("Range")) return null;
  const accept = (request.headers.get("Accept-Encoding") || "").toLowerCase();
  if (entry.zst && /\bzstd\b/.test(accept))
    return { enc: "zstd", key: entry.zst };
  if (entry.gz && /\bgzip\b/.test(accept))
    return { enc: "gzip", key: entry.gz };
  return null;
}

export function appLatestManifest(request) {
  const rawCountry = String(
    request.cf?.country || request.headers.get("CF-IPCountry") || "",
  ).toUpperCase();
  const isCN = rawCountry === "CN";
  const platformMap = {
    "app-linux-appimage": "linux-x64",
    "app-windows-msi": "windows-x64",
    "app-macos-arm64": "macos-universal",
    "app-android-universal": "android-universal",
  };
  let version = "0.5.0";
  const assets = [];
  for (const item of catalog.items || []) {
    const plat = platformMap[item.id];
    if (!plat) continue;
    const cleanVer = String(item.version || "").trim().replace(/^v/, "");
    if (cleanVer) version = cleanVer;
    const direct = item.route ? `https://lilyco42.top${item.route}` : "";
    const url = isCN && item.quark_url
      ? item.quark_url
      : direct || item.github_url || item.quark_url;
    if (!url || !item.sha256) continue;
    assets.push({
      platform: plat,
      url,
      sha256: String(item.sha256).toLowerCase(),
      size: typeof item.size === "number" ? item.size : null,
    });
  }
  const body = JSON.stringify({
    version,
    notes_url: catalog.folders?.github_app || "https://lilyco42.top/downloads/",
    assets,
  });
  const etag = `W/"app-latest-${version}-${isCN ? "CN" : "INTL"}"`;
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "private, max-age=300",
    ETag: etag,
    "X-Lilyco-Delivery": "worker",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
  });
  if (request.headers.get("If-None-Match") === etag) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(request.method === "HEAD" ? null : body, { headers });
}

export function downloadManifest(request) {
  const body = JSON.stringify(catalog);
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=300",
    Vary: "Accept-Encoding",
    "X-Lilyco-Delivery": "worker-r2",
    "X-Lilyco-Encoding": "edge-auto",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
  });
  return new Response(request.method === "HEAD" ? null : body, { headers });
}

export async function download(request, bucket, target) {
  const entry = typeof target === "string" ? { key: target } : target;
  const baseKey = entry.key;
  const head = request.method === "HEAD";
  const range = request.headers.get("Range");
  if (
    range &&
    (!/^bytes=(?:\d+-\d*|-\d+)$/.test(range) || request.headers.has("If-Range"))
  )
    return fetch(request);

  const negotiated = pickEncoding(request, entry);
  let selectedKey = negotiated ? negotiated.key : baseKey;
  let contentEncoding = negotiated ? negotiated.enc : null;

  let object;
  try {
    object = head
      ? await bucket.head(selectedKey)
      : await bucket.get(selectedKey, range ? { range: request.headers } : {});
    if (!object && negotiated) {
      selectedKey = baseKey;
      contentEncoding = null;
      object = head
        ? await bucket.head(baseKey)
        : await bucket.get(baseKey, range ? { range: request.headers } : {});
    }
  } catch {
    return fetch(request);
  }
  if (!object) return fetch(request);

  const etag = contentEncoding
    ? object.httpEtag.replace(/"$/, `-${contentEncoding}"`)
    : object.httpEtag;
  const headers = new Headers({
    "Content-Type": contentTypeFor(baseKey, object),
    "Content-Length": String(object.size),
    "Cache-Control": "public, max-age=3600",
    ETag: etag,
    Vary: "Accept-Encoding",
    "Accept-Ranges": contentEncoding ? "none" : "bytes",
    "X-Lilyco-Delivery": "worker-r2",
    "X-Lilyco-Encoding": contentEncoding || "identity",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
  });
  if (contentEncoding) {
    headers.set("Content-Encoding", contentEncoding);
  }
  if (baseKey.startsWith("legacy/")) {
    headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  if (entry.filename) {
    headers.set(
      "Content-Disposition",
      `attachment; filename="${entry.filename}"`,
    );
  }
  if (request.headers.get("If-None-Match") === etag) {
    if (object.body) await object.body.cancel();
    return new Response(null, { status: 304, headers });
  }
  if (!head && range && !contentEncoding) {
    const part = object.range;
    if (
      !part ||
      !Number.isInteger(part.offset) ||
      !Number.isInteger(part.length) ||
      part.length <= 0 ||
      part.offset < 0 ||
      part.offset + part.length > object.size
    ) {
      await object.body.cancel();
      return fetch(request);
    }
    headers.set(
      "Content-Range",
      "bytes " +
        part.offset +
        "-" +
        (part.offset + part.length - 1) +
        "/" +
        object.size,
    );
    headers.set("Content-Length", String(part.length));
    return new Response(object.body, { status: 206, headers });
  }
  return new Response(
    head ? null : object.body,
    contentEncoding ? { headers, encodeBody: "manual" } : { headers },
  );
}
