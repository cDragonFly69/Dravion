# D／FE Codex 原生工具过程报告

日期：2026-11-09。范围：R71／R78，续接流式输出修复聊天最后追加的原生过程展示要求。

## 1. 一句话结论

Codex 的实际工具过程现在能实时展示，搜索、读文件、加载工具、命令输出、图片和上下文压缩都有对应内容。重复事件合并到原调用，结束后过程自动折叠，最终回答只保留一份；新版已安装。

## 2. 做完了什么

**能看清实际在做什么。** 命令使用原生操作信息区分读文件、搜索及普通执行，展开可查看输入、输出、退出码和耗时。网页与工具发现显示实际目标及返回内容；图片可打开右侧预览，压缩开始与完成更新同一条记录。失败和缺少结束回执保留明确状态。

**过程与结果各自完整。** 使用原生调用 ID 合并开始、增量和结束，同命令的不同调用仍分别保留。迟到的开始事件不会把已完成状态退回运行中；长内容显示截断提示。公开的过程说明按消息身份更新，最终回答排除出过程区，避免重复正文。

**沿用现有消息与调度。** Bot、私聊、群聊和任务过程复用同一呈现组件。普通私聊由选定员工直接处理，群聊继续按 @、回复对象和负责人等确定性规则路由；本机队列负责执行。只有显式任务流程进入模型拆解分配，没有新增 Router 或监督模型。

## 3. 没做完什么

旧版已经丢弃的工具详情无法恢复，本轮不会补造历史输入输出。展示依赖客户端实际公开的协议事件，不包含模型内部推理，也没有复制未公开的 Codex 桌面界面源码。本轮原生窗口使用隔离执行器，没有追加真实账号端到端调用；不把夹具结果当真实模型结果。

完整仓库验证卡在 Temporal 测试服务准备，两次达到 60 秒硬限，单独服务启动也在 35 秒超时；原因尚未确定。无需用户更改配置，完整结果需待该服务恢复后复跑。本轮未重跑原生全量测试。

## 4. 证据

### 解析、归并与回归

联合定向 97 项通过，35.066 秒退出 0，覆盖原生 CLI／App Server 事件、乱序与重放、相同命令不同 ID、进度增量、最终回答、图片、工具发现、计划与压缩、失败与旧记录兼容。结果见 [联合摘要](assets/2026-11-09-employee-working-glow/targeted-result.json) 和 [完整用例原文](assets/2026-11-09-employee-working-glow/targeted-results.txt)。

官方已安装 CLI 生成的协议类型及哈希见 [协议依据](assets/2026-11-09-codex-activity/protocol-evidence.json)。这说明字段来源；单元测试证明解析与归并，不能代替真实服务可用性验证。

边界、许可与类型检查通过；不依赖 Temporal 测试服务的 25 文件、205 项测试通过。完整验证超时和排除列表见 [根验证结果](assets/2026-11-09-employee-working-glow/repository-result.json) 与 [独立测试结果](assets/2026-11-09-employee-working-glow/repository-without-temporal.json)。

### 最终包原生实点

最终发行包派生的浅深色隔离窗口已点击检查命令详情、搜索与工具返回、图片预览，以及完成后的自动折叠。命令详情实际显示原文、输出、退出码 0 和 12 毫秒；工具发现显示 view_image、exec_command、write_stdin。结束时正文只出现一份。

![浅色原生工具输入输出](assets/2026-11-09-codex-activity/final-light-details.png)

![深色完成后的过程折叠和单份回答](assets/2026-11-09-codex-activity/final-dark-completed.png)

[图片预览](assets/2026-11-09-codex-activity/final-light-image.png)、[工具详情 AX](assets/2026-11-09-codex-activity/final-light-details-ax.txt) 和 [完成状态 AX](assets/2026-11-09-codex-activity/final-light-completed-ax.txt) 为同轮证据。QA 与发行包 38 个文件内 Mach-O 节一致，bundle 标识与签名有意隔离；不是用旧调试包代替最终包。所有截图已按解码像素不变原则重存 PNG，见 [图像清单](assets/2026-11-09-codex-activity/image-manifest.json)。

### 安装

已安装 1.1.0／20261109231233，正式主程序与验收发行包 SHA-256 同为 `bff6a45fe73f5135a38e42277d2c03b96e7ce8e7950cd25d2fa946bdc9d25eec`，严格深度验签通过。任务与消息内容摘要、员工和路由等关键设置保持。完整连接对象摘要不同，安装前没有其余字段的逐字段基线，因此不宣称全部连接字段一致。

安装脚本的最终全字段断言失败如实保留；应用替换、启动及关键数据验证已经成功。详情见 [安装记录](assets/2026-11-09-employee-working-glow/installation.json) 和 [最终核对](assets/2026-11-09-employee-working-glow/delivery-verification.json)。临时 QA 全部退出，正式应用保持运行。

## 6. 怎么自己复核

在 Dravion 中给 Codex 员工发送包含读文件或搜索的普通消息，展开执行过程和工具组，检查输入输出；任务完成后过程应折叠，点击仍可查看历史。图片只有客户端提供实际路径时才能预览；未上报的字段不会生成虚构内容。

开发复核需要本机 Xcode、SwiftPM 和仓库 Node 依赖。以下命令构建测试产物并运行两项任务联合回归，测试进程组硬限为 60 秒。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-09-employee-working-glow/reproduce.py build
python3 docs/reports/assets/2026-11-09-employee-working-glow/reproduce.py targeted
codesign --verify --deep --strict /Applications/Dravion.app
```

完整构建与测试日志在本机临时目录，随系统清理。永久证据保留了关键原文、失败、图片、协议摘要和源码差异，不依赖临时 QA 应用继续存在。

## 7. 参考

需求见 [R71／R78](../requirements.md)，完成记录见 [D](../milestones/D-desktop-client.md) 和 [FE](../milestones/E-frontend-integration.md) 同日条目。最初的流式刷新成果见 [此前报告](2026-11-09-stream-refresh.md)，本次继续完成其最后追加的过程细节。

解析与归并位于 `platforms/desktop/Sources/RelayCore/Workforce/ToolActivity.swift`、`WorkforceProgress.swift`；原生事件在 `CodexConnector.swift` 和 `Providers.swift` 接入，统一界面在 `platforms/desktop/Sources/Relay/RelayAssistantActivity.swift`。见 [本轮差异](assets/2026-11-09-codex-activity/source-changes.patch)、[源码摘要](assets/2026-11-09-codex-activity/scoped-source-manifest.json) 和 [来源登记](../source-provenance.md)。共享文件包含同轮头像改动，差异仅供审阅。

工作保留在 desktop/scheduler-visuals，未提交、未推送；保留既有工作区改动。
