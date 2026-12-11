# 跨端客户端引导

订阅门户的「客户端与订阅导入」从 `web/client-guide.toml` 读取安装地址、导入文案和客户端对应的订阅格式。Vite 在构建时读取 TOML。客户端由各自上游分发，订阅仍由现有的 Lilyco API 提供。

- Android 的 FlClash 使用其 `flclash://install-config` 协议。Clash Meta 使用包含官方包名的 Android Intent，避免两款应用同时安装时共用的协议被错误的应用接管。浏览器不支持唤起时可复制链接，在应用内导入。
- HarmonyOS NEXT 的 ClashBox 使用华为应用市场入口，并提供项目的签名安装说明。仍支持 APK 的旧版鸿蒙可使用 Android 版。
- Windows、macOS 和 Linux 提供 Clash Verge Rev 与 FlClash。Clash Verge Rev 继续支持 `clash://install-config`。
- iPhone 和 iPad 提供 Shadowrocket 的 App Store 入口。复制按钮显式使用 `format=shadowrocket`，其余客户端使用 `format=clash`。导入和复制按钮仅在会话已加载订阅资料时显示。
