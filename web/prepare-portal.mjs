// Bind a portal release to the exact Studio assets already deployed on the origin.
import { readFileSync, writeFileSync } from "node:fs";
const old = readFileSync(process.argv[2], "utf8");
const current = readFileSync("dist/index.html", "utf8");
const studio =
  old.match(/data-studio="(\.\/assets\/index-[\w-]+\.js)"/)?.[1] ??
  old.match(/src="(\.\/assets\/index-[\w-]+\.js)"/)?.[1];
const style =
  old.match(/data-style="(\.\/assets\/index-[\w-]+\.css)"/)?.[1] ??
  old.match(/href="(\.\/assets\/index-[\w-]+\.css)"/)?.[1];
if (!studio || !style || !current.includes('id="root"'))
  throw Error("Unrecognized Studio release");
writeFileSync(
  "dist/index.html",
  current.replace(
    /id="root"(?: data-(?:studio|style)="[^"]*")*/,
    `id="root" data-studio="${studio}" data-style="${style}"`,
  ),
);
