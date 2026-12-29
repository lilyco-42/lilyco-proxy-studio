// Pure zero-dependency Windows .cur (32-bit BGRA DIB + AND mask),
// .ani (RIFF/ACON), Windows 10/11 Install.inf, and Store-mode ZIP codec.
// Adapted from MIT-licensed reference specs:
//   - pyrefyre64/cursor-creator (MIT): WIN_ROLE_ORDER, Install.inf, RIFF ACON layout
//   - damieng/Anim8Cursor (MIT): 32-bit BGRA DIB BMP + 1-bit AND mask encoding
// Designed to run identically in Node tests and inlined inside /tools/ browser JS.

export const WIN_ROLE_ORDER = [
  "Arrow",
  "Help",
  "AppStarting",
  "Wait",
  "Crosshair",
  "IBeam",
  "NWPen",
  "No",
  "SizeNS",
  "SizeWE",
  "SizeNWSE",
  "SizeNESW",
  "SizeAll",
  "UpArrow",
  "Hand",
];

/**
 * Encode one RGBA frame as a 32-bit BGRA DIB BMP + 1-bit AND mask payload
 * (compatible with Windows XP/7/10/11, GDI+, RealWorld Cursor Editor, and high-DPI .cur).
 * @param {Uint8ClampedArray|Uint8Array} rgba  top-to-bottom RGBA pixels (size*size*4)
 * @param {number} size  width and height in pixels (1..256)
 * @returns {Uint8Array}
 */
export function encodeDibFrame(rgba, size) {
  const headerSize = 40;
  const xorRowBytes = size * 4;
  const xorBytes = xorRowBytes * size;
  const andRowBytes = Math.ceil(size / 32) * 4;
  const andBytes = andRowBytes * size;
  const total = headerSize + xorBytes + andBytes;
  const buf = new ArrayBuffer(total);
  const view = new DataView(buf);
  const out = new Uint8Array(buf);

  // BITMAPINFOHEADER (40 bytes)
  view.setUint32(0, headerSize, true); // biSize
  view.setInt32(4, size, true); // biWidth
  view.setInt32(8, size * 2, true); // biHeight (XOR + AND)
  view.setUint16(12, 1, true); // biPlanes
  view.setUint16(14, 32, true); // biBitCount (32-bit BGRA)
  view.setUint32(16, 0, true); // biCompression = BI_RGB
  view.setUint32(20, xorBytes + andBytes, true); // biSizeImage
  view.setInt32(24, 0, true);
  view.setInt32(28, 0, true);
  view.setUint32(32, 0, true);
  view.setUint32(36, 0, true);

  const xorOffset = headerSize;
  const andOffset = headerSize + xorBytes;

  // Bottom-up rows for BMP
  for (let y = 0; y < size; y++) {
    const dstY = size - 1 - y;
    const xorRow = xorOffset + dstY * xorRowBytes;
    const andRow = andOffset + dstY * andRowBytes;
    for (let x = 0; x < size; x++) {
      const srcIdx = (y * size + x) * 4;
      const r = rgba[srcIdx];
      const g = rgba[srcIdx + 1];
      const b = rgba[srcIdx + 2];
      const a = rgba[srcIdx + 3];
      const dstIdx = xorRow + x * 4;
      // Zero RGB on fully transparent pixels to avoid fringe artifacts on legacy renderers
      if (a === 0) {
        out[dstIdx] = 0;
        out[dstIdx + 1] = 0;
        out[dstIdx + 2] = 0;
        out[dstIdx + 3] = 0;
        // Mark transparent bit in AND mask (1 = transparent)
        out[andRow + (x >> 3)] |= 1 << (7 - (x & 7));
      } else {
        out[dstIdx] = b;
        out[dstIdx + 1] = g;
        out[dstIdx + 2] = r;
        out[dstIdx + 3] = a;
      }
    }
  }
  return out;
}

/**
 * Build a Windows .cur file (type=2) supporting multiple DPI sizes.
 * @param {Array<{size:number, xhot:number, yhot:number, rgba:Uint8ClampedArray|Uint8Array}>} frames
 * @returns {Uint8Array}
 */
export function encodeCur(frames) {
  if (!frames || !frames.length) throw new Error("At least one cursor frame is required");
  const dibs = frames.map((f) => encodeDibFrame(f.rgba, f.size));
  const dirSize = 6 + frames.length * 16;
  const totalSize = dirSize + dibs.reduce((sum, d) => sum + d.length, 0);
  const buf = new ArrayBuffer(totalSize);
  const view = new DataView(buf);
  const out = new Uint8Array(buf);
  let pos = 0;

  // ICONDIR (6 bytes)
  view.setUint16(pos, 0, true); pos += 2; // idReserved
  view.setUint16(pos, 2, true); pos += 2; // idType = 2 (Cursor)
  view.setUint16(pos, frames.length, true); pos += 2;

  let dataPos = dirSize;
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    const dib = dibs[i];
    const sz = f.size;
    const xh = Math.max(0, Math.min(sz - 1, Math.round(f.xhot || 0)));
    const yh = Math.max(0, Math.min(sz - 1, Math.round(f.yhot || 0)));
    out[pos++] = sz >= 256 ? 0 : sz;
    out[pos++] = sz >= 256 ? 0 : sz;
    out[pos++] = 0; // bColorCount
    out[pos++] = 0; // bReserved
    view.setUint16(pos, xh, true); pos += 2; // wXHotspot
    view.setUint16(pos, yh, true); pos += 2; // wYHotspot
    view.setUint32(pos, dib.length, true); pos += 4; // dwBytesInRes
    view.setUint32(pos, dataPos, true); pos += 4; // dwImageOffset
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
  if (!animFrames || !animFrames.length) throw new Error("At least one animation frame is required");
  const nFrames = animFrames.length;
  const curChunks = animFrames.map((af) => encodeCur(af.sizeFrames));
  const jiffies = animFrames.map((af) => Math.max(1, Math.round((Number(af.delayMs) || 200) * 60 / 1000)));
  const firstJiffy = jiffies[0];
  const needRate = jiffies.some((j) => j !== firstJiffy);
  const rateChunkSize = needRate ? 8 + nFrames * 4 : 0;

  const iconPads = curChunks.map((d) => d.length & 1);
  const totalIconBytes = curChunks.reduce((sum, d, i) => sum + 8 + d.length + iconPads[i], 0);
  const listPayload = 4 + totalIconBytes; // 'fram' + icon subchunks
  const riffPayload = 4 + 44 + rateChunkSize + 8 + listPayload; // 'ACON' + anih(44) + rate? + LIST(8+listPayload)
  const buf = new ArrayBuffer(8 + riffPayload);
  const view = new DataView(buf);
  const out = new Uint8Array(buf);
  let pos = 0;

  const write4cc = (s) => {
    for (let i = 0; i < 4; i++) out[pos++] = s.charCodeAt(i);
  };

  write4cc("RIFF");
  view.setUint32(pos, riffPayload, true); pos += 4;
  write4cc("ACON");

  // anih chunk (8 + 36 = 44 bytes)
  write4cc("anih");
  view.setUint32(pos, 36, true); pos += 4; // chunk size
  view.setUint32(pos, 36, true); pos += 4; // cbSizeOf
  view.setUint32(pos, nFrames, true); pos += 4; // cFrames
  view.setUint32(pos, nFrames, true); pos += 4; // cSteps
  view.setUint32(pos, 0, true); pos += 4; // cx
  view.setUint32(pos, 0, true); pos += 4; // cy
  view.setUint32(pos, 0, true); pos += 4; // cBitCount
  view.setUint32(pos, 0, true); pos += 4; // cPlanes
  view.setUint32(pos, firstJiffy, true); pos += 4; // JifRate
  view.setUint32(pos, 0x01, true); pos += 4; // fl = AF_ICON

  if (needRate) {
    write4cc("rate");
    view.setUint32(pos, nFrames * 4, true); pos += 4;
    for (const j of jiffies) {
      view.setUint32(pos, j, true); pos += 4;
    }
  }

  write4cc("LIST");
  view.setUint32(pos, listPayload, true); pos += 4;
  write4cc("fram");

  for (let i = 0; i < nFrames; i++) {
    const cur = curChunks[i];
    write4cc("icon");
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
    .slice(0, 36);
  return cleaned || "LilycoPetCursor";
}

/**
 * Build a CRLF Windows 10/11 Install.inf that registers a cursor scheme under
 * Control Panel\Cursors\Schemes so right-click -> Install works cleanly.
 * @param {string} themeName  ASCII-sanitized scheme & folder name
 * @param {Record<string,string>} roleToFilename  e.g. { Arrow: "Normal.cur", Hand: "Link.cur", Wait: "Busy.ani" }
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
    `HKCU,"Control Panel\\Cursors\\Schemes","${safeName}",0x00010000,"${schemeValue}"`,
    "",
    "[Scheme.Cur]",
    copyList,
    "",
  ].join("\r\n");
}

/**
 * Pure JS Store-mode ZIP archive builder (CRC32 + UTF-8 filename flag).
 * @param {Array<{name:string, data:Uint8Array}>} entries
 * @returns {Uint8Array}
 */
export function buildStoreZip(entries) {
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  const crc32 = (bytes) => {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const te = new TextEncoder();
  const locals = [];
  const centrals = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = te.encode(entry.name);
    const data = entry.data instanceof Uint8Array ? entry.data : new Uint8Array(entry.data);
    const crc = crc32(data);
    const size = data.length;

    const lfh = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(lfh.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local file header signature
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // compression = 0 (store)
    lv.setUint16(10, 0, true); // mod time
    lv.setUint16(12, 0x5421, true); // mod date
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    lfh.set(nameBytes, 30);

    const cdh = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cdh.buffer);
    cv.setUint32(0, 0x02014b50, true); // Central dir signature
    cv.setUint16(4, 20, true); // version made by
    cv.setUint16(6, 20, true); // version needed
    cv.setUint16(8, 0x0800, true); // UTF-8 filename flag
    cv.setUint16(10, 0, true); // store
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    cdh.set(nameBytes, 46);

    locals.push(lfh, data);
    centrals.push(cdh);
    offset += lfh.length + data.length;
  }

  const cdSize = centrals.reduce((s, b) => s + b.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true); // End of central directory signature
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const out = new Uint8Array(offset + cdSize + eocd.length);
  let p = 0;
  for (const part of locals) { out.set(part, p); p += part.length; }
  for (const part of centrals) { out.set(part, p); p += part.length; }
  out.set(eocd, p);
  return out;
}

/**
 * Edge-connected flood-fill background remover (removes solid/white outer backdrop
 * without punching holes inside white pet fur or arrow interiors).
 * Mutates and returns a copy of RGBA pixel data.
 * @param {Uint8ClampedArray|Uint8Array} srcRgba
 * @param {number} width
 * @param {number} height
 * @param {number} tolerance  0..120 (0 = disabled)
 * @returns {Uint8ClampedArray}
 */
export function removeEdgeBackground(srcRgba, width, height, tolerance) {
  const out = new Uint8ClampedArray(srcRgba);
  const tol = Number(tolerance) || 0;
  if (tol <= 0 || width <= 0 || height <= 0) return out;

  // Sample 4 corners; only flood-fill from opaque corners
  const corners = [
    0,
    width - 1,
    (height - 1) * width,
    height * width - 1,
  ];
  const queue = new Int32Array(width * height);
  const tolSq = tol * tol * 3;

  for (const cIdx of corners) {
    const baseOff = cIdx * 4;
    const ba = out[baseOff + 3];
    if (ba < 20) continue;
    const visited = new Uint8Array(width * height);
    const br = out[baseOff];
    const bg = out[baseOff + 1];
    const bb = out[baseOff + 2];

    let head = 0;
    let tail = 0;
    queue[tail++] = cIdx;
    visited[cIdx] = 1;

    while (head < tail) {
      const idx = queue[head++];
      const off = idx * 4;
      const a = out[off + 3];
      if (a < 10) {
        out[off + 3] = 0;
      } else {
        const dr = out[off] - br;
        const dg = out[off + 1] - bg;
        const db = out[off + 2] - bb;
        const distSq = dr * dr + dg * dg + db * db;
        if (distSq > tolSq) continue;
        // Soft anti-aliased feather near edge tolerance
        if (distSq > tolSq * 0.55) {
          const ratio = (Math.sqrt(distSq) - Math.sqrt(tolSq * 0.55)) / Math.max(1, Math.sqrt(tolSq) - Math.sqrt(tolSq * 0.55));
          out[off + 3] = Math.round(a * Math.max(0, Math.min(1, ratio)));
        } else {
          out[off + 3] = 0;
        }
      }

      const x = idx % width;
      const y = (idx - x) / width;
      if (x > 0 && !visited[idx - 1]) { visited[idx - 1] = 1; queue[tail++] = idx - 1; }
      if (x + 1 < width && !visited[idx + 1]) { visited[idx + 1] = 1; queue[tail++] = idx + 1; }
      if (y > 0 && !visited[idx - width]) { visited[idx - width] = 1; queue[tail++] = idx - width; }
      if (y + 1 < height && !visited[idx + width]) { visited[idx + width] = 1; queue[tail++] = idx + width; }
    }
  }
  return out;
}

/**
 * Return browser-inlinable JS definitions of the exact same tested codec functions.
 * Keeps Node unit tests and browser /tools/?tool=cursor 100% in sync!
 */
export function getCursorCodecInlineJs() {
  return [
    `const WIN_ROLE_ORDER = ${JSON.stringify(WIN_ROLE_ORDER)};`,
    encodeDibFrame.toString(),
    encodeCur.toString(),
    encodeAni.toString(),
    sanitizeAsciiThemeName.toString(),
    buildInstallInf.toString(),
    buildStoreZip.toString(),
    removeEdgeBackground.toString(),
  ].join("\n");
}
