# 豆包后台直连与员工全链路报告

日期：2026-11-11
范围：R82 统一桌面客户端的豆包连接、后台自动化、员工会话与安装验收
结论：豆包已按 WorkBuddy 的后台方式接通，最终包已安装并打开。推荐追问混入员工回复的问题已按 DOM 结构修复，锁屏时也会返回明确状态。

## 1. 一句话结论

豆包现在能在后台读取、输入和发送当前绑定会话，发送后继续在后台读取最终正文。Dravion 员工消息不再混入豆包界面的推荐追问，准备、输入、发送和轮询步骤也不会进入前端消息。

## 2. 做完了什么

**豆包改为后台辅助功能自动化。** 生产路径不再调用窗口激活，正文通过 AX 写入，Return 定向投递给豆包进程，回复通过无激活的界面快照轮询。没有准备、输入、发送和轮询步骤进入 Dravion 消息。实现位于 `platforms/desktop/Helpers/DoubaoBridge/main.swift` 与 `platforms/desktop/Sources/RelayCore/DoubaoApp.swift`。

**多行正文和输入框占位识别已经修复。** Chromium 会把普通换行压成空格，后台路径改用 `U+2028` 保留多行；输入框占位文字改为读取原生 `AXPlaceholderValue`，新版“发消息或按住空格说话...”不再被误判成草稿。

**推荐追问已从正文中移除。** 豆包会把推荐问题作为 assistant turn 的直接子节点，稳定类名是 `suggest-list-item`。桥现在只排除这类结构节点，不按具体问题文案过滤；真实会话快照中的员工正文已经从四行恢复为“豆包后台链路正常”。

**锁屏状态不再被误报成豆包改版。** 锁屏后 Chromium 会把 AX 应用节点折叠成递归引用。桥先读取系统会话状态，锁屏时返回 `E_SCREEN_LOCKED`，同时阻止递归遍历；解锁后会继续按原后台路径工作。

**Dravion 已有可用的豆包员工。** 当前豆包连接已绑定 `Dravion 混合架构与开源方向评估 - 豆包`，员工“豆包 · 工程师”只接私聊、群聊和后台聊天，不接项目开发任务。

## 3. 没做完什么

**绑定会话必须保持打开。** 豆包没有公开的 WorkBuddy 式本机 Agent Gateway；可用的后台方式不能可靠切换侧栏会话。连接已绑定当前会话，如果用户把豆包切到别的对话，Dravion 会明确提示切回或重新绑定，不会抢前台，也不会误发到别的对话。

**豆包仍只做聊天。** 它读写不了项目文件，也没有可靠的工具权限边界，所以不接开发任务、不作为总调度，只在私聊、群聊和后台聊天中使用。

**最终员工消息还需要解锁后复跑。** 修复推荐追问时 Mac 已经锁屏，现安装版可以启动并返回锁屏状态，但系统不允许继续读取豆包正文。已有真实桥快照证明过滤结果正确，最终“Dravion 消息框”截图要等解锁后补跑一条新消息。

**Mac 包仍未公证。** 当前是 Apple Development 签名并通过严格校验，可以本机安装；跨机器正式分发仍需 Developer ID 和公证。

## 4. 证据

仓库总验证为 47 个测试文件、547 项测试通过。最终源码的原生测试为 909 项通过：WorkBuddy Bridge 23、RelaySession 113、RelayCore 767、浏览器 6。最终 release 包隔离回归 10 项通过，且没有渲染器异常。

豆包桥自检、锁屏结果和完整命令见 [validation.md](assets/2026-11-11-doubao-background/validation.md)。过滤后的真实正文见 [recommendation-filter-snapshot.json](assets/2026-11-11-doubao-background/recommendation-filter-snapshot.json)。[message-flow.json](assets/2026-11-11-doubao-background/message-flow.json) 保留为修复前的全链路证据，其中已标注推荐追问混入。前台和后台调用结果见 [foreground.json](assets/2026-11-11-doubao-background/foreground.json)。

最终安装包为 `0.1.0 / 20261111232937`，签名严格校验通过。

| 内容 | 最终值 |
| --- | --- |
| app.asar SHA-256 | `d132dcbdc740ee92b69e58e52af24aa60fd17d2057dd0163ed5c2e60dcfd37e7` |
| 原生宿主 SHA-256 | `edec139185563336e3d8091d1e53b514394f963e0cafddf77055a4e2761daefb` |
| 豆包桥 SHA-256 | `e49b0a4e99bf3fdab9e875963dc983b37c7a8ec121773b416e1545fe3499745d` |
| 安装位置 | `/Applications/Dravion.app` |
| 代码签名 | `codesign --verify --deep --strict` 通过 |
| 旧版备份 | `/Users/dragonfly/.Trash/Dravion-doubao-suggestions-install-20261111232937` |
| 构建目录清理 | `/Users/dragonfly/.Trash/Dravion-doubao-suggestions-build-artifacts-202611112335` |

修复前的旧截图仍保留在 `assets/2026-11-11-doubao-background/dravion-doubao-reply.png`，它显示的是混入推荐追问的历史状态，不作为当前修复后的截图。最终截图待解锁后补跑。

本轮约 6.8 GB 可重建构建目录已移入废纸篓，安装应用、报告证据和用户数据保留。清理清单见 [cleanup.json](assets/2026-11-11-doubao-background/cleanup.json)。

## 5. 怎么自己复核

解锁 Mac，保持豆包打开在已绑定的 `Dravion 混合架构与开源方向评估 - 豆包` 对话，然后打开 Dravion 左侧“豆包 · 工程师”会话发送一条要求固定正文的短消息。正常结果是用户消息和员工正文出现在同一会话，推荐问题不再进入正文，豆包不会切到前台，Dravion 也不会出现输入、发送和轮询步骤。

如果豆包先切到别的对话，Dravion 会提示需要切回，消息不会发出。切回绑定会话后可从原消息重试。

## 6. 参考

- 阶段文档与完整完成记录：`docs/milestones/U-universal-desktop.md` 第 22 节
- 呈现规范：`docs/reporting.md`
- 需求：R82、R61
- 豆包桥：`platforms/desktop/Helpers/DoubaoBridge/main.swift`
- 豆包适配器：`platforms/desktop/Sources/RelayCore/DoubaoApp.swift`

---

最新版由 `desktop/scheduler-visuals` 分支的工作区构建，没有提交、切分支、创建 worktree、推送或部署。应用已从 `/Applications/Dravion.app` 重新打开；Mac 当前锁屏，解锁后即可查看效果并补跑最终员工消息。
