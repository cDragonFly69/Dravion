# 执行器日志收纳与过程显示

日期：2026-11-13。范围：R27／R53／R61／R82／R89，E 与 U 阶段的聊天过程呈现。

## 1. 结论

日志收纳和过程显示已经实现，新版已安装并启动。正常进度独立成段，工具操作与重连记录显示为灰色紧凑行，点击可展开详情。最终失败仍明确显示；同一签名包的隔离窗口验收通过。

## 2. 做完了什么

**日志与回复分开。** 原因是 CLI 标准错误曾被当作模型正文，和正常进度拼在一起。现在从事件接收处区分诊断与回复，保留日志详情和截断标记；旧版可确定的 Codex 混合记录也能分开显示。

**按参考图收纳。** 模型警告显示“模型信息提示”，断流记录显示实际的“正在重新连接 1/5”等次数。工具与完成汇总使用同一套灰色单行样式；鼠标与键盘均可展开、收起，详情里的文本不会作为 HTML 执行。

**历史和群聊可用。** 完成后和重载历史后仍可查看过程与日志，切换会话不会串入另一会话的详情。真正失败继续保留错误和原有重试入口，不会因为收纳而被标成完成。

## 3. 尚未解决的上游问题

`Unknown model` 表示当前执行器缺少该模型的元数据，使用通用元数据；不等于替换模型。`stream disconnected` 表示流在完成事件到达前断开，执行器正在尝试重连，这些等待可能使回复变慢。

本轮修复的是事件分类与呈现。仅凭这些日志无法确定断流发生在模型服务、网关还是网络连接，不能据此宣布连接恢复；没有改动所选模型、思考等级或重试策略。旧记录中未曾保存的详情也无法补回。

## 4. 证据

测试使用合成连接事件、隔离数据库和实际执行的本地文件读取。下方截图来自最终签名包的 Electron 隔离窗口，证明显示与交互，不作为在线模型或网络恢复的证据。

| 检查 | 结果 | 覆盖范围 |
| --- | --- | --- |
| 原生定向测试 | 39 项通过 | stderr 分类、详情持久化、重连与真实完成语义 |
| 桌面端测试 | 403 项通过 | 数据投影、历史与现有宿主行为 |
| 界面组件测试 | 77 项通过 | 折叠、转义、公开进度及现有组件 |
| 项目总检查 | 通过，651 项应用测试 | 边界、来源许可、架构清单、类型与测试 |
| Electron 专项验收 | 通过 | 默认折叠、键盘展开、真实命令输出、历史、主题、窄窗、最终失败及群聊 |
| 原有文件预览回归 | 通过 | 图片、Markdown、PDF、右栏关闭恢复、同名更新、历史及减少动态效果 |

浅色过程文字按用户截图取色为 `#767779`，正文为 `#191c1f`；通知行字号 14 px、行高 20 px、最小高度 28 px。深色沿用当前主题，正常段落对比度实测约 17.18:1，过程行约 7.79:1。[取色记录](assets/2026-11-13-execution-log-presentation/reference-calibration.json)说明了实际匹配范围，不表示不同内容、尺寸的整张截图逐像素相同。

第一次总检查因源码清单过期停止；清单同步后复跑通过，检查规则没有放宽。逐图校准发现的深色文字取色问题已修正，最终验收增加了实际文字对比度断言。测试结论和命令见[验证记录](assets/2026-11-13-execution-log-presentation/validation.json)。

正式安装为 0.1.0／`20261113184403`，位置是 `/Applications/Dravion.app`。严格签名校验通过，安装内容与已验收候选的前端、原生宿主摘要一致；主程序及宿主已启动，没有调试参数。构建信息见[构建记录](assets/2026-11-13-execution-log-presentation/build.json)。

安装前后均为 286 条消息、120 个任务记录，消息与角色／连接／模型／时段配置摘要一致，数据库检查通过，活动或未确认调用为零。旧正式版已正常退出并移到废纸篓，本次候选副本已删除，废纸篓未清空。详见[安装记录](assets/2026-11-13-execution-log-presentation/installation.json)。

共享构建记录被另一项 debug 构建改写后，首次打包停止。本轮复用刚成功编译且源码相符的原生产物，在独立副本中完成打包；3,774 个输入保持一致，前端及宿主模块图没有引用原工作区的并行源码。初次停止及签名脚本目录修正见[构建说明](assets/2026-11-13-execution-log-presentation/build-notes.json)。

正式应用启动后的额外 CUA 窗口核对遇到 Mac 锁屏，未要求解锁或改动系统设置。这里的视觉证据来自同一签名包的隔离窗口；正式安装与启动状态由签名、进程和数据摘要核对，二者不混用。

### 实际窗口

下图展示默认收纳状态，日志不会挤入正常段落。

![运行中的公开进度与折叠日志](assets/2026-11-13-execution-log-presentation/execution-running-light.png)

点击“模型信息提示”可以查看诊断详情。

![展开后的模型诊断](assets/2026-11-13-execution-log-presentation/execution-expanded-light.png)

其余截图包括[深色界面](assets/2026-11-13-execution-log-presentation/execution-complete-dark.png)、[窄窗口详情](assets/2026-11-13-execution-log-presentation/execution-narrow-dark.png)、[真实命令输出](assets/2026-11-13-execution-log-presentation/execution-tool-details.png)、[最终失败](assets/2026-11-13-execution-log-presentation/execution-terminal-failure.png)和[群聊](assets/2026-11-13-execution-log-presentation/execution-group-light.png)。

## 5. 自己复核

在本机 macOS、Xcode 和项目依赖已就绪、没有其他任务共用构建目录时，从仓库根目录执行以下命令。专项脚本自动创建并回收隔离窗口和数据，不使用正式会话。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
npm run package:mac --workspace @dravion/desktop-client
DRAVION_SMOKE_BINARY="$PWD/apps/desktop-client/release/mac-arm64/Dravion.app/Contents/MacOS/Dravion" node apps/desktop-client/scripts/smoke-electron.mjs --execution-notices
```

并行开发时，本轮复用[源码副本脚本](assets/2026-11-13-browser-source-learning-fix/verified-source-copy.py)、[独立打包脚本](assets/2026-11-13-execution-log-presentation/package-isolated.py)和[安装脚本](assets/2026-11-13-browser-source-learning-fix/install-verified-macos.py)。参数、输入摘要、候选校验与安装结果保存在上述 JSON 记录中；完整编译与首次错误日志留在 `apps/desktop-client/.build/execution-notices/`，可随构建目录清理。

## 6. 参考

需求和完成记录见[需求追踪](../requirements.md)、[U 通用桌面阶段](../milestones/U-universal-desktop.md)与[E 员工阶段](../milestones/E-digital-workforce.md)。实现主要位于 `apps/desktop-client/shared/execution-notices.ts`、`apps/desktop-client/renderer/chat-progress.tsx` 与原生 `RelayEventCollector`；上游组件修改已登记在[源码来源](../source-provenance.md)。

日志含义核对了 [Codex 非交互模式](https://learn.chatgpt.com/docs/non-interactive-mode)、[网关兼容性](https://learn.chatgpt.com/docs/enterprise/gateway-compatibility)与[模型文档](https://developers.openai.com/api/docs/models/gpt-5.6-luna)。本轮保留既有分支和并行改动，没有提交、推送或新建工作树。
