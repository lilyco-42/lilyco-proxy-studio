#!/usr/bin/env bash
set -euo pipefail

root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
core_version=1.14.9
core_hash=24cadd90f6907ea0c5786a7dd61a3bfc1aa6b6fd0c4455fcf8737b57f6018f33
core_archive="sing-box-${core_version}-linux-amd64.tar.gz"
cache_dir="${XDG_CACHE_HOME:-$HOME/.cache}/lilyco-proxy-core"
dist_dir="$root/dist"
mkdir -p "$cache_dir" "$dist_dir"

if [[ $(uname -sm) != "Linux x86_64" ]]; then
  printf '%s\n' 'The current package targets Linux x86-64.' >&2
  exit 1
fi
if [[ ! -f "$cache_dir/$core_archive" ]]; then
  gh release download "v$core_version" --repo SagerNet/sing-box --pattern "$core_archive" --dir "$cache_dir"
fi
printf '%s  %s\n' "$core_hash" "$cache_dir/$core_archive" | sha256sum --check -

cd "$root"
electron_executable=$(node -p 'require("electron")')
test -x "$electron_executable"
version=$(node -p 'require("./package.json").version')
stage=$(mktemp -d "$dist_dir/stage.XXXXXXXX")
trap 'rm -rf -- "$stage"' EXIT
app_folder="$stage/Lilyco-Proxy"
mkdir -p "$app_folder"
cp -a "$(dirname -- "$electron_executable")/." "$app_folder/"
mv "$app_folder/electron" "$app_folder/lilyco-proxy"

mkdir -p "$app_folder/resources/app" "$app_folder/resources/core"
cp package.json main.cjs preload.cjs config.cjs navigation.cjs core.cjs "$app_folder/resources/app/"
cp -r ui "$app_folder/resources/app/ui"
cp README.md "$app_folder/使用说明.md"
tar -xzf "$cache_dir/$core_archive" --strip-components=1 -C "$app_folder/resources/core" \
   "sing-box-${core_version}-linux-amd64/sing-box" "sing-box-${core_version}-linux-amd64/LICENSE"
printf 'sing-box v%s source: https://github.com/SagerNet/sing-box/tree/v%s\n' "$core_version" "$core_version" > "$app_folder/resources/core/SOURCE.txt"

archive="Lilyco-Proxy-${version}-linux-x64.tar.gz"
tar -czf "$dist_dir/$archive" -C "$stage" Lilyco-Proxy
( cd "$dist_dir" && sha256sum "$archive" > "$archive.sha256" )
printf '%s\n' "$dist_dir/$archive"
