# Cindy 参考方案落地报告

开始日期：2026-11-08。完成验收：2026-11-09。范围：R72—R76、ADR-054、P 阶段 C1—C7。

## 1. 一句话结论

五项参考已落地到 Dravion 原生桌面端，并随共享新版安装。现在可以查看本轮配置证据、为员工保存可复用技能、按需读取能力说明，并在三个会话入口查看统一结果。自动验证和隔离原生交互验收完成；没有对真实模型的节省效果作结论。

## 2. 做完了什么

**配置证据分开显示。** 员工默认、本轮请求、客户端报告和下轮生效不再混用。运行中改变思考等级不会改写本轮请求，旧异步设置不能覆盖新选择；客户端没有报告时显示“未报告”，不猜实际值。调用证据按每次尝试保存，历史消息精确关联自己的调用。实现见 `platforms/desktop/Sources/RelayCore/Workforce/CallConfiguration.swift` 和 `platforms/desktop/Sources/Relay/RelayCallConfigurationView.swift`。

**说明按需读取。** 已接入的客户端先读取技能、已启用脚本和结果格式的简短目录，需要时再读取指定版本正文。每次调用使用独立的本机令牌，结束即关闭；停用、跨员工、过期版本和旧令牌均会被拒绝。发现说明不会执行脚本或增加权限。实现见 `platforms/desktop/Sources/RelayCore/CapabilityDiscovery.swift`。

**员工拥有自己的技能。** 员工详情新增“技能”标签，可以新增、查看、编辑和启停，保留来源与版本。技能与事实记忆分开；编辑停用项不会自动启用，修改后下一轮重新建立上下文。已在原生窗口完成中文新增、编辑、启停及发行包重启保存验证。实现见 `platforms/desktop/Sources/RelayCore/Workforce/EmployeeSkills.swift`。

**三个入口共用结果展示。** Bot、员工私聊和项目任务可展示表格、正负柱图与文件卡。只解释员工输出中的独立 `dravion-result` 块；用户消息、引用和文件正文保持原文。未知类型、超限和坏文件明确显示错误；文件卡只读预览，沿用既有图片和 Mermaid 组件。实现见 `platforms/desktop/Sources/RelayCore/RichResult.swift`。

**后台通知不自动变成对话。** 回归测试确认普通员工回复、工具状态和系统通知即使含有 @，也不会新增模型调用。既有 QR4 明确派发的子任务回执仍按批次向父任务投递一次，没有删掉用户主动建立的任务流程。

## 3. 未验证的范围

本轮没有发送真实模型请求，因此没有测量 token、延迟或回答质量的改善，也没有证明每个客户端都会主动使用发现工具。接口验收使用真实本机 HTTP 与确定性假客户端；不支持发现的客户端保留原说明路径，员工技能页明确提示。当前交付不需要用户提供凭据或额外操作。

共享安装的消息、委派和任务数量核对一致，但完整设置等价性未得到证明：安装前只保留原始 JSON 哈希，星期集合的序列化顺序可变，无法事后做语义比较。安装会话撤回了“全部设置摘要一致”的初步结论；该任务没有执行设置变更，局限写在共同包证据中。

## 4. 证据

### 自动验证

针对性 102 项测试通过。原生完整清单 659 项分为五个进程组，657 项执行通过、2 项按既有条件跳过；每组耗时约 7–38 秒，均在 60 秒硬上限内。仓库边界、许可、类型检查及 231 项测试通过。

可复核资料包括 [验证摘要](assets/2026-11-08-cindy-adaptation/validation-summary.txt)、[完整测试清单](assets/2026-11-08-cindy-adaptation/test-list.txt) 和 [分组及耗时](assets/2026-11-08-cindy-adaptation/native-shards.json)。分组覆盖互不重复，没有漏掉测试。

原默认并发全量出现 MainActor 争用和 HTTP 短超时，单进程全串行超过 60 秒被终止，均未计作通过。第一次第四组暴露 Codex 假客户端启动预算不足，测试预算由 0.4 秒调整为 1.5 秒，仍要求整体小于 3 秒；产品超时未改，重编译后该组通过。完整原始输出位于 `platforms/desktop/.build/cindy-adaptation-20261108/`，随构建目录清理，关键结论和哈希已归档。

### 构建与安装

共享发行包为 1.1.0，构建 `20261108235644`，已安装到 `/Applications/Dravion.app`。Relay 二进制 SHA-256 为 `bf7f606d022b95bd1cae63b96b797486e0a92dd5a0998ea3132e773e5b2a7969`，深层严格签名检查通过。安装状态及设置核对局限见 [共同包证据](assets/2026-11-08-bot-video-progress/installed-build.json)。

本轮另从已安装包复制隔离验证应用，核对同一哈希后启动深色界面，复用此前技能测试数据库完成重启检查。浅色交互最初使用签名 debug 包 `20261108233801`；报告没有将它称为最终安装包。两个隔离应用均已正常退出并清理副本，日常应用继续运行。

### 原生窗口与布局

[原生操作记录](assets/2026-11-08-cindy-adaptation/native-actions.json) 保存实际操作和结果。名称与摘要的 AXValue 直接写入起初未提交 SwiftUI 状态，改用原生粘贴和焦点提交后，新建与保存通过；临时剪贴板内容已还原，没有为自动化问题修改产品逻辑。

下面是最终发行包重启后的员工技能页，显示新增条目、已编辑条目的版本和保留的停用状态。这里全部是隔离数据。

![最终发行包深色技能页](assets/2026-11-08-cindy-adaptation/native-dark-release-skills.png)

下面是项目任务中的只读文件预览。文件内的结果协议示例仍是代码原文，没有作为第二层组件执行。

![项目任务只读文件预览](assets/2026-11-08-cindy-adaptation/native-dark-release-readonly.png)

配置、技能、结果和拒绝边界另有 14 张浅深色离屏图，组件宽度覆盖 400 和 740 点。离屏图证明布局及状态投影，不证明真实模型调用；对应逻辑由接口测试覆盖。

![400 点配置投影：本轮 high、下轮 xhigh、未报告保持未知](assets/2026-11-08-cindy-adaptation/light-configuration-400.png)

更多原生图可查看 [新增技能](assets/2026-11-08-cindy-adaptation/native-light-skills-created.png)、[Bot 文件与柱图](assets/2026-11-08-cindy-adaptation/native-light-bot-results.png)、[Mermaid 预览](assets/2026-11-08-cindy-adaptation/native-light-mermaid.png)、[发行包私聊](assets/2026-11-08-cindy-adaptation/native-dark-release-chat.png) 和 [发行包任务群聊](assets/2026-11-08-cindy-adaptation/native-dark-release-task.png)。

## 5. 怎么自己复核

使用已经安装的新版，进入“员工”，选择员工后打开“技能”。新增一条方法，编辑正文、停用后重新打开应用，检查内容和状态。支持发现的客户端在下一次调用可读取已启用技能；这里只读配置和打开界面不会调用模型。

开发复核需要 macOS、Xcode/Swift 工具链、已安装的项目依赖及 sidecars。先构建测试，再运行归档分组脚本；它逐组执行并对每个进程组施加 60 秒上限，当前测试清单变化时会明确退出，避免漏测。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
swift build --build-tests
python3 ../../docs/reports/assets/2026-11-08-cindy-adaptation/run-native-shards.py
cd /Users/dragonfly/codeproject/Dravion
npm run verify
codesign --verify --deep --strict /Applications/Dravion.app
```

## 6. 参考

开发范围、退出条件及逐项完成证据见 [开发文档](../milestones/P-cindy-adaptation.md)。本轮只参考 Cindy 的设计并复用仓库代码，没有导入 Cindy 源码或新增 npm 依赖。

- [需求 R72—R76](../requirements.md) 与 [ADR-054](../decisions.md)。
- [固定提交的 Cindy 调研](2026-11-08-cindy-reference.md) 与 [来源登记](../source-provenance.md)。
- [本轮相关源码哈希](assets/2026-11-08-cindy-adaptation/source-manifest.json)，共享文件包含并行会话的既有改动，哈希不代表全部由本轮编写。

工作保留在 `desktop/scheduler-visuals`；没有提交或推送，未覆盖并行改动。
