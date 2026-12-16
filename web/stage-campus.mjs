// Use the signed local mirror when available. Clean builds retain a working
// release link without checking a binary into the source repository.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const page = "dist/campus/index.html";
const html = readFileSync(page, "utf8");
const [, href, version] = html.match(/href="(\/campus\/PaDouBuPao-(v[\d.]+)-arm64-v8a\.apk)"/);
const file = "dist" + href;
if (existsSync(file)) {
  const hash = createHash("sha256").update(readFileSync(file)).digest("hex");
  if (!html.includes("<code>" + hash + "</code>")) {
    throw new Error("Campus APK checksum differs from the download page");
  }
} else {
  const url = "https://github.com/lilyco-42/-apk-/releases/download/" + version + "/PaDouBuPao_arm64-v8a_release.apk";
  writeFileSync(page, html.replace(href, url));
}
