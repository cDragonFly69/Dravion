# 聊天模型、图片与排队续作报告

日期：2026-11-24
范围：通用桌面客户端的聊天输入、供应商模型、执行过程和桌面组件。

## 1. 一句话结论

桌面新版已安装并重启，模型选择、图片、活动面板和桌面组件暂停已通过隔离验收，安装前后的业务数据核对一致。真实供应商的模型可用性及用户此前排队受阻的具体原因仍需真实回执确认。

## 2. 做完了什么

**模型与来源。** 可以从供应商目录选择模型，也可以在允许自定义模型的来源中输入不在本地清单里的模型 ID。菜单显示所选模型和供应商；当前调用保留已冻结的配置，并在执行器有报告时展示其实际报告值。如果请求模型与客户端返回的模型不一致，提示会列出两者并停止发送。相关实现位于 `apps/desktop-client/renderer/SourceModelMenu.tsx` 与 `apps/desktop-client/host/workspace-projection.ts`。

**图片和活动。** 用户截图中的输入框明确提示旧执行器未接入图片输入，因此附图消息不能发送。现在图片附件收进输入框，支持的 Codex 调用通过原生图片参数接收图片；预览的原生右键菜单可以复制图片。活动及事件面板读取同一会话的实际工具回执。失败命令的详情保留执行器返回的退出码和输出，避免只看到失败标记。

**排队。** 保留已有排队开关和个人偏好。隔离测试中，总助手和普通员工正在回复时都能用回车或发送按钮提交后续消息，消息在前一条结束后按顺序各执行一次；关闭排队时仍保留输入草稿。

**桌面组件与许可展示。** Dravion 的刘海面板和系统小组件已暂停，设置页明确显示暂停状态；旧组件偏好、任务和额度读取保留。按用户确认，只移除界面里的上游许可入口，第三方许可文件和应用打包声明继续保留。

**安装与数据。** 已将上述改动安装到本机应用，主程序和原生宿主正常启动。安装前后 370 条消息、配置、知识和附件摘要保持一致，165 条分工记录的数量一致。旧应用保留在废纸篓的独立备份目录，没有清空废纸篓。

## 3. 没做完什么

这轮没有使用真实账号发起收费模型调用。手动输入模型 ID 只表示用户请求该模型，不证明供应商、账号或所选传输实际支持；真实可用性以该供应商的调用回执为准。

用户截图中至少有本机回环端口权限被拒绝的命令；不同步骤可能有不同原因，不能把红叉统一解释为 Codex 客户端故障。原生 Codex 也受启动环境和权限限制，本轮未改变系统沙箱或绕过访问限制。排队问题在隔离的总助手与普通员工场景中没有复现，因此不能断言用户原场景的具体原因已经查明；若再次发生，需要展开失败步骤并查看具体输出和排队开关状态。

## 4. 证据

项目级 `npm run verify` 通过 1,877 项、跳过 10 项；设置界面测试 118 项、失败命令与回执专项 153 项通过。真实 Swift 宿主的桌面服务测试与 Workspace 原生集成测试通过；模型不一致提示也有单独的原生协议测试。单次 Swift 测试进程的硬超时为 60 秒。测试不连接真实模型，记录见[整库结果](assets/2026-11-24-chat-model-queue-widgets/verify-complete/verify.json)、[整库输出](assets/2026-11-24-chat-model-queue-widgets/verify-complete/verify.log)、[桌面服务测试](assets/2026-11-24-chat-model-queue-widgets/native-final/swift-tests.json)和[模型不一致测试](assets/2026-11-24-chat-model-queue-widgets/model-mismatch/swift-test.json)。

原生 Electron 窗口检查了浅深色附件、系统剪贴板像素、模型和供应商、活动面板以及组件暂停提示；剪贴板内容在测试后恢复。窗口和临时工作区的关闭记录见[窗口结果](assets/2026-11-24-chat-model-queue-widgets/chat-visual-final/result.json)。模型目录及手动模型输入在独立的原生窗口和合成供应商中验证，见[模型选择结果](assets/2026-11-24-chat-model-queue-widgets/model-picker/result.json)。

总助手和员工排队的窗口测试使用可控的隔离执行器，不调用真实模型。队列、调用顺序及清理记录见[排队结果](assets/2026-11-24-chat-model-queue-widgets/queue-final/queue-checks.json)和[清理记录](assets/2026-11-24-chat-model-queue-widgets/queue-final/cleanup.json)。

最终包的构建号为 `20261124165335`，4,234 个源码输入与当前工作区完全一致，严格签名检查通过。包内[聊天与图片](assets/2026-11-24-chat-model-queue-widgets/packaged-chat/result.json)、[模型选择](assets/2026-11-24-chat-model-queue-widgets/packaged-model-picker/result.json)、[工作区](assets/desktop-release-20261124-164834/workspace/result.json)、[输入区](assets/desktop-release-20261124-164834/composer/result.json)及[长任务](assets/desktop-release-20261124-164834/long-task/result.json)验证通过；这些窗口使用隔离数据和合成执行器，不证明真实供应商已经成功处理请求。

[安装回执](assets/2026-11-24-chat-model-queue-widgets/installation.json)确认安装版的界面归档和原生宿主摘要与已验收包相同，安装前无运行中或未确认任务，重启后没有调试参数。[独立复核](assets/2026-11-24-chat-model-queue-widgets/installation-verification.json)确认旧版备份仍在、暂存应用已清理，构建副本也已由安装脚本移除。构建信息另见[构建记录](assets/2026-11-24-chat-model-queue-widgets/build.json)。

下图来自最终打包应用的隔离窗口，展示附件、模型来源和桌面组件暂停状态。

![深色窄窗口中的图片附件与模型来源](assets/2026-11-24-chat-model-queue-widgets/packaged-chat/composer-attachments-dark-narrow.png)

![桌面组件暂停提示](assets/2026-11-24-chat-model-queue-widgets/packaged-chat/desktop-components-paused-light.png)

## 5. 怎么自己复核

在 macOS、项目依赖和本机 Chrome 已安装的环境中，可在仓库根目录运行以下命令。窗口测试使用临时目录和合成执行器，结束时关闭本次浏览器并删除临时目录。

```sh
npm run verify
npm run build -w @dravion/desktop-client
DRAVION_SMOKE_OUTPUT=/private/tmp/dravion-queue-review npx tsx apps/desktop-client/scripts/smoke-queue-input.ts
/usr/libexec/PlistBuddy -c 'Print :CFBundleVersion' /Applications/Dravion.app/Contents/Info.plist
python3 scripts/desktop-state-audit.py --root '/Users/dragonfly/Library/Application Support/RelayNative'
```

构建号应为 `20261124165335`。数据核对命令只读；如果此时存在运行中或未确认任务，它会明确拒绝检查，不应为通过检查而停止用户任务。上次完整测试和本次安装使用同一份未变化的源码，本次续接没有重复调用模型或扩大测试范围。

## 6. 参考

需求见 `docs/requirements.md` 的“聊天模型、图片和排队续作”；详细完成记录见 `docs/milestones/U-universal-desktop.md`。上游界面改动和许可保留记录见 `third_party/openmausbot-ui/DRAVION-PATCHES.md`。

本次续接保留已有工作区改动，未创建分支，未提交或推送。
