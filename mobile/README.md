# Lilyco Proxy for Android

在 ARM64 Android 设备上安装 Lilyco Proxy APK 后，可在应用内进入「我的订阅」或「套餐与充值」。连接时 Android 会请求系统 VPN 权限。Lilyco 账号和收银台使用 HTTPS 直连，VPN 负责其他应用的流量。

项目需要 Android SDK 35、JDK 17 和 Gradle 8.13。运行 `bash package-android.sh` 获取签名 APK。发布时保管同一签名密钥。

移动端使用 GPL-3.0-or-later。内核绑定来自 [singbox-android/libbox 1.14.7](https://github.com/singbox-android/libbox/releases/tag/1.14.7)，对应 [sing-box v1.14.7](https://github.com/SagerNet/sing-box/tree/v1.14.7)。发行页同时提供内核与绑定源码。
