# Pet / OC Cursor Studio Architecture (`/lyco_dev`)

## Goal
Provide a 100% browser-local, zero-backend-cost Windows + Linux mouse cursor skin creator at `/tools/?tool=cursor` that converts user-owned pet photos or original OC art into high-DPI static/animated cursor packs and funnels users to `draw.lilyco42.top/?template=pet-cursor-normal`.

## Design & Why

### 1. Externalized TOML Configuration (`web/cursor-studio.toml`)
All business constants, 15-slot Windows registry order, Linux Xcursor primary/alias mappings, default hotspots, and full `zh-CN` / `en` UI + shell strings live in `web/cursor-studio.toml` (parsed via `smol-toml`). No locale strings or protocol tables are hardcoded inside encoder logic.

### 2. Rule-of-4 Pure Binary Codec (`web/cursor-codec.mjs`)
Every exported function enforces `<= 4` parameters, `<= 4` nesting levels, and structured coded errors (`E_CURSOR_INVALID_SIZE`, `E_CURSOR_EMPTY_FRAMES`, `E_CURSOR_EMPTY_ANIM`, `E_CURSOR_EMPTY_XCUR`):
- **Windows `.cur`**: Multi-DPI (`32/48/64px`) container (`idType = 2`) with 32-bit BGRA bottom-up DIB BMP + 1-bit AND transparency mask (100% compatible across Windows 7/10/11, GDI+, games, and RealWorld Cursor Editor).
- **Windows `.ani`**: Standard RIFF `ACON` with `anih` (`AF_ICON = 0x01`), optional per-frame `rate` (jiffies = `round(ms * 60 / 1000)`), and word-aligned `LIST fram` `icon` chunks.
- **Windows `Install.inf`**: Strictly ASCII-sanitized folder/file names + CRLF (`\r\n`) to prevent Chinese Windows CP936 `setupapi` copy failures, writing `HKCU\Control Panel\Cursors\Schemes` as `REG_EXPAND_SZ` (`0x00020000`).
- **Windows `.zip`**: Zero-dependency Store-mode ZIP with IEEE CRC32 and UTF-8 filename flag (`0x0800`).
- **Linux Xcursor (`.tar.gz`)**: `Xcur` v1.0 (`0x72756358`) with premultiplied ARGB LE pixels, multi-size + multi-frame `delay`, packaged into POSIX `ustar` tar with `index.theme` (`Inherits=breeze_cursors,Adwaita,default`), KDE/GNOME/GTK/Qt symlinks, and `install-linux.sh`, gzipped client-side via `CompressionStream('gzip')`.
- **Smart Edge Background Removal**: 4-corner connected flood-fill (`floodFillCorner`) removes solid outer AI backdrops while preserving enclosed white pet fur.

### 3. Cross-Platform UI & Accessibility (`web/hub-shell.mjs` + `web/tools-page.mjs`)
- Follow-system / Light / Dark theme and Follow-system / `zh-CN` / `en` language controls with storage fallback, `document.documentElement.lang` updates, and state-preserving dynamic re-rendering.
- Keyboard & touch parity: `Ctrl/Cmd+K` Command Palette, `Esc`, `Ctrl/Cmd+Shift+D`, `Ctrl/Cmd+Shift+L`, `Ctrl/Cmd+Enter` (IME-guarded).
- Mobile hard lines: `>= 16px` inputs (`@media (max-width: 767px)`), `>= 44px` touch targets, `env(safe-area-inset-bottom)`, and 4-breakpoint (`320 / 390 / 768 / 1440px`) zero horizontal overflow.

## Verification Matrix
1. **Node Unit Tests**: `node --test web/cursor-codec.test.mjs web/edge.test.mjs` (binary headers, Python `zipfile` CRC, POSIX `tar`, Rule-of-4 arity, TOML i18n parity & zero CJK leak in `en`, `new Function()` JS syntax check).
2. **Native Linux Verification**: System `/usr/lib/libXcursor.so.1` (`XcursorLibraryLoadImages`) verified across `32/48/64px`, symlink aliases, and 2-frame animation delays.
3. **Wine Win32 Verification**: `rundll32 setupapi,InstallHinfSection DefaultInstall 132 .\Install.inf` + `reg query` (`REG_EXPAND_SZ`) + Winelib `user32.dll` `LoadImageA(IMAGE_CURSOR)` + `GetIconInfo`.
4. **Browser 4-Breakpoint Verification**: `320 / 390 / 768 / 1440px` × Light/Dark × Language switch state-preservation × `Ctrl+K` Command Palette × Reload persistence.
