import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  CURSOR_STUDIO_CONFIG,
  WIN_ROLE_ORDER,
  XCURSOR_ROLES,
  encodeDibFrame,
  encodeCur,
  encodeAni,
  encodeXcursor,
  sanitizeAsciiThemeName,
  marketThemeName,
  buildInstallInf,
  buildStoreZip,
  buildPosixTar,
  buildLinuxXcursorTar,
  removeEdgeBackground,
  getCursorCodecInlineJs,
} from "./cursor-codec.mjs";

function makeSolidRgba(size, r, g, b, a) {
  const arr = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    arr[i * 4] = r;
    arr[i * 4 + 1] = g;
    arr[i * 4 + 2] = b;
    arr[i * 4 + 3] = a;
  }
  return arr;
}

test("encodeCur produces valid multi-DPI 32-bit DIB .cur with hotspots and AND mask", () => {
  const rgba32 = makeSolidRgba(32, 255, 128, 16, 255);
  // Make top-left pixel (0,0) fully transparent
  rgba32[3] = 0;
  const rgba64 = makeSolidRgba(64, 10, 20, 30, 255);
  const cur = encodeCur([
    { size: 32, xhot: 3, yhot: 5, rgba: rgba32 },
    { size: 64, xhot: 6, yhot: 10, rgba: rgba64 },
  ]);
  const v = new DataView(cur.buffer, cur.byteOffset, cur.byteLength);
  // ICONDIR header
  assert.equal(v.getUint16(0, true), 0);
  assert.equal(v.getUint16(2, true), 2); // cursor type
  assert.equal(v.getUint16(4, true), 2); // 2 DPI sizes
  // Entry 0 (32x32)
  assert.equal(cur[6], 32);
  assert.equal(cur[7], 32);
  assert.equal(v.getUint16(10, true), 3); // xHotspot
  assert.equal(v.getUint16(12, true), 5); // yHotspot
  const dibOff0 = v.getUint32(18, true);
  assert.equal(v.getUint32(dibOff0, true), 40); // BITMAPINFOHEADER
  assert.equal(v.getInt32(dibOff0 + 4, true), 32);
  assert.equal(v.getInt32(dibOff0 + 8, true), 64); // 2 * height
  assert.equal(v.getUint16(dibOff0 + 14, true), 32); // 32bpp
  // Entry 1 (64x64)
  assert.equal(cur[22], 64);
  assert.equal(v.getUint16(26, true), 6);
  assert.equal(v.getUint16(28, true), 10);
  // Check top-left pixel (row y=0 -> bottom row dstY=31 in BMP) is zeroed and AND mask bit 7 is set
  const xorOff = dibOff0 + 40;
  const andOff = xorOff + 32 * 32 * 4;
  const topLeftAndRow = andOff + 31 * 4;
  assert.equal(cur[topLeftAndRow] & 0x80, 0x80);
  // Neighbor pixel (1,0) is opaque -> AND bit 6 is 0 and BGRA = (16, 128, 255, 255)
  assert.equal(cur[topLeftAndRow] & 0x40, 0);
  const neighborOff = xorOff + 31 * 32 * 4 + 4;
  assert.deepEqual(Array.from(cur.slice(neighborOff, neighborOff + 4)), [16, 128, 255, 255]);
});

test("encodeAni produces valid RIFF ACON with anih, rate and LIST fram", () => {
  const f1 = makeSolidRgba(32, 200, 100, 50, 255);
  const f2 = makeSolidRgba(32, 50, 100, 200, 255);
  const ani = encodeAni([
    { delayMs: 120, sizeFrames: [{ size: 32, xhot: 4, yhot: 4, rgba: f1 }] },
    { delayMs: 360, sizeFrames: [{ size: 32, xhot: 4, yhot: 4, rgba: f2 }] },
  ]);
  const v = new DataView(ani.buffer, ani.byteOffset, ani.byteLength);
  const tag = (off) => String.fromCharCode(...ani.slice(off, off + 4));
  assert.equal(tag(0), "RIFF");
  assert.equal(v.getUint32(4, true), ani.length - 8);
  assert.equal(tag(8), "ACON");
  assert.equal(tag(12), "anih");
  assert.equal(v.getUint32(16, true), 36);
  assert.equal(v.getUint32(20, true), 36); // cbSizeOf
  assert.equal(v.getUint32(24, true), 2); // cFrames
  assert.equal(v.getUint32(28, true), 2); // cSteps
  assert.equal(v.getUint32(52, true), 1); // AF_ICON
  assert.equal(tag(56), "rate");
  assert.equal(v.getUint32(60, true), 8);
  assert.equal(v.getUint32(64, true), 7); // round(120*60/1000)
  assert.equal(v.getUint32(68, true), 22); // round(360*60/1000)
  assert.equal(tag(72), "LIST");
  assert.equal(tag(80), "fram");
  assert.equal(tag(84), "icon");
  // First embedded icon payload must start with CUR magic 00 00 02 00
  assert.deepEqual(Array.from(ani.slice(92, 96)), [0, 0, 2, 0]);
});

test("buildInstallInf uses ASCII-safe scheme names, CRLF and 15-slot WIN_ROLE_ORDER", () => {
  assert.equal(sanitizeAsciiThemeName("我家橘猫"), "LilycoPetCursor");
  assert.equal(sanitizeAsciiThemeName("Orange Cat 2026!"), "Orange_Cat_2026");
  const inf = buildInstallInf("Orange Cat", {
    Arrow: "Normal.cur",
    Hand: "Link.cur",
    IBeam: "Text.cur",
    Wait: "Busy.ani",
  });
  assert.ok(inf.includes("\r\n"));
  assert.ok(inf.includes('Scheme.Cur = 10,"Cursors\\Orange_Cat"'));
  const m = inf.match(/Schemes","Orange_Cat",0x00020000,"([^"]+)"/);
  assert.ok(m);
  const parts = m[1].split(",");
  assert.equal(parts.length, WIN_ROLE_ORDER.length);
  assert.equal(parts[0], "%10%\\Cursors\\Orange_Cat\\Normal.cur");
  assert.equal(parts[3], "%10%\\Cursors\\Orange_Cat\\Busy.ani");
  assert.equal(parts[5], "%10%\\Cursors\\Orange_Cat\\Text.cur");
  assert.equal(parts[14], "%10%\\Cursors\\Orange_Cat\\Link.cur");
});

test("buildStoreZip produces a real CRC-verified ZIP readable by Python zipfile", () => {
  const cur = encodeCur([{ size: 32, xhot: 2, yhot: 2, rgba: makeSolidRgba(32, 255, 200, 0, 255) }]);
  const te = new TextEncoder();
  const inf = buildInstallInf("CatPack", { Arrow: "Normal.cur" });
  const zip = buildStoreZip([
    { name: "Normal.cur", data: cur },
    { name: "Install.inf", data: te.encode(inf) },
    { name: "使用说明.txt", data: te.encode("测试中文说明") },
  ]);
  const tmpPath = join(tmpdir(), `lyco-cursor-test-${Date.now()}.zip`);
  writeFileSync(tmpPath, zip);
  try {
    const out = execFileSync(
      "python3",
      [
        "-c",
        `import zipfile, sys
with zipfile.ZipFile(sys.argv[1], 'r') as z:
    assert z.testzip() is None
    names = z.namelist()
    assert 'Normal.cur' in names and 'Install.inf' in names and '使用说明.txt' in names
    assert z.read('Normal.cur')[:4] == b'\\x00\\x00\\x02\\x00'
    print('ZIP_OK', len(names))`,
        tmpPath,
      ],
      { encoding: "utf8" },
    );
    assert.match(out, /ZIP_OK 3/);
  } finally {
    unlinkSync(tmpPath);
  }
});

test("removeEdgeBackground removes white outer canvas while keeping enclosed white fur", () => {
  // 7x7 white image with a black 1px box around center pixel (3,3)
  const w = 7, h = 7;
  const rgba = makeSolidRgba(7, 255, 255, 255, 255);
  for (let y = 2; y <= 4; y++) {
    for (let x = 2; x <= 4; x++) {
      if (x === 3 && y === 3) continue; // enclosed white center pixel!
      const o = (y * w + x) * 4;
      rgba[o] = 20; rgba[o + 1] = 20; rgba[o + 2] = 20; rgba[o + 3] = 255;
    }
  }
  const cleaned = removeEdgeBackground(rgba, w, h, 35);
  assert.equal(cleaned[3], 0); // outer corner (0,0) cleared
  assert.equal(cleaned[(3 * w + 3) * 4 + 3], 255); // enclosed white center preserved!
});

test("encodeXcursor and buildLinuxXcursorTar produce valid Xcur & POSIX tar with symlinks", () => {
  const f1 = makeSolidRgba(32, 255, 160, 40, 255);
  const f2 = makeSolidRgba(32, 100, 180, 255, 128); // semi-transparent to verify premultiply
  const f64 = makeSolidRgba(64, 255, 160, 40, 255);
  const xcur = encodeXcursor([
    { size: 32, xhot: 2, yhot: 3, rgba: f1, delayMs: 250 },
    { size: 32, xhot: 2, yhot: 3, rgba: f2, delayMs: 350 },
    { size: 64, xhot: 4, yhot: 6, rgba: f64, delayMs: 250 },
  ]);
  const v = new DataView(xcur.buffer, xcur.byteOffset, xcur.byteLength);
  assert.equal(String.fromCharCode(...xcur.slice(0, 4)), "Xcur");
  assert.equal(v.getUint32(4, true), 16);
  assert.equal(v.getUint32(8, true), 0x10000);
  assert.equal(v.getUint32(12, true), 3); // 3 TOC entries

  const tarBytes = buildLinuxXcursorTar("LilycoPetCat", {
    Arrow: xcur,
    Wait: xcur,
  });
  const tmpTar = join(tmpdir(), `lyco-xcur-test-${Date.now()}.tar`);
  writeFileSync(tmpTar, tarBytes);
  try {
    const out = execFileSync("tar", ["-tf", tmpTar], { encoding: "utf8" });
    assert.ok(out.includes("LilycoPetCat/index.theme"));
    assert.ok(out.includes("LilycoPetCat/cursors/default"));
    assert.ok(out.includes("LilycoPetCat/cursors/left_ptr"));
    assert.ok(out.includes("LilycoPetCat/cursors/wait"));
    assert.ok(out.includes("LilycoPetCat/install-linux.sh"));
  } finally {
    unlinkSync(tmpTar);
  }
});

test("/lyco_dev Rule of 4, TOML bilingual parity, and structured error codes", () => {
  // Rule of 4: every exported codec function must have <= 4 parameters
  const exportedFns = [
    encodeDibFrame,
    encodeCur,
    encodeAni,
    encodeXcursor,
    sanitizeAsciiThemeName,
  marketThemeName,
    buildInstallInf,
    buildStoreZip,
    buildPosixTar,
    buildLinuxXcursorTar,
    removeEdgeBackground,
    getCursorCodecInlineJs,
  ];
  for (const fn of exportedFns) {
    assert.ok(fn.length <= 4, `${fn.name} has ${fn.length} params (> 4)`);
  }

  // TOML bilingual parity & zero CJK leak in English locale
  for (const section of ["shell", "i18n"]) {
    const zh = CURSOR_STUDIO_CONFIG[section]["zh-CN"];
    const en = CURSOR_STUDIO_CONFIG[section].en;
    assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort(), `${section} key mismatch`);
    for (const [k, v] of Object.entries(en)) {
      assert.doesNotMatch(String(v), /[\u4e00-\u9fff]/, `${section}.en.${k} leaks CJK: ${v}`);
    }
  }

  // Structured coded errors on invalid inputs
  assert.throws(() => encodeCur([]), (err) => err.code === "E_CURSOR_EMPTY_FRAMES");
  assert.throws(() => encodeAni([]), (err) => err.code === "E_CURSOR_EMPTY_ANIM");
  assert.throws(() => encodeXcursor([]), (err) => err.code === "E_CURSOR_EMPTY_XCUR");
  assert.throws(() => encodeDibFrame(new Uint8Array(4), 0), (err) => err.code === "E_CURSOR_INVALID_SIZE");
});

import { getCursorThemesInlineJs, CURSOR_THEME_CATALOG } from "./cursor-themes.mjs";

test("10 original animated cursor themes catalog (incl. 2 AI HD pets) and inline JS are valid", () => {
  assert.equal(CURSOR_THEME_CATALOG.length, 10);
  assert.equal(CURSOR_THEME_CATALOG.filter((t) => t.tier === "free").length, 3);
  assert.equal(CURSOR_THEME_CATALOG.filter((t) => t.tier === "pro").length, 7);
  assert.equal(CURSOR_THEME_CATALOG.filter((t) => t.imageTheme).length, 2);
  const src = getCursorThemesInlineJs();
  assert.doesNotThrow(() => new Function(src));
  assert.ok(src.includes("function curBuildThemePackById"));
  assert.ok(src.includes("async function curEnsureThemePack"));
  assert.ok(CURSOR_STUDIO_CONFIG.desktop.win_msi_url.endsWith(".msi"));
  assert.ok(CURSOR_STUDIO_CONFIG.desktop.linux_appimage_url.endsWith(".AppImage"));
});

test("getCursorCodecInlineJs compiles cleanly in browser script scope", () => {
  const src = getCursorCodecInlineJs();
  assert.doesNotThrow(() => new Function(src));
  assert.ok(src.includes("function encodeCur"));
  assert.ok(src.includes("function encodeAni"));
  assert.ok(src.includes("function encodeXcursor"));
  assert.ok(src.includes("function buildLinuxXcursorTar"));
  assert.ok(src.includes("function buildStoreZip"));
});

test("market export keeps an ID suffix for CJK and truncated names", () => {
  for (const title of ["小乔", "Q版动态鼠标皮肤", "LongTitle".repeat(8)]) {
    const a = marketThemeName({ id: "cth_000001", title });
    const b = marketThemeName({ id: "cth_000002", title });
    assert.notEqual(a, b);
    assert.equal(sanitizeAsciiThemeName(a), a);
    assert.equal(a, marketThemeName({ id: "cth_000001", title }));
  }
  assert.equal(marketThemeName({id: "hero_105", tags: ["王者荣耀"]}), "LilycoHoK_hero_105");
});
