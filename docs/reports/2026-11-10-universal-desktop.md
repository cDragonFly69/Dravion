# U 统一桌面客户端与品牌头像报告

开始日期：2026-11-10。完成记录日期：2026-11-11。范围：R82／ADR-061，U0-U5。

## 1. 一句话结论

Dravion 已用上共用的原聊天界面和品牌头像，Mac 目录包可运行并完成隔离交互；Windows 目录包已构建，尚未完成实机验收。

## 2. 做完了什么

用户现在可以在统一界面中进入 Dravion 功能，原客户端源码也完整保留。新壳已接入的能力如下，具体支持范围由所在平台的宿主决定。

**聊天与功能入口。** 聊天、侧栏、浅深色主题和头像编辑复用 OpenMausBot 原前端。助手、员工、项目任务、知识与宿主设置集中在“Dravion 功能”中，知识卡片可放在聊天旁阅读。连续多轮回复、流式正文、重新载入与旁聊共用原消息身份，相关适配位于 `apps/desktop-client`。

**沿用本机业务。** Mac 原生宿主直接使用 RelayCore 和原数据目录，先取得写锁再恢复状态；Windows 使用已有 Portable 核心，并补上助手、聊天、群聊、记忆与基础知识卡片。两端都明确保留未知执行结果，停止需要对应本轮调用，关闭需等进程实际退出。

**品牌头像与原创助手。** 员工可以使用 Claude Code、GPT／OpenAI、DeepSeek 和 WorkBuddy 的品牌头像，也能继续使用原头像编辑器。私人助手是基于 Dravion D 标志的原创矢量角色，带眨眼、视线和轻微呼吸；本机 Muse 仅作参考，没有复制素材或调用图片生成 API。资源位于 `assets/brand/providers`，助手另有 [SVG](../../assets/brand/dravion-assistant.svg) 和 [PNG](../../assets/brand/dravion-assistant.png)。

**独立浏览器。** 用户可在应用内打开、切换和关闭真实网页标签。网页使用独立 WebContentsView，与应用页面隔离；当前由用户直接操作，AI 浏览器控制尚未接入。源码位于 `apps/desktop-client/electron/browser.ts`。

## 3. 没做完什么

共用界面已经落地，但各平台执行能力仍有差别。以下项目都有明确边界，当前没有需要用户批准的实施分叉。

**Windows 的原生高级功能。** 模型时段、完整后台工作流、自动化模块、知识自动回忆与完整 Mac 调度规则没有移植到 Portable 核心，对应入口显示未支持。补齐需要继续开发适配，用户现在无需提供凭据或修改配置。

**新壳尚未接入的旧功能。** 原终端、Widget、刘海组件、屏幕控制、语音、账户额度刷新及其他未接入口仍缺少新壳适配。完整旧源码保留，可以按旧客户端的范围使用；这部分不计入新壳完成项，需要后续实现才可在新壳使用。

**Windows 实机与真实模型。** 本轮执行环境是 macOS，Portable 单元测试不能证明 Windows 安装、DPAPI、CLI 和进程取消。补验需要 Windows 10／11 x64 环境。原生及 Electron fixture 使用临时数据和本地执行器，明确没有调用真实模型；真实连接验收须另留证据，用户当前无需为隔离验证提供密钥。

**公开发行签名。** 本轮交付本机目录包。Mac 使用临时签名并通过严格检查，但未公证；Windows 可执行文件未签名，也没有新安装器。正式发行需要独立的签名与目标机器验收，本轮无需用户提供证书。

## 4. 证据

测试证明协议、身份和失败路径，真实 Electron 窗口证明界面与宿主适配能交互。两者都使用隔离数据，不能外推为真实模型成功或 Windows 实机通过。

### 测试

客户端 6 个测试文件共 206 项通过，耗时 613 毫秒；TypeScript 检查退出码为 0，命令均设置 60 秒硬超时。HTTP 的 45 项、原生进程包装的 12 项、Portable 的 16 项包含在该总数内，覆盖无授权拒绝、完整写入前校验、超大请求、附件边界、分页父链、未知调用与关闭确认。

Swift 原生宿主另有 12 项测试通过，耗时 0.230 秒；相关 RelayCore 回归共 18 项通过，耗时 7.619 秒。Mac 包内原生宿主的 HTTP／流式 smoke 也通过，未调用真实模型。原始结论、用例及命令集中在[阶段完成记录](../milestones/U-universal-desktop.md#9-完成记录)，关键输出均已归档到本报告的证据目录。

根仓库最终 `npm run verify` 全部通过：边界、许可、类型检查通过，35 个测试文件共 454 项通过，测试耗时 13.54 秒。首轮缺失的 Temporal CLI 已从官方固定版本补入测试缓存，没有修改或跳过测试。实际输出、超时方式与进程清理结果见[验证摘要](assets/2026-11-10-universal-desktop/validation.md)。

### 构建与最终复验

两端目录包版本均为 0.1.0，Electron 为 45.1.0，各包含 251 个实际使用的 npm 包许可。两端的前端与 JavaScript 宿主归档哈希相同，产物大小、SHA-256 和资源版本见 [bundles.json](assets/2026-11-10-universal-desktop/bundles.json)。

| 产物 | 当前结论 |
| --- | --- |
| `apps/desktop-client/release/mac-arm64/Dravion.app` | arm64；实际启动与交互通过，临时签名严格检查通过，未公证 |
| `apps/desktop-client/release/win-unpacked/Dravion.exe` | x64；构建和资源检查通过，未签名，未在 Windows 实机运行 |

[最终 Mac 包验收](assets/2026-11-10-universal-desktop/packaged-smoke.json)与[开发启动验收](assets/2026-11-10-universal-desktop/development-smoke.json)均完成两轮聊天、重新载入、头像切换与保存、浅深色、员工页和浏览器标签操作，没有 renderer 异常。两者均正常退出并清理本次临时数据和缓存。程序未安装到日常应用目录，没有覆盖旧应用。

### 截图

以下图片来自最终 Mac 目录包的真实 Electron 隔离窗口。静态图片只能展示外观，不能证明动画节奏或模型质量。

![最终 Mac 包的浅色品牌头像与原创 Dravion 助手](assets/2026-11-10-universal-desktop/16-packaged-home-light.png)

![最终 Mac 包的深色聊天](assets/2026-11-10-universal-desktop/18-packaged-chat-dark.png)

[图 12 的选择器](assets/2026-11-10-universal-desktop/12-brand-avatar-picker.png)与[图 14 的员工页](assets/2026-11-10-universal-desktop/14-employees-brand-avatars.png)展示品牌选择入口。[图 07](assets/2026-11-10-universal-desktop/07-avatar-editor.png)保留原头像编辑器；原头像换色与显式品牌选择的兼容另有 HTTP 测试。

浏览器证据需要区分两个视图。[图 04](assets/2026-11-10-universal-desktop/04-browser-controls.png)只包含 renderer 中的控件；[图 05](assets/2026-11-10-universal-desktop/05-browser-content.png)才是独立 WebContentsView 的实际网页，不能用图 04 证明网页已加载。

聊天旁读、旁聊、项目与任务事件分别见[图 03](assets/2026-11-10-universal-desktop/03-chat-document.png)、[图 08](assets/2026-11-10-universal-desktop/08-side-chat-dark.png)、[图 09](assets/2026-11-10-universal-desktop/09-projects-dark.png)和[图 10](assets/2026-11-10-universal-desktop/10-task-events.png)。全部 18 张窗口截图及逐图证明范围见[阶段截图索引](../milestones/U-universal-desktop.md#93-隔离窗口证据)。

[图 15 的头像总览](assets/2026-11-10-universal-desktop/15-avatar-sheet.png)是独立导出的静态素材，不是窗口截图，仅用于查看各品牌和原创助手的样式。

## 6. 用户怎么自己复核

本机已生成的 Mac 包可直接用隔离模式打开。该模式无需模型密钥，不修改日常业务数据；以下命令要求目录包仍在本次生成位置。

```sh
DRAVION_FIXTURE=1 /Users/dragonfly/codeproject/Dravion/apps/desktop-client/release/mac-arm64/Dravion.app/Contents/MacOS/Dravion
```

从源码运行需要 macOS 14 或以上、完整 Xcode、Node.js 22.12 或以上，以及已准备的 npm 与 SwiftPM 依赖。完整前提与 Windows PowerShell 命令见[客户端 README](../../apps/desktop-client/README.md)。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run build:native:debug -w @dravion/desktop-client
DRAVION_FIXTURE=1 npm run dev -w @dravion/desktop-client
```

打开后先确认“隔离预览”标记，再连续发送两条消息、等待正文、停止一轮并重新载入。进入“Dravion 功能”查看助手名字、员工、知识与项目，在头像编辑器中选择品牌或原头像，在浏览器页输入网页地址并查看实际页面。完成后正常退出应用和开发服务。

自动交互复核可运行 `node apps/desktop-client/scripts/smoke-electron.mjs --dev`，脚本带 60 秒硬截止并自动关闭本次进程。完整测试与打包命令见[阶段记录第 9 节](../milestones/U-universal-desktop.md#9-完成记录)。真实数据启动前须正常退出占用同一目录的旧客户端；Windows 实机与真实连接仍按未验收项记录。

## 7. 参考

本报告对应 R82／ADR-061。实现细节、逐条证据与未完成边界从以下入口追溯。

- [U 阶段与完成记录](../milestones/U-universal-desktop.md)
- [需求追踪](../requirements.md)与[架构决策](../decisions.md)
- [客户端源码与使用说明](../../apps/desktop-client/README.md)
- [原前端来源快照](../../third_party/openmausbot-ui/source-manifest.json)与[来源登记](../source-provenance.md)
- [任务完成后的呈现规范](../reporting.md)

本轮沿用已有 `desktop/scheduler-visuals` 工作区，保留旧源码与用户已有改动。两端共用界面，各自能力与验收范围按报告记录；没有提交、推送或替换用户日常客户端。
