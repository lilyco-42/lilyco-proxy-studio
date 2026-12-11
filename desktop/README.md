# Lilyco Proxy 桌面版

解压便携包。Linux x86-64 运行 `Lilyco-Proxy/lilyco-proxy`，Windows x64 运行 `Lilyco-Proxy/lilyco-proxy.exe`。点击「我的订阅」后可使用已有邮箱或订阅凭证。进入「套餐与充值」即可使用 Lilyco 钱包、查看套餐和查询支付。收银台在应用中显示，到账和订单状态由 Lilyco 服务端确认。

登录且套餐可用时点击「连接代理」。程序启动本机 HTTP / SOCKS5 代理。点击「复制地址」，将地址填入需要使用代理的浏览器或应用。桌面版退出时关闭代理进程。此版本使用本地代理端口，系统代理由用户在系统或应用内设置。

Linux 构建执行 `npm ci` 和 `bash package-linux.sh`。Windows 便携包可通过 `bash package-windows.sh` 在 Linux 构建。代理内核是独立执行的 sing-box v1.14.9，安装包内附其许可证。请在客户端发行页同时提供该版本的内核源码归档。Electron 许可随其原版运行时一起打包。
