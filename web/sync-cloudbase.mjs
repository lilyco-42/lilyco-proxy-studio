#!/usr/bin/env node
// Sync staged assets to Tencent CloudBase static hosting, then verify every
// hashed chunk referenced by index.html is live on the CDN before deploy.
// A 404 here means the deploy must not proceed (that is how the old manual
// uploads caused broken builds for CN users).
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ENV_ID = "lilyco-d3gxcay0md44930a2";
const CDN_BASE =
  "https://lilyco-d3gxcay0md44930a2-1542625266.tcloudbaseapp.com/account/assets/";
const CLI =
  "/home/lilyco/cloudbase-mcp/.nge/_cloudbase_cloudbase-mcp_latest/versions/2.39.2/node_modules/@cloudbase/cloudbase-mcp/dist/cli.cjs";
const ASSETS_DIR = fileURLToPath(new URL("./dist-edge/assets/", import.meta.url));

const send = (proc, obj) => proc.stdin.write(JSON.stringify(obj) + "\n");

function uploadAssets() {
  return new Promise((resolve, reject) => {
    const proc = spawn("node", [CLI], {
      env: { ...process.env, CLOUDBASE_ENV_ID: ENV_ID },
      stdio: ["pipe", "pipe", "inherit"],
    });
    let buf = "";
    proc.stdout.on("data", (d) => {
      buf += d;
      // Resolve as soon as the tools/call result arrives; the stdio CLI
      // otherwise keeps running forever.
      if (buf.includes('\"id\":2')) {
        proc.kill();
        resolve(buf);
      }
    });
    proc.on("error", reject);
    proc.on("exit", (code) => {
      if (!buf.includes('\"id\":2'))
        reject(new Error("cli exit " + code + ": " + buf.slice(-500)));
    });
    send(proc, {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "sync", version: "1" } },
    });
    proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
    send(proc, {
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: {
        name: "manageHosting",
        arguments: {
          action: "upload",
          cloudPath: "account/assets",
          localPath: ASSETS_DIR,
          envId: ENV_ID,
        },
      },
    });
  });
}

const html = readFileSync(
  new URL("./dist-edge/index.html", import.meta.url),
  "utf8",
);
const files = [...new Set(html.match(/\.\/assets\/[\w.-]+/g) ?? [])].map((f) =>
  f.replace("./assets/", ""),
);
if (!files.length) throw new Error("no hashed assets found in dist-edge/index.html");

console.log(`[sync-cloudbase] uploading ${ASSETS_DIR} -> account/assets (${ENV_ID})`);
const result = await uploadAssets();
console.log("[sync-cloudbase] upload done", JSON.stringify(result).slice(0, 300));

let failed = 0;
for (const file of files) {
  const url = CDN_BASE + file;
  const res = await fetch(url, { method: "HEAD" });
  const ok = res.status === 200;
  if (!ok) failed++;
  console.log(`  ${ok ? "OK " : "MISS"} ${res.status} ${url}`);
}
if (failed) {
  console.error(`[sync-cloudbase] ${failed} asset(s) not live on CDN; deploy blocked.`);
  process.exit(1);
}
console.log(`[sync-cloudbase] all ${files.length} referenced chunks verified on CDN.`);
