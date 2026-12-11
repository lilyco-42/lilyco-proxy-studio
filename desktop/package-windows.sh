#!/usr/bin/env bash
set -euo pipefail

root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
cache="${XDG_CACHE_HOME:-$HOME/.cache}/lilyco-proxy-core"
dist="$root/dist"
mkdir -p "$cache" "$dist"
electron="electron-v45.7.0-win32-x64.zip"
core="sing-box-1.14.9-windows-amd64.zip"

gh release download v45.7.0 --repo electron/electron --pattern "$electron" --dir "$cache" --skip-existing
gh release download v1.14.9 --repo SagerNet/sing-box --pattern "$core" --dir "$cache" --skip-existing
printf '%s  %s\n' 911cf1d9f6f0af55971f53a3e316b5c22706eaba6c54095f976446932c3cfd82 "$cache/$electron" | sha256sum --check -
printf '%s  %s\n' 51fe912f6b357aca1863a747e9e521603c922fdc1557eecbef5f1271186c76f1 "$cache/$core" | sha256sum --check -

stage=$(mktemp -d "$dist/stage.XXXXXXXX")
trap 'rm -rf -- "$stage"' EXIT
app="$stage/Lilyco-Proxy"
unzip -q "$cache/$electron" -d "$app"
mv "$app/electron.exe" "$app/lilyco-proxy.exe"
mkdir -p "$app/resources/app" "$app/resources/core"
cd "$root"
cp package.json main.cjs preload.cjs config.cjs navigation.cjs core.cjs "$app/resources/app/"
cp -r ui "$app/resources/app/ui"
cp README.md "$app/使用说明.md"
unzip -jq "$cache/$core" '*/sing-box.exe' '*/LICENSE' -d "$app/resources/core"
printf '%s\n' 'sing-box v1.14.9 source: https://github.com/SagerNet/sing-box/tree/v1.14.9' > "$app/resources/core/SOURCE.txt"

version=$(node -p 'require("./package.json").version')
archive="Lilyco-Proxy-${version}-windows-x64.zip"
(cd "$stage" && zip -qr "$dist/$archive" Lilyco-Proxy)
(cd "$dist" && sha256sum "$archive" > "$archive.sha256")
printf '%s\n' "$dist/$archive"
