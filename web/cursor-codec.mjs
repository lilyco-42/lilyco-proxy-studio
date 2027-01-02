// Pure zero-dependency Windows .cur (32-bit BGRA DIB + AND mask),
// .ani (RIFF/ACON), Windows 10/11 Install.inf (REG_EXPAND_SZ), Store-mode ZIP,
// and Linux Xcursor ("Xcur") + POSIX ustar TAR codec.
//
// Refactored to /lyco_dev Rule of 4:
// - All business tables, defaults & bilingual copy externalized to cursor-studio.toml
// - Every function <= 4 parameters and <= 4 nesting levels
// - Structured error codes (E_CURSOR_*) with zero silent swallowing
// Adapted from MIT reference specs: pyrefyre64/cursor-creator & damieng/Anim8Cursor.

import { readFileSync } from "node:fs";
import { parse as parseToml } from "smol-toml";

export const CURSOR_STUDIO_CONFIG = parseToml(
  readFileSync(new URL("./cursor-studio.toml", import.meta.url), "utf8"),
);

export const WIN_ROLE_ORDER = [...CURSOR_STUDIO_CONFIG.windows.role_order];

export const XCURSOR_ROLES = Object.fromEntries(
  CURSOR_STUDIO_CONFIG.slots.map((slot) => [
    slot.role,
    { primary: slot.xcur_primary, aliases: [...slot.xcur_aliases] },
  ]),
);

const WIN_REG_FLAG = CURSOR_STUDIO_CONFIG.windows.registry_flag;
const LINUX_INHERITS = CURSOR_STUDIO_CONFIG.linux.inherits;
const FALLBACK_THEME = CURSOR_STUDIO_CONFIG.meta.fallback_theme_name;
const MAX_THEME_LEN = CURSOR_STUDIO_CONFIG.meta.max_theme_len;
const SITE_URL = CURSOR_STUDIO_CONFIG.meta.site_url;

/** Create a structured coded error for cursor codec failures. */
function cursorError(code, detail) {
  const err = new Error(`[${code}] ${detail}`);
  err.code = code;
  return err;
}

/** Write a 4-character ASCII tag into a byte array at offset pos. */
function writeFourCC(out, pos, tag) {
  for (let i = 0; i < 4; i++) out[pos + i] = tag.charCodeAt(i);
  return pos + 4;
}

/** Fill one bottom-up BMP row (BGRA XOR + 1-bit AND mask). */
function writeDibRow(out, rgba, rowSpec) {
  const { size, srcY, xorRow, andRow } = rowSpec;
  for (let x = 0; x < size; x++) {
    const si = (srcY * size + x) * 4;
    const di = xorRow + x * 4;
    const a = rgba[si + 3];
    if (a === 0) {
      out[andRow + (x >> 3)] |= 1 << (7 - (x & 7));
      continue;
    }
    out[di] = rgba[si + 2];
    out[di + 1] = rgba[si + 1];
    out[di + 2] = rgba[si];
    out[di + 3] = a;
  }
}

/**
 * Encode one RGBA frame as a 32-bit BGRA DIB BMP + 1-bit AND mask payload.
 * @param {Uint8ClampedArray|Uint8Array} rgba
 * @param {number} size
 * @returns {Uint8Array}
 */
export function encodeDibFrame(rgba, size) {
  if (!Number.isInteger(size) || size < 1 || size > 256) {
    throw cursorError("E_CURSOR_INVALID_SIZE", `Cursor size must be 1..256, got ${size}`);
  }
  const headerSize = 40;
  const xorRowBytes = size * 4;
  const xorBytes = xorRowBytes * size;
  const andRowBytes = Math.ceil(size / 32) * 4;
  const andBytes = andRowBytes * size;
  const buf = new ArrayBuffer(headerSize + xorBytes + andBytes);
  const view = new DataView(buf);
  const out = new Uint8Array(buf);

  view.setUint32(0, headerSize, true);
  view.setInt32(4, size, true);
  view.setInt32(8, size * 2, true);
  view.setUint16(12, 1, true);
  view.setUint16(14, 32, true);
  view.setUint32(20, xorBytes + andBytes, true);

  const andBase = headerSize + xorBytes;
  for (let y = 0; y < size; y++) {
    const dstY = size - 1 - y;
    writeDibRow(out, rgba, {
      size,
      srcY: y,
      xorRow: headerSize + dstY * xorRowBytes,
      andRow: andBase + dstY * andRowBytes,
    });
  }
  return out;
}

/**
 * Build a Windows .cur file (type=2) supporting multiple DPI sizes.
 * @param {Array<{size:number, xhot:number, yhot:number, rgba:Uint8ClampedArray|Uint8Array}>} frames
 * @returns {Uint8Array}
 */
export function encodeCur(frames) {
  if (!frames || !frames.length) {
    throw cursorError("E_CURSOR_EMPTY_FRAMES", "At least one cursor frame is required");
  }
  const dibs = frames.map((f) => encodeDibFrame(f.rgba, f.size));
  const dirSize = 6 + frames.length * 16;
  const totalSize = dirSize + dibs.reduce((sum, d) => sum + d.length, 0);
  const buf = new ArrayBuffer(totalSize);
  const view = new DataView(buf);
  const out = new Uint8Array(buf);
  let pos = 0;

  view.setUint16(pos, 0, true); pos += 2;
  view.setUint16(pos, 2, true); pos += 2;
  view.setUint16(pos, frames.length, true); pos += 2;

  let dataPos = dirSize;
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    const dib = dibs[i];
    const sz = f.size;
    out[pos++] = sz >= 256 ? 0 : sz;
    out[pos++] = sz >= 256 ? 0 : sz;
    out[pos++] = 0;
    out[pos++] = 0;
    view.setUint16(pos, Math.max(0, Math.min(sz - 1, Math.round(f.xhot || 0))), true); pos += 2;
    view.setUint16(pos, Math.max(0, Math.min(sz - 1, Math.round(f.yhot || 0))), true); pos += 2;
    view.setUint32(pos, dib.length, true); pos += 4;
    view.setUint32(pos, dataPos, true); pos += 4;
    dataPos += dib.length;
  }

  for (const dib of dibs) {
    out.set(dib, pos);
    pos += dib.length;
  }
  return out;
}

/**
 * Build a Windows .ani animated cursor (RIFF/ACON container).
 * @param {Array<{delayMs:number, sizeFrames:Array<{size:number, xhot:number, yhot:number, rgba:Uint8ClampedArray|Uint8Array}>}>} animFrames
 * @returns {Uint8Array}
 */
export function encodeAni(animFrames) {
  if (!animFrames || !animFrames.length) {
    throw cursorError("E_CURSOR_EMPTY_ANIM", "At least one animation frame is required");
  }
  const nFrames = animFrames.length;
  const curChunks = animFrames.map((af) => encodeCur(af.sizeFrames));
  const jiffies = animFrames.map((af) => Math.max(1, Math.round(((Number(af.delayMs) || 200) * 60) / 1000)));
  const needRate = jiffies.some((j) => j !== jiffies[0]);
  const rateChunkSize = needRate ? 8 + nFrames * 4 : 0;

  const iconPads = curChunks.map((d) => d.length & 1);
  const totalIconBytes = curChunks.reduce((sum, d, i) => sum + 8 + d.length + iconPads[i], 0);
  const listPayload = 4 + totalIconBytes;
  const riffPayload = 4 + 44 + rateChunkSize + 8 + listPayload;
  const buf = new ArrayBuffer(8 + riffPayload);
  const view = new DataView(buf);
  const out = new Uint8Array(buf);
  let pos = 0;

  pos = writeFourCC(out, pos, "RIFF");
  view.setUint32(pos, riffPayload, true); pos += 4;
  pos = writeFourCC(out, pos, "ACON");

  pos = writeFourCC(out, pos, "anih");
  view.setUint32(pos, 36, true); pos += 4;
  view.setUint32(pos, 36, true); pos += 4;
  view.setUint32(pos, nFrames, true); pos += 4;
  view.setUint32(pos, nFrames, true); pos += 4;
  pos += 16; // cx, cy, cBitCount, cPlanes = 0
  view.setUint32(pos, jiffies[0], true); pos += 4;
  view.setUint32(pos, 0x01, true); pos += 4;

  if (needRate) {
    pos = writeFourCC(out, pos, "rate");
    view.setUint32(pos, nFrames * 4, true); pos += 4;
    for (const j of jiffies) {
      view.setUint32(pos, j, true); pos += 4;
    }
  }

  pos = writeFourCC(out, pos, "LIST");
  view.setUint32(pos, listPayload, true); pos += 4;
  pos = writeFourCC(out, pos, "fram");

  for (let i = 0; i < nFrames; i++) {
    const cur = curChunks[i];
    pos = writeFourCC(out, pos, "icon");
    view.setUint32(pos, cur.length, true); pos += 4;
    out.set(cur, pos);
    pos += cur.length;
    if (iconPads[i]) out[pos++] = 0;
  }
  return out;
}

/**
 * Sanitize a theme name to pure ASCII safe for Chinese Windows CP936 setupapi Install.inf.
 * @param {string} raw
 * @returns {string}
 */
export function sanitizeAsciiThemeName(raw) {
  const cleaned = String(raw || "")
    .replace(/[^A-Za-z0-9 _-]/g, "")
    .trim()
    .replace(/\s+/g, "_")
    .slice(0, MAX_THEME_LEN);
  return cleaned || FALLBACK_THEME;
}

// Keep scheme names stable across redownloads even when the title is entirely CJK.
export function marketThemeName(item) {
  const id = String(item.id || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(-16);
  if (!id) return sanitizeAsciiThemeName(item.title);
  const label = item.tags?.includes("王者荣耀") ? "LilycoHoK" : sanitizeAsciiThemeName(item.title);
  return label.slice(0, MAX_THEME_LEN - id.length - 1) + "_" + id;
}

/**
 * Build a CRLF Windows 10/11 Install.inf registering a REG_EXPAND_SZ cursor scheme.
 * @param {string} themeName
 * @param {Record<string,string>} roleToFilename
 * @returns {string}
 */
export function buildInstallInf(themeName, roleToFilename) {
  const safeName = sanitizeAsciiThemeName(themeName);
  const cursorDir = `Cursors\\${safeName}`;
  const schemeValue = WIN_ROLE_ORDER
    .map((role) => (roleToFilename[role] ? `%10%\\${cursorDir}\\${roleToFilename[role]}` : ""))
    .join(",");
  const uniqueFiles = Array.from(new Set(Object.values(roleToFilename).filter(Boolean)));
  const copyList = uniqueFiles.map((f) => `"${f}"`).join("\r\n");

  return [
    "[Version]",
    'signature="$CHICAGO$"',
    "",
    "[DefaultInstall]",
    "CopyFiles = Scheme.Cur",
    "AddReg    = Scheme.Reg",
    "",
    "[DestinationDirs]",
    `Scheme.Cur = 10,"${cursorDir}"`,
    "",
    "[Scheme.Reg]",
    `HKCU,"Control Panel\\Cursors\\Schemes","${safeName}",${WIN_REG_FLAG},"${schemeValue}"`,
    "",
    "[Scheme.Cur]",
    copyList,
    "",
  ].join("\r\n");
}

/** Build CRC32 lookup table once per archive call. */
function makeCrcTable() {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
}

/** Build local + central headers for a single Store-mode ZIP entry. */
function makeZipRecord(meta) {
  const { nameBytes, crc, size, offset } = meta;
  const lfh = new Uint8Array(30 + nameBytes.length);
  const lv = new DataView(lfh.buffer);
  lv.setUint32(0, 0x04034b50, true);
  lv.setUint16(4, 20, true);
  lv.setUint16(6, 0x0800, true);
  lv.setUint16(12, 0x5421, true);
  lv.setUint32(14, crc, true);
  lv.setUint32(18, size, true);
  lv.setUint32(22, size, true);
  lv.setUint16(26, nameBytes.length, true);
  lfh.set(nameBytes, 30);

  const cdh = new Uint8Array(46 + nameBytes.length);
  const cv = new DataView(cdh.buffer);
  cv.setUint32(0, 0x02014b50, true);
  cv.setUint16(4, 20, true);
  cv.setUint16(6, 20, true);
  cv.setUint16(8, 0x0800, true);
  cv.setUint16(14, 0x5421, true);
  cv.setUint32(16, crc, true);
  cv.setUint32(20, size, true);
  cv.setUint32(24, size, true);
  cv.setUint16(28, nameBytes.length, true);
  cv.setUint32(42, offset, true);
  cdh.set(nameBytes, 46);
  return { lfh, cdh };
}

/**
 * Pure JS Store-mode ZIP archive builder (CRC32 + UTF-8 filename flag).
 * @param {Array<{name:string, data:Uint8Array}>} entries
 * @returns {Uint8Array}
 */
export function buildStoreZip(entries) {
  const crcTable = makeCrcTable();
  const te = new TextEncoder();
  const locals = [];
  const centrals = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = te.encode(entry.name);
    const data = entry.data instanceof Uint8Array ? entry.data : new Uint8Array(entry.data);
    let c = 0xffffffff;
    for (let i = 0; i < data.length; i++) c = crcTable[(c ^ data[i]) & 0xff] ^ (c >>> 8);
    const crc = (c ^ 0xffffffff) >>> 0;
    const { lfh, cdh } = makeZipRecord({ nameBytes, crc, size: data.length, offset });
    locals.push(lfh, data);
    centrals.push(cdh);
    offset += lfh.length + data.length;
  }

  const cdSize = centrals.reduce((s, b) => s + b.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);

  const out = new Uint8Array(offset + cdSize + eocd.length);
  let p = 0;
  for (const part of locals) { out.set(part, p); p += part.length; }
  for (const part of centrals) { out.set(part, p); p += part.length; }
  out.set(eocd, p);
  return out;
}

/** Compute squared RGB color distance between a pixel and base corner color. */
function pixelDistSq(buf, off, base) {
  const dr = buf[off] - base.r;
  const dg = buf[off + 1] - base.g;
  const db = buf[off + 2] - base.b;
  return dr * dr + dg * dg + db * db;
}

/** Run edge-connected flood fill from a single opaque corner (<= 3 nesting levels). */
function floodFillCorner(out, ctx, startIdx) {
  const { width, height, tolSq } = ctx;
  const baseOff = startIdx * 4;
  if (out[baseOff + 3] < 20) return;

  const base = { r: out[baseOff], g: out[baseOff + 1], b: out[baseOff + 2] };
  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  const softStart = Math.sqrt(tolSq * 0.55);
  const softSpan = Math.max(1, Math.sqrt(tolSq) - softStart);
  let head = 0;
  let tail = 0;
  queue[tail++] = startIdx;
  visited[startIdx] = 1;

  while (head < tail) {
    const idx = queue[head++];
    const off = idx * 4;
    const a = out[off + 3];
    const distSq = a < 10 ? 0 : pixelDistSq(out, off, base);
    if (distSq > tolSq) continue;

    out[off + 3] =
      distSq > tolSq * 0.55
        ? Math.round(a * Math.max(0, Math.min(1, (Math.sqrt(distSq) - softStart) / softSpan)))
        : 0;

    const x = idx % width;
    const y = (idx - x) / width;
    const neighbors = [
      x > 0 ? idx - 1 : -1,
      x + 1 < width ? idx + 1 : -1,
      y > 0 ? idx - width : -1,
      y + 1 < height ? idx + width : -1,
    ];
    for (const next of neighbors) {
      if (next >= 0 && !visited[next]) {
        visited[next] = 1;
        queue[tail++] = next;
      }
    }
  }
}

/**
 * Edge-connected flood-fill background remover (clears outer backdrop while keeping enclosed white fur).
 * @param {Uint8ClampedArray|Uint8Array} srcRgba
 * @param {number} width
 * @param {number} height
 * @param {number} tolerance
 * @returns {Uint8ClampedArray}
 */
export function removeEdgeBackground(srcRgba, width, height, tolerance) {
  const out = new Uint8ClampedArray(srcRgba);
  const tol = Number(tolerance) || 0;
  if (tol <= 0 || width <= 0 || height <= 0) return out;

  const ctx = { width, height, tolSq: tol * tol * 3 };
  const corners = [0, width - 1, (height - 1) * width, height * width - 1];
  for (const cIdx of corners) floodFillCorner(out, ctx, cIdx);
  return out;
}

/** Write one Xcursor premultiplied ARGB image chunk and return next offset. */
function writeXcurChunk(view, pos, chunk) {
  const { size, xhot, yhot, rgba, delayMs } = chunk;
  view.setUint32(pos, 36, true); pos += 4;
  view.setUint32(pos, 0xfffd0002, true); pos += 4;
  view.setUint32(pos, size, true); pos += 4;
  view.setUint32(pos, 1, true); pos += 4;
  view.setUint32(pos, size, true); pos += 4;
  view.setUint32(pos, size, true); pos += 4;
  view.setUint32(pos, Math.max(0, Math.min(size - 1, Math.round(xhot || 0))), true); pos += 4;
  view.setUint32(pos, Math.max(0, Math.min(size - 1, Math.round(yhot || 0))), true); pos += 4;
  view.setUint32(pos, Math.max(10, Math.round(delayMs || 50)), true); pos += 4;

  const count = size * size;
  for (let p = 0; p < count; p++) {
    const ri = p * 4;
    const a = rgba[ri + 3];
    const pr = a === 255 ? rgba[ri] : ((rgba[ri] * a) / 255 + 0.5) | 0;
    const pg = a === 255 ? rgba[ri + 1] : ((rgba[ri + 1] * a) / 255 + 0.5) | 0;
    const pb = a === 255 ? rgba[ri + 2] : ((rgba[ri + 2] * a) / 255 + 0.5) | 0;
    view.setUint32(pos, (((a << 24) | (pr << 16) | (pg << 8) | pb) >>> 0), true);
    pos += 4;
  }
  return pos;
}

/**
 * Encode RGBA frames into a Linux Xcursor ("Xcur") binary (multi-DPI + animation).
 * @param {Array<{size:number, xhot:number, yhot:number, rgba:Uint8ClampedArray|Uint8Array, delayMs?:number}>} chunks
 * @returns {Uint8Array}
 */
export function encodeXcursor(chunks) {
  if (!chunks || !chunks.length) {
    throw cursorError("E_CURSOR_EMPTY_XCUR", "At least one Xcursor chunk is required");
  }
  const sorted = [...chunks].sort((a, b) => a.size - b.size);
  const ntoc = sorted.length;
  let offset = 16 + ntoc * 12;
  const offsets = sorted.map((c) => {
    const curOff = offset;
    offset += 36 + c.size * c.size * 4;
    return curOff;
  });

  const buf = new ArrayBuffer(offset);
  const view = new DataView(buf);
  let pos = 0;

  view.setUint32(pos, 0x72756358, true); pos += 4; // "Xcur"
  view.setUint32(pos, 16, true); pos += 4;
  view.setUint32(pos, 0x00010000, true); pos += 4;
  view.setUint32(pos, ntoc, true); pos += 4;

  for (let i = 0; i < ntoc; i++) {
    view.setUint32(pos, 0xfffd0002, true); pos += 4;
    view.setUint32(pos, sorted[i].size, true); pos += 4;
    view.setUint32(pos, offsets[i], true); pos += 4;
  }
  for (let i = 0; i < ntoc; i++) {
    pos = writeXcurChunk(view, pos, sorted[i]);
  }
  return new Uint8Array(buf);
}

/** Build one 512-byte POSIX ustar tar header block. */
function makeTarHeader(entry, mtime, te) {
  const hdr = new Uint8Array(512);
  const writeStr = (off, maxLen, str) => {
    const b = te.encode(str);
    hdr.set(b.subarray(0, Math.min(b.length, maxLen)), off);
  };
  const writeOct = (off, len, val) => {
    writeStr(off, len, val.toString(8).padStart(len - 1, "0") + "\0");
  };

  const typeFlag = entry.type === "dir" ? "5" : entry.type === "symlink" ? "2" : "0";
  let fullName = entry.type === "dir" && !entry.name.endsWith("/") ? `${entry.name}/` : entry.name;
  let prefix = "";
  if (te.encode(fullName).length > 100) {
    const cut = fullName.lastIndexOf("/", 154);
    if (cut > 0) {
      prefix = fullName.slice(0, cut);
      fullName = fullName.slice(cut + 1);
    }
  }
  const size = entry.type === "file" && entry.data ? entry.data.length : 0;
  const mode = entry.mode ?? (entry.type === "dir" ? 0o755 : entry.type === "symlink" ? 0o777 : 0o644);

  writeStr(0, 100, fullName);
  writeOct(100, 8, mode);
  writeOct(108, 8, 0);
  writeOct(116, 8, 0);
  writeOct(124, 12, size);
  writeOct(136, 12, mtime);
  hdr.fill(0x20, 148, 156);
  hdr[156] = typeFlag.charCodeAt(0);
  if (entry.target) writeStr(157, 100, entry.target);
  writeStr(257, 6, "ustar\0");
  writeStr(263, 2, "00");
  writeStr(265, 32, "root");
  writeStr(297, 32, "root");
  if (prefix) writeStr(345, 155, prefix);

  let sum = 0;
  for (let i = 0; i < 512; i++) sum += hdr[i];
  writeOct(148, 8, sum);
  return hdr;
}

/**
 * Pure JS POSIX ustar tar archive builder supporting directories, files, and symlinks.
 * @param {Array<{name:string, type:'dir'|'file'|'symlink', data?:Uint8Array, target?:string, mode?:number}>} entries
 * @returns {Uint8Array}
 */
export function buildPosixTar(entries) {
  const te = new TextEncoder();
  const chunks = [];
  const mtime = Math.floor(Date.now() / 1000);

  for (const entry of entries) {
    chunks.push(makeTarHeader(entry, mtime, te));
    if (entry.type !== "file" || !entry.data || !entry.data.length) continue;
    const data = entry.data instanceof Uint8Array ? entry.data : new Uint8Array(entry.data);
    const padded = new Uint8Array(Math.ceil(data.length / 512) * 512);
    padded.set(data);
    chunks.push(padded);
  }
  chunks.push(new Uint8Array(1024));
  const out = new Uint8Array(chunks.reduce((s, c) => s + c.length, 0));
  let p = 0;
  for (const c of chunks) { out.set(c, p); p += c.length; }
  return out;
}

/**
 * Package Xcursor binaries into a KDE / GNOME / Hyprland / X11 compliant POSIX tar theme archive.
 * @param {string} themeName
 * @param {Record<string, Uint8Array>} roleToXcurBytes
 * @returns {Uint8Array}
 */
export function buildLinuxXcursorTar(themeName, roleToXcurBytes) {
  const safeName = sanitizeAsciiThemeName(themeName);
  const te = new TextEncoder();
  const entries = [
    { name: safeName, type: "dir" },
    { name: `${safeName}/cursors`, type: "dir" },
    {
      name: `${safeName}/index.theme`,
      type: "file",
      data: te.encode(
        [
          "[Icon Theme]",
          `Name=${safeName}`,
          `Comment=Pet/OC Cursor Theme created with Lilyco (${SITE_URL})`,
          `Inherits=${LINUX_INHERITS}`,
          "",
        ].join("\n"),
      ),
    },
  ];

  const used = new Set();
  for (const [role, bytes] of Object.entries(roleToXcurBytes)) {
    const meta = XCURSOR_ROLES[role];
    if (!meta || !bytes || !bytes.length) continue;
    used.add(meta.primary);
    entries.push({ name: `${safeName}/cursors/${meta.primary}`, type: "file", data: bytes });
    for (const alias of meta.aliases) {
      if (used.has(alias)) continue;
      used.add(alias);
      entries.push({ name: `${safeName}/cursors/${alias}`, type: "symlink", target: meta.primary });
    }
  }

  entries.push({
    name: `${safeName}/install-linux.sh`,
    type: "file",
    mode: 0o755,
    data: te.encode(
      [
        "#!/usr/bin/env bash",
        "set -euo pipefail",
        'SRC_DIR="$(cd "$(dirname "$0")" && pwd)"',
        `TARGET="$HOME/.local/share/icons/${safeName}"`,
        'mkdir -p "$HOME/.local/share/icons" "$HOME/.icons"',
        'rm -rf "$TARGET"',
        'cp -a "$SRC_DIR" "$TARGET"',
        `ln -sfn "$TARGET" "$HOME/.icons/${safeName}"`,
        `if command -v plasma-apply-cursortheme >/dev/null 2>&1; then plasma-apply-cursortheme "${safeName}" || true; fi`,
        `echo "Installed ${safeName} to $TARGET"`,
        "",
      ].join("\n"),
    ),
  });

  entries.push({
    name: `${safeName}/README_LINUX.txt`,
    type: "file",
    data: te.encode(
      [
        `=== ${safeName} Linux Xcursor Theme ===`,
        `Source: ${SITE_URL}`,
        "KDE: System Settings -> Cursors -> Install from File... (.tar.gz)",
        `CLI: tar -xzf ${safeName}_Linux_Xcursor.tar.gz -C ~/.local/share/icons/`,
        "",
      ].join("\n"),
    ),
  });

  return buildPosixTar(entries);
}

/**
 * Return browser-inlinable JS definitions of the exact same tested TOML-driven codec functions.
 */
export function getCursorCodecInlineJs() {
  return [
    `const CURSOR_STUDIO_CONFIG = ${JSON.stringify(CURSOR_STUDIO_CONFIG)};`,
    `const WIN_ROLE_ORDER = ${JSON.stringify(WIN_ROLE_ORDER)};`,
    `const XCURSOR_ROLES = ${JSON.stringify(XCURSOR_ROLES)};`,
    `const WIN_REG_FLAG = ${JSON.stringify(WIN_REG_FLAG)};`,
    `const LINUX_INHERITS = ${JSON.stringify(LINUX_INHERITS)};`,
    `const FALLBACK_THEME = ${JSON.stringify(FALLBACK_THEME)};`,
    `const MAX_THEME_LEN = ${JSON.stringify(MAX_THEME_LEN)};`,
    `const SITE_URL = ${JSON.stringify(SITE_URL)};`,
    cursorError.toString(),
    writeFourCC.toString(),
    writeDibRow.toString(),
    encodeDibFrame.toString(),
    encodeCur.toString(),
    encodeAni.toString(),
    sanitizeAsciiThemeName.toString(),
    marketThemeName.toString(),
    buildInstallInf.toString(),
    makeCrcTable.toString(),
    makeZipRecord.toString(),
    buildStoreZip.toString(),
    pixelDistSq.toString(),
    floodFillCorner.toString(),
    removeEdgeBackground.toString(),
    writeXcurChunk.toString(),
    encodeXcursor.toString(),
    makeTarHeader.toString(),
    buildPosixTar.toString(),
    buildLinuxXcursorTar.toString(),
  ].join("\n");
}
