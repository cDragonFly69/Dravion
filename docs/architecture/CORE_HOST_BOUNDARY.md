# Core 与 Platform Host 边界

当前平台 TypeScript Core 已经较少依赖桌面 UI，但 macOS `RelayCore` 仍直接使用 Foundation、SQLite3、Security、Darwin 进程和系统服务。Host 与 Core 的边界存在，但主要是 Swift target、Electron 子进程和 Runtime 接口这种部署边界，还没有完整的可移植 Platform Contract。

本文件不主张立刻把 Swift 改写为 TypeScript。目标是把 OS 能力收窄到明确接口，让关键规则能独立测试，再决定哪些模块值得迁移。

## 1. 今天的边界

| 责任 | 当前实现 | 是否依赖 Host |
| --- | --- | --- |
| 领域状态与完成规则 | `packages/core/src/workforce/` | 基本不依赖，可独立测试 |
| 平台任务工作流 | `apps/orchestrator/src/workflows/` | 依赖 Temporal SDK 和 Activities |
| ACP Runtime | `apps/runtime-host/src/acp-session.ts` | 依赖沙箱与 ACP SDK |
| Tool 权限与审计 | `apps/tool-gateway/src/gateway.ts` | 依赖 PostgreSQL 与 MCP SDK |
| 本机任务调度 | `RelayScheduler` | 依赖 RelayStore、ProcessRunner、系统时段与执行器 |
| 员工与工作流 | `RelayWorkforceHost` | 依赖 RelayScheduler、SQLite、Clock、通知和文件 |
| 知识 | `RelayKnowledgeStore` | 依赖文件系统、SQLite、FTS/向量和本机数据目录 |
| Windows Portable | `PortableRuntime` | 与 Electron 同进程，直接使用 Node 文件、进程和 safeStorage |

平台 Domain 代码不是完全纯净：`apps/orchestrator` 同时依赖 Runtime Host、Tool Gateway、Sandbox 和 DB，属于组合根与流程承载，不应误标为可移植纯领域层。

## 2. Host 应提供的能力

Platform Contract 第一批只抽象当前真实使用且有安全影响的能力：

| 能力 | 需要的语义 |
| --- | --- |
| FileSystem | 受限根目录、读写、临时文件、原子替换、路径解析与越界拒绝 |
| Process | 可执行文件、参数、工作目录、环境白名单、超时、取消、子进程树回收 |
| Terminal | 创建、写入、尺寸、重放、关闭与会话生命周期 |
| Credential | 读取、写入、删除与可用性检查；不向前端返回明文 |
| Notification | 系统通知和用户可见错误 |
| Browser | 用户浏览、Agent 授权租约、只读边界、关闭撤权 |
| SystemPermission | 麦克风、辅助功能、屏幕等状态和打开设置入口 |
| Clock | 可注入时间，用于时段、租约和过期测试 |
| Path | 跨平台绝对路径、大小写、UNC、符号链接和项目重叠判断 |

文件、进程和凭据的输入必须经过 Host 校验。Core 传入路径不等于授权；权限仍由用户、任务、角色和租约共同决定。

## 3. 建议的接口分层

```text
Portable Core
  |
PlatformContract
  |-- CapabilityDiscovery
  |-- FileSystemPort
  |-- ProcessPort
  |-- CredentialPort
  |-- NotificationPort
  |-- BrowserPort
  |-- ClockPort
  |
Host Implementations
  |-- macOS Swift Host
  |-- Windows Node Host
  |-- Linux or Server Host
```

接口返回结构化错误，不抛裸字符串。每个能力声明包含能力 ID、版本、执行位置、是否可取消、资源边界和证据来源。

## 4. 迁移顺序

先做行为测试，再抽接口。建议顺序如下：

1. 选择 `ProcessRunner`、路径判断和 `Clock` 这类输入输出清晰的依赖。
2. 为现有 macOS 和 Windows 行为补同一组场景夹具。
3. 在 Swift 内部引入协议或闭包边界，保持原实现为默认适配器。
4. 把纯业务判断移到不 import Darwin、AppKit、SwiftUI 的文件。
5. 用静态边界检查阻止新的 UI/OS 依赖进入 Portable Core。
6. 只有测试稳定后才考虑语言迁移。

## 5. 当前不可迁移项

以下能力仍应由具体 Host 保留：

1. Keychain、DPAPI 或其他系统凭据存储。
2. PTY、原生窗口、系统托盘、刘海和 Widget。
3. 辅助功能、麦克风、屏幕录制系统权限。
4. Electron `WebContentsView` 和 macOS `WKWebView` 的页面生命周期。
5. 子进程树终止、应用退出和操作系统信号。
6. App 内登录、浏览器 Cookie 和平台设备身份。

这些能力可以暴露窄接口给 Core，但不能把实现搬进 Portable Core。

## 6. 验收方式

Phase 2 的验收不是目录里出现 `core/` 或 `platforms/`。至少要证明：

1. 关键 Scheduler、Settlement、Workflow 和 Permission 测试不启动 Electron、SwiftUI 或真实 OS 进程。
2. macOS 与 Windows 对同一 Platform Contract 夹具给出一致结果，能力差异有明确原因。
3. 缺少能力时返回结构化不支持错误，不调用空实现或模拟成功。
4. 文件越界、环境变量泄露、未确认调用和取消竞态都有测试。
5. 现有桌面真实窗口、终端、浏览器、连接与数据回归通过。
