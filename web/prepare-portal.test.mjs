import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

test("portal releases keep the deployed Studio and reject untrusted paths", t => {
  const cwd = mkdtempSync(join(tmpdir(), "portal-test-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  mkdirSync(join(cwd, "dist"));
  const index = join(cwd, "dist/index.html");
  const script = fileURLToPath(new URL("./prepare-portal.mjs", import.meta.url));
  const run = () => spawnSync(process.execPath, [script, "old.html"], { cwd }).status;
  const old = join(cwd, "old.html");
  writeFileSync(index, '<script src="./assets/index-new.js"></script><div id="root"></div>');
  writeFileSync(old, '<script src="./assets/index-orig.js"></script><link href="./assets/index-orig.css">');
  assert.equal(run(), 0);
  const published = readFileSync(index, "utf8");
  assert.match(published, /data-studio="\.\/assets\/index-orig.js"/);
  writeFileSync(old, published);
  assert.equal(run(), 0);
  assert.equal(readFileSync(index, "utf8"), published);
  writeFileSync(old, '<script src="https://invalid.example/index-x.js"></script><link href="./assets/index-x.css">');
  assert.notEqual(run(), 0);
  assert.equal(readFileSync(index, "utf8"), published);
});
