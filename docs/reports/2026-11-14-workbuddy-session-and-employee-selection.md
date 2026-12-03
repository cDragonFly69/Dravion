# WorkBuddy 会话保存与员工选择修复

日期：2026-11-14。范围：R29、R48、R66、R82、R91；续接豆包排查任务中的 WorkBuddy 和员工详情要求。

## 1. 一句话结论

WorkBuddy 首次后台调用失败时丢失续接编号的问题已修复，结果未知的调用会保留待确认保护；点击侧栏员工也不再自动展开详情。资料学习仍受当前接入能力限制，保存会话不能增加网页或视频读取能力。

## 2. 做完了什么

**会话保存提前。** 后台适配器在提交前通过原 session 回调交给宿主保存会话编号，避免只有回复成功才保存。测试使用原协作数据库写入线程、释放写锁后重新打开，并验证新适配器沿用该编号；没有新建会话数据库，也没有保存网关密码。

**结果未知时保留保护。** 提交时断网、发送回执缺失、回复流中断以及回放无最终正文，都使用既有未确认调用类型，由原宿主管理锁和恢复。明确的提交拒绝与流中已结束的执行错误仍返回真实失败，成功仍接回最终正文。每种协议场景都检查只提交一次。

**学习失败说明保持准确。** WorkBuddy App 和 CLI 的能力判断继续复用豆包任务已修正的共同入口，明确提示当前接入不能读取 Dravion 浏览器资料。普通聊天不因此被阻止；本轮没有新增浏览器注入协议。

**员工选择只切换聊天。** 删除侧栏员工头像单独打开详情的按钮和事件，让头像、名称、整行及键盘统一使用原聊天选择。聊天顶部和菜单的详情入口、私人 Bot 原有入口与头像工作反馈保留。新增可重复执行的隔离窗口验收入口。

## 3. 没做完什么

本轮没有对真实 WorkBuddy 账号发送测试消息，也不能保证上游登录永不过期。验证覆盖本地会话保存及协议失败分类；当前资料学习仍需选择已支持 Dravion 页面工具的员工。

仓库总验证在测试阶段达到 60 秒硬上限；独立运行后端测试也在 60.006 秒超时，未获得全量通过结果。边界、许可、架构和类型检查已通过，不把专项通过当作全仓库通过；本次不扩展修改无关后端测试。

本轮没有替换日常安装的应用。修复已生成签名开发包并完成实际发行包隔离验收；包没有公证，不把本机验签当作面向其他电脑的分发认证。

## 4. 证据

测试和窗口均使用隔离数据。网关协议由注入的 URLProtocol 全部拦截，不接触真实账号；下方截图来自最终签名包的实际 Electron 窗口，证明点击行为和浅深色呈现，不证明在线模型或登录状态。

| 验证 | 结果与口径 |
| --- | --- |
| 旧实现回归 | 首次后台失败后 session 回调未触发；员工头像点击令详情状态变为打开 |
| Swift 专项 | 55 项通过，11.469 秒；包含网关 14 种提交／回复场景、会话重载、学习边界和原有恢复保护 |
| 侧栏及模型菜单 | 46 项通过，1.46 秒；普通和图标布局、头像／整行／键盘、私人 Bot 入口 |
| 桌面类型检查及 UI／Host 构建 | 通过 |
| 仓库总验证 | 静态阶段通过；整条命令 60.011 秒超时，测试未完成 |
| 独立后端测试 | 60.006 秒超时，测试进程组已终止 |
| Electron 隔离窗口 | 浅深色点击、键盘、明确开关详情通过；无渲染异常，进程与临时数据已清理 |
| 原有员工功能回归 | 所有员工明确打开详情、工作时间、暂停／恢复、连接卡片、输入框和用量入口通过 |
| 签名包与实际运行 | 0.1.0／20261114134523，`MAC_PACKAGE_VERIFIED`；同一包的浅深色窗口验收通过，进程和数据清理通过 |

最终包位于 `apps/desktop-client/.build/workbuddy-package-20261114/release/mac-arm64/Dravion.app`，版本与哈希保存在[构建清单](assets/2026-11-14-workbuddy-session-and-employee-selection/package.json)，实际运行结果见[发行包验收](assets/2026-11-14-workbuddy-session-and-employee-selection/ui-packaged-result.json)。包是可重新生成的构建产物，永久证据不依赖它持续存在。

打包曾被共享 metadata 和输出目录的并行变化中断，改用本次独立资源快照与输出目录后解决。首次快照复制把框架相对链接变成了绝对链接，验签明确失败；按原样保留符号链接重新打包后通过，原签名与一致性检查均未关闭。

点击员工后聊天使用完整内容区。下图为浅色隔离窗口。

![点击员工只进入聊天](assets/2026-11-14-workbuddy-session-and-employee-selection/employee-chat-light.png)

明确点击聊天顶部后才显示详情。下图为深色隔离窗口。

![主动打开员工详情](assets/2026-11-14-workbuddy-session-and-employee-selection/employee-details-dark.png)

可核对[验证汇总](assets/2026-11-14-workbuddy-session-and-employee-selection/validation.json)、[窗口执行结果](assets/2026-11-14-workbuddy-session-and-employee-selection/ui-unpackaged-result.json)、[员工功能回归](assets/2026-11-14-workbuddy-session-and-employee-selection/ui-regression-result.json)、[本轮源码补丁](assets/2026-11-14-workbuddy-session-and-employee-selection/source-change.patch)和[修改前后指纹](assets/2026-11-14-workbuddy-session-and-employee-selection/source-review.json)。完整临时日志位于 `/tmp/dravion-workbuddy-*` 与 `platforms/desktop/.build/workbuddy-*.log`，会随临时目录清理；永久证据保存于本报告同名 assets 目录。

## 6. 怎么自己复核

需要 macOS、Xcode、Node.js 和仓库已解析依赖。Swift 测试脚本将编译与测试分开，测试进程组硬超时 60 秒；两个 Swift 包共用构建目录，不同时构建。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py --locked --filter 'WorkBuddyAppTests|WorkBuddyGatewayTests|SessionRecoveryTests|SourceLearningTests'
cd /Users/dragonfly/codeproject/Dravion
npm run test:sidebar -w @dravion/desktop-client
npm run typecheck -w @dravion/desktop-client
npm run build -w @dravion/desktop-client
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
DRAVION_SMOKE_OUTPUT=/tmp/dravion-employee-selection node scripts/smoke-electron.mjs --employee-selection
```

最后一条命令只启动本次隔离实例，并在结束时清理；不向日常聊天发送消息。手动复核时，点击员工头像或名称应只进入聊天，再点聊天顶部才打开详情。

## 7. 参考

本轮沿用既有 WorkBuddy 网关、未确认调用协议、协作数据库和 OpenMausBot 侧栏，没有引入新的第三方模块。依据是 [R82／R91 与本次补充](../requirements.md)、[U 完成记录](../milestones/U-universal-desktop.md#workbuddy-session-selection-20261114)以及[豆包前序报告](2026-11-14-doubao-persistence-and-learning.md)。

代码位于 `platforms/desktop/Sources/RelayCore/WorkBuddyApp.swift`、`WorkBuddyGateway.swift` 与 `third_party/openmausbot-ui/src/components/Sidebar.tsx`。第三方修改已登记在原 `DRAVION-PATCHES.md` 和 `patch-manifest.json`，原许可保留。

保留原分支 `desktop/scheduler-visuals` 和已有工作区改动，没有提交、推送或创建新开发会话。
