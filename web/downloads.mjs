// Public release paths point to content-addressed objects in a private bucket.
// Never treat the requested path as an arbitrary R2 object key.
export const releases = new Map([
  [
    "/downloads/lilyco42-app-0.5.0-android-universal.apk",
    "app/b1d7579e436f8f156622c5b01c6fbb0d604e681c42e63daaa401ee996393c935.apk",
  ],
  [
    "/downloads/lilyco42-app-android.apk",
    "app/b1d7579e436f8f156622c5b01c6fbb0d604e681c42e63daaa401ee996393c935.apk",
  ],
  [
    "/downloads/lilyco-link-android.apk",
    "link/lilyco-link-0.9.8-android-arm64.apk",
  ],
  [
    "/downloads/lilyco-link-0.9.8-android-arm64.apk",
    "link/lilyco-link-0.9.8-android-arm64.apk",
  ],
  [
    "/downloads/lilyco-link-windows-setup.exe",
    "link/lilyco-link-0.9.8-windows-amd64-setup.exe",
  ],
  [
    "/downloads/lilyco-link-macos.dmg",
    "link/lilyco-link-0.9.8-macos-amd64.dmg",
  ],
  [
    "/campus/PaDouBuPao-v2.5.1-arm64-v8a.apk",
    "0b854ede5a55acc9db41cb5bf29430f2ed5ef25f0afa2cb9efc83d15e834c1ad",
  ],
  [
    "/campus/PaDouBuPao-v2.5.2-arm64-v8a.apk",
    "e2b39078202bd806cc01061f4877624bdac35a8bf1f0e809c6a090cf08d0a966",
  ],
  [
    "/campus/PaDouBuPao-v2.5.3-arm64-v8a.apk",
    "25166521ca74678727ef71e3d7906d161f0dda9e9ed3ed54700a085c1c9d07c6",
  ],
  ["/lyco/clash", "legacy/clash-lain42.yaml"],
  ["/lyco/clash/", "legacy/clash-lain42.yaml"],
  ["/lyco/v2rayn-free", "legacy/v2rayn-free.txt"],
  ["/lyco/v2rayn-free/", "legacy/free-proxy-links.html"],
  ["/lyco/v2rayn-free/raw", "legacy/v2rayn-free.raw.txt"],
  ["/lyco/v2rayn-free/all", "legacy/v2rayn-free-all.txt"],
  ["/lyco/v2rayn-free/json", "legacy/public-full-catalog.json"],
  ["/downloads/clash-lain42.yaml", "legacy/clash-lain42.yaml"],
  ["/downloads/clash-seattle-final.yaml", "legacy/clash-seattle-final.yaml"],
  ["/downloads/free-proxy-links.html", "legacy/free-proxy-links.html"],
  ["/downloads/public-full-catalog.json", "legacy/public-full-catalog.json"],
  ["/downloads/v2rayn-free.txt", "legacy/v2rayn-free.txt"],
  ["/downloads/v2rayn-free.raw.txt", "legacy/v2rayn-free.raw.txt"],
  ["/downloads/v2rayn-free-all.txt", "legacy/v2rayn-free-all.txt"],
]);

function contentTypeFor(key, object) {
  if (object.httpMetadata?.contentType) return object.httpMetadata.contentType;
  if (key.endsWith(".yaml")) return "text/x-yaml; charset=utf-8";
  if (key.endsWith(".html")) return "text/html; charset=utf-8";
  if (key.endsWith(".json")) return "application/json; charset=utf-8";
  if (key.endsWith(".txt")) return "text/plain; charset=utf-8";
  if (key.endsWith(".exe")) return "application/octet-stream";
  if (key.endsWith(".dmg")) return "application/x-apple-diskimage";
  return "application/vnd.android.package-archive";
}

export async function download(request, bucket, target) {
  const key = target.includes("/") ? target : "campus/" + target + ".apk";
  const head = request.method === "HEAD";
  const range = request.headers.get("Range");
  if (
    range &&
    (!/^bytes=(?:\d+-\d*|-\d+)$/.test(range) || request.headers.has("If-Range"))
  )
    return fetch(request);
  let object;
  try {
    object = head
      ? await bucket.head(key)
      : await bucket.get(key, range ? { range: request.headers } : {});
  } catch {
    return fetch(request);
  }
  if (!object) return fetch(request);
  const headers = new Headers({
    "Content-Type": contentTypeFor(key, object),
    "Content-Length": String(object.size),
    "Cache-Control": "no-cache",
    ETag: object.httpEtag,
    "Accept-Ranges": "bytes",
    "X-Lilyco-Delivery": "worker-r2",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
  });
  if (key.startsWith("legacy/")) {
    headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  if (key.startsWith("app/")) {
    headers.set(
      "Content-Disposition",
      'attachment; filename="lilyco42-app-0.5.0-android-universal.apk"',
    );
  } else if (key.startsWith("link/")) {
    const fname = key.slice("link/".length);
    headers.set("Content-Disposition", `attachment; filename="${fname}"`);
  }
  if (request.headers.get("If-None-Match") === object.httpEtag) {
    if (object.body) await object.body.cancel();
    return new Response(null, { status: 304, headers });
  }
  if (!head && range) {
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
  return new Response(head ? null : object.body, { headers });
}
