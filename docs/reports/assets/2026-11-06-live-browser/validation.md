# R59 验证记录

日期为 2026-11-06。本文件保留最终验证口径；临时凭据和用户数据不归档，完整构建日志在清理后不再保留。

## 桌面检查

最后一轮执行 `python3 Scripts/test.py`，先构建，再为整个测试进程组设置 60 秒硬上限，退出码 0。

```text
WorkBuddyBridgeTests: 22 tests, 0.011 s
RelaySessionTests: 47 tests, 0.285 s
RelayCoreTests: 395 tests, 27.569 s
RelayBrowserTests: 2 tests, 0.125 s
Total: 466 tests
```

新增测试覆盖 URL 协议／内嵌凭据校验、参数校验、只读工具表、Codex 逐项配置且保留真实写注解、HTTP 来源／大小／重复头／管道请求拒绝、真实 HTTP 启停、跨会话凭据隔离、关页重开撤销和显式白名单不自动增权。逐项输出见 `native-test-results.txt`。

此前一次并发检查中 `closingAHoveredPanelAllowsTheNextHoverToOpenItAgain` 与 `aQuickPointerPassDoesNotOpenAndReentryCancelsCollapse` 在 30／50 毫秒计时断言失败。停止并发客户端检查后，最后全量通过；未改动旧测试，不宣称消除了所有计时波动。

## 真实页面

隔离应用使用独立 Bundle ID、临时数据目录和 Vite 5196 端口。`RelayBrowserSmoke` 只在 `--ui-test` 与显式环境变量下运行，六项最终检查全部完成，见 `webview-smoke.txt`。

真实客户端通过 `RelayProviders` 接入，而不是直接模拟模型响应。Claude 返回 `BROWSER_CLIENT_PASS`，实测 snapshot、fill、click、Edit、snapshot、screenshot；页面内任务条目与标题更新均在窗口中可见。

Codex 首轮 snapshot 成功，fill 报 `MCP tool call requires approval, but approval policy is never`。随后只为 `dravion_browser` 本轮可用工具加入 `approval_mode = approve`，服务默认 `prompt`，保持原全局 never 与原沙箱。安装版 App Server 的 `config/read` 确认逐项配置解析，见 `codex-config-check.json`。重跑 snapshot 成功，但上游账户并发限流后达到 120 秒调用上限，不将写动作标为实测通过。

HTTP 页面脚本的元素前缀由宿主 UUID 提供，不依赖只在安全上下文可用的 `crypto.randomUUID`。手动导航失败后保留失败地址，刷新／重试重新打开该地址；实际从 5196 导航到未运行的 5197 并重试，仍显示 5197 连接失败，再回 5196 恢复成功。

## 原生窗口与安装

浅色与深色、390 点窄屏、手动表单输入、Agent 操作后人工接管、关闭恢复三栏和重开地址、联网访问以及后退前进已现场验证。窗口截图不等同于跨域 iframe、远程开发服务或所有浏览器事件的验证。

打包命令是 `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer python3 Scripts/bundle.py`。正式 Apple Development 签名的主应用与扩展通过 `codesign --verify --deep --strict`。隔离 QA 副本使用单独 Bundle ID 和临时签名，不作为正式安装包。

安装前读到 0 个运行中任务，29 个已有任务状态为 1 paused、14 failed、10 cancelled、4 succeeded。旧应用正常退出后替换安装；正式包启动成功，会话页出现“打开页面”，真实加载 Vite 预览成功，再关闭验证页面。没有发送业务消息或恢复暂停任务。

版本与主程序摘要记录在 `build-manifest.json`。所有本轮测试服务、QA 应用与临时 MCP 凭据在归档证据后删除，实际清理范围及字节数见 `cleanup.json`。

## 根仓库检查

`npm run verify` 的边界、许可、TypeScript 检查通过。测试共 28 文件，其中 27 通过；229 项通过、2 项跳过，失败套件为 `automation-workflow.test.ts` 的 Temporal `beforeAll`。第一次旧配置等待到 120 秒超时，后两次均使用进程组 60 秒硬上限并正常终止遗留子进程。没有修改这个无关套件。

## 官方接口核对

实现核对了 Apple WKWebView 的隔离脚本与截图接口、MCP 2025-03-26 Streamable HTTP，以及当前 Codex MCP 的逐工具审批配置。来源已登记在仓库来源文档。

Codex 官方文档：`https://learn.chatgpt.com/docs/extend/mcp?surface=cli`。只使用其本轮服务的工具配置；没有写入用户全局配置。
