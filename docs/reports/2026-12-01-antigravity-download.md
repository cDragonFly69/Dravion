# Antigravity 官网无法打开的排查记录

日期：2026-12-01。范围：用户访问 Antigravity 官网下载桌面 App 时的网络故障。

## 结论

已复现浏览器连接被关闭。官网和桌面安装包能通过本机直连访问，但经当前 FlClash 代理访问官网时，TLS 握手失败。尚未完成换节点后的浏览器验证。

## 已确认的情况

Chrome 显示 `ERR_CONNECTION_CLOSED`。系统 HTTPS 代理指向 FlClash 的 `127.0.0.1:7890`，Antigravity 域名匹配“节点列表”。观察时选中的是“美国住宅·AWSJP·5倍消耗”。

命令行直连官网返回 HTTP 200，经同一个代理端口则在 CONNECT 成功后报 `SSL_ERROR_SYSCALL`。这将故障范围缩小到当前代理访问路径，但还不能确定该路径中的具体故障环节。

官网提供的 Apple Silicon 桌面 App 链接返回 HTTP 206，成功读取了请求的 1 字节。此验证证明下载入口可达，不证明完整文件下载或安装成功。

## 未完成的操作

用户已授权在打不开时切换 FlClash 节点。尝试切换“美国·AWSJP·1倍消耗”时，自动审批审核连续两次超时，工具未确认执行。已请用户手动切换，收到完成确认后再验证浏览器和代理连接。

本次未修改 Tavro 源码，也未安装 Antigravity。仅关闭了本次创建的官网测试标签页，保留用户已有浏览器窗口和标签页。

## 证据与复核

脱敏后的命令、结果、代理状态和验证限制保存在 [验证记录](assets/2026-12-01-antigravity-download/verification.json)。记录中不包含原始浏览器历史、认证回调、订阅配置或凭据。

在运行 FlClash、监听端口为 7890 的这台 Mac 上，可分别执行以下命令。第二条成功仅说明代理请求恢复，仍须在 Chrome 中重新打开官网确认。

```sh
curl --noproxy '*' -I --connect-timeout 8 --max-time 15 https://antigravity.google/download
curl --proxy http://127.0.0.1:7890 -I --connect-timeout 8 --max-time 15 https://antigravity.google/download
```

本项是用户追加的本机网络排查，不属于 Tavro 产品代码阶段交付，未运行源码构建或测试。
