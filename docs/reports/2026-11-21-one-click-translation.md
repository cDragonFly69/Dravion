# 一键中英翻译报告

日期：2026-11-21。范围：U 阶段，细化 R29／R78／R82／R96。

## 1. 一句话结论

翻译已改为点击即开启，不再要求选择翻译员工、账号或语言。中文输入自动译成英文发送，英文回复完成后自动显示中文；原文仍可查看。构建 `20261121191010` 已安装到 `/Applications/Dravion.app` 并重新打开，签名、包内验收和原有数据保留核对通过。

## 2. 做完了什么

**一个按钮完成开关。** 输入框下方的翻译气泡直接启用，再次点击关闭，刷新后保留开关。移除设置下拉、员工和语言表单、预览采用步骤，以及对应样式和草稿辅助代码。入口位于 `apps/desktop-client/renderer/translation.tsx`。

**沿用当前对话。** 发送前使用原收件人解析，私聊、私人 Bot 与群聊点名采用当前回答员工的模型账号；回复使用原作者的账号。翻译排入现有 Workspace 队列，关闭工具，保留模型时段、暂停、并发和 120 秒调用上限，没有另设全局翻译员工或执行队列。实现位于 `host/workspace-translation.ts` 与 `host/workspace-runtime.ts`。

**自动往返转换。** 方向固定为中文输入译成英文、英文回复译成中文。同一轮正常对话提示要求英文回复，限定只作用于当前轮次；代码、路径、链接与结构化输出保持原意。移除按页面加载时间判断新回复的条件，刷新可继续显示已完成回复的译文，命中缓存不新增模型调用。代码与附件等纯受保护内容跳过翻译。

**保留原文和旧草稿。** 用户消息继续展示原文，可展开实际发送的译文。翻译失败不发送消息，草稿保留；回复翻译失败继续展示英文原文，可重试。重复回车只发送一次，过期结果不覆盖新草稿。旧设置只迁移开关，旧版专用翻译员工生成的已保存译文仍可向原会话发送。

## 3. 验证边界

自动翻译沿用当前对话的模型连接。支持官方独立 Claude／Codex 登录账号、本地 DSH，以及 macOS 已有本机 Claude 和 Codex CLI／App Server 连接；后者无需新建账号，独立翻译通过同一客户端的临时 CLI 调用执行。共享 Codex Desktop 服务及其他执行器仍明确报不支持，原文保留，不暗中换账号。没有新增 Muyu 私有翻译服务接入。

本机调用使用独立临时工作目录，关闭 shell、MCP、浏览器、插件、技能、子 Agent、图片和提问工具，不续接正常工作会话；沿用当前供应商、模型和思考等级，不改写用户配置。Codex 自身全局 AGENTS.md 仍按客户端行为加载，这与项目上下文不同，不能声称完全隔绝全局指令。真实合成接口验证确认请求工具数组为空，项目和员工工作提示均未进入翻译。

本轮使用隔离数据和合成 CLI 响应，真实模型调用为零，证明发送、回显、缓存及失败路径，不能作为真实模型翻译质量或耗时的测量。Windows／Linux 未做实机验收。

## 4. 证据

最终专项共 191 项通过，其中宿主与会话回归 155 项、界面及草稿 36 项，桌面类型检查通过。每个验证进程组的硬上限为 60 秒。[专项回执](assets/2026-11-21-one-click-translation/final-regression/verification.json)保留命令、耗时和原始输出，覆盖关闭后再次开启时恢复缓存。前轮用例参数与类型断言错误的失败记录保留在同目录的 `targeted`、`delivery-final` 子目录，没有隐藏失败。

整库 `npm run verify` 检查链按四片执行，1,584 项通过、1 项既有跳过；边界、许可、架构、集成设置、清理与类型检查通过，见[整库回执](assets/2026-11-21-one-click-translation/repository-final/verification.json)。本机连接改动已计入本次复验。

原生执行器、模型、供应商、思考等级、用量及进程隔离共 47 个测试通过（参数组合另计），运行 15.537 秒，见[原生日志](assets/2026-11-21-one-click-translation/native/final-tests.log)。真实原生宿主调用已安装 Codex，连接隔离本机 Responses 合成服务：只发出一次合成请求，工具数组为空，模型保持一致，自定义 MCP 未启动，见[协议回执](assets/2026-11-21-one-click-translation/native-wire-final/protocol/native-cli.json)与[清理记录](assets/2026-11-21-one-click-translation/native-wire-final/protocol/cleanup.json)。

协议夹具首次缺少必要字段与终态用量，另一次复验误用了重编译前的旧宿主；对应失败保留在 `native-wire`、`native-wire-complete`、`native-wire-verified`。`native-wire-terminal` 实际暴露默认提问工具未关闭，修复后完成上述真实协议验证。失败文件只记录合成模型、工具名称和上下文存在性，不保存完整客户端提示。

最终包内前端提取后由真实浏览器加载，使用隔离 HTTP、Workspace 与合成 CLI，验证首次启用、关闭重开、连续两次回车、双向转换、原文切换、刷新缓存、失败保留草稿和浅深色窄窗口。四组检查通过，页面异常为零，见[包内界面回执](assets/2026-11-21-one-click-translation/final-packaged-ui/ui-smoke.json)。

同一签名包的真实 Electron 窗口通过八组组合检查，包括翻译按钮无需配置、权限旁位置、浏览器、真实 PTY、键盘、浅深色和窄窗；见[桌面回执](assets/2026-11-21-one-click-translation/final-packaged-desktop/result.json)。包内原生宿主再次通过真实 Codex 合成接口验证，宿主 SHA-256 与打包记录一致，见[包内原生回执](assets/2026-11-21-one-click-translation/final-packaged-native/protocol/native-cli.json)。

浅色截图显示原中文消息、自动显示的中文回复及查看原文入口。截图账号和内容都是合成示例。

![中文输入与自动中文回复](assets/2026-11-21-one-click-translation/final-packaged-ui/translation-chat-light.png)

深色窄窗口中的失败提示保留中文草稿，翻译按钮位于权限控件右侧。

![失败保留草稿](assets/2026-11-21-one-click-translation/final-packaged-ui/translation-narrow-dark.png)

首个候选包因最后的旧草稿兼容修订触发源码稳定性守卫，未安装且候选副本已移除，见[拒绝记录](assets/2026-11-21-one-click-translation/package/rejection.json)。最终构建 `20261121191010` 的 4,094 个输入前后一致，组合 SHA-256 为 `f931fe2757af169f517214f982599eae6fe6a0ba1daf077b584ba65ccdfc1e3a`，严格签名核对通过，见[打包记录](assets/2026-11-21-one-click-translation/package-native/build.json)。

安装后主程序与原生宿主正常运行，无调试参数。320 条消息、139 项分工及配置、知识库、附件摘要均保持一致，未确认任务为零，数据库快速检查通过，见[最终安装回执](assets/2026-11-21-one-click-translation/installation-final.json)。ASAR SHA-256 为 `2180fcd3a143670f3be62722507e2a8fa4d42638819410c44f689219bca8abe8`，原生宿主为 `5019ce12fc9db16db6d853a1bf92eb9368417ee6e135222fc67729a5f608196b`。旧正式版本移入废纸篓，未清空废纸篓；本次测试进程、PTY、回环监听和调试端口均已关闭，候选副本和临时提取前端清理见[交付清理](assets/2026-11-21-one-click-translation/delivery-cleanup.json)。

## 6. 怎么自己复核

打开任一已连接上述模型的聊天，点击输入框下方翻译气泡。输入中文并发送，消息显示中文原文，可展开实际发送的英文；回复结束后显示中文，点击“查看原文”可看英文。再次点击气泡关闭，无需经过配置页面。

开发者可在仓库根目录复用有硬超时的专项入口。证据目录必须是尚不存在的新目录。

```sh
python3 scripts/verify-dsh-desktop.py --suite translation --evidence-dir docs/reports/assets/<新的复核目录>
```

## 7. 参考

本轮复核本机 Muyu 2.0.1 的 ASAR 和 12 个已调查资源（含 unpacked 文件），均与先前翻译专项的指纹一致，见[参考复核](assets/2026-11-21-one-click-translation/reference-check.json)。沿用已记录的发送前转换、回复完成后转换和原文保留行为；未复制私有源码、素材或认证信息，未访问其账号和聊天数据。

需求见[一键翻译](../requirements.md#one-click-translation-20261121)，实现来源见[源码登记](../source-provenance.md)，阶段完成记录见[U 阶段](../milestones/U-universal-desktop.md#one-click-translation-20261121)。

当前分支为 `desktop/scheduler-visuals`，保留共享工作区既有改动，未提交或推送。右侧统一面板和网络页属于并行任务，本报告只对翻译及其兼容处理负责。
