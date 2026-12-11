#!/usr/bin/env bash
set -euo pipefail

root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:?Set the Android SDK path}}"
apksigner="$sdk/build-tools/35.0.0/apksigner"
gradle_cli="${GRADLE_BIN:-gradle}"
core_version=1.14.7
core_hash=5876e77032dfecbe0f4d5f8ac2781a63dabcbdb9c0c121e0ed01213d55921157
cache_dir="${XDG_CACHE_HOME:-$HOME/.cache}/lilyco-proxy-core/android"
dist_dir="$root/dist"
mkdir -p "$cache_dir" "$root/app/libs" "$dist_dir"

if [[ ! -f "$cache_dir/libbox.aar" ]]; then
  gh release download "$core_version" --repo singbox-android/libbox --pattern libbox.aar --dir "$cache_dir"
fi
printf '%s  %s\n' "$core_hash" "$cache_dir/libbox.aar" | sha256sum --check -
cp "$cache_dir/libbox.aar" "$root/app/libs/libbox.aar"

if [[ "${LILYCO_ANDROID_BUILD_TYPE:-release}" == "debug" ]]; then
  "$gradle_cli" -p "$root" :app:assembleDebug
  exit
fi

: "${LILYCO_ANDROID_KEYSTORE:?Set a release keystore}"
: "${LILYCO_ANDROID_KEYSTORE_PASSWORD_FILE:?Set a keystore password file}"
"$gradle_cli" -p "$root" -PlilycoAndroidAbi=arm64-v8a :app:assembleRelease
unsigned_apk="$root/app/build/outputs/apk/release/app-release-unsigned.apk"
version=$("$sdk/build-tools/35.0.0/aapt" dump badging "$unsigned_apk" | sed -n "s/^package: .*versionName='\([^']*\)'.*/\1/p")
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
archive="Lilyco-Proxy-${version}-android-arm64.apk"
"$apksigner" sign --ks "$LILYCO_ANDROID_KEYSTORE" --ks-key-alias lilyco-android \
  --ks-pass "file:$LILYCO_ANDROID_KEYSTORE_PASSWORD_FILE" --out "$dist_dir/$archive" \
  "$unsigned_apk"
"$apksigner" verify "$dist_dir/$archive"
( cd "$dist_dir" && sha256sum "$archive" > "$archive.sha256" )
printf '%s\n' "$dist_dir/$archive"
