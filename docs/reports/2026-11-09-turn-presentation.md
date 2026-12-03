# 执行过程自动收纳与修改文件预览

日期：2026-11-09。范围：R71／R78，Bot、员工消息与项目任务的回复呈现。

## 1. 一句话结论

已实现截图要求：执行时展开公开进展，结束后自动折叠，正文突出结论，下方列出本轮修改文件；点击文件可以在右侧查看差异。当前正式安装版已经包含这些功能，并通过隔离数据的原生操作验收。

## 2. 做完了什么

**运行与完成有明确区别。** 运行中显示公开说明、工具活动、用时和最近活动时间，用户可以随时收起。任务结束后自动收起；点击用时行仍可查看过程。Codex 的 commentary 与最终回答分别处理，分析阶段只显示状态，不展示隐藏推理。

**修改文件有实际依据。** 只有成功编辑回执才进入文件卡，开始编辑、被拒绝和失败都不会计入。Codex 原生回执提供差异时展示增删数；Claude 需等对应工具成功返回，缺少差异时明确写明。数字表示各次成功编辑的累计行数，不是工作区净差异。

**历史记录不会被重试覆盖。** 每条回复保存本轮过程和文件快照，重启后仍可查看。交错执行的员工按调用身份归属，早期进度不会冒充结论，图片保留。预览使用已保存的回执，不拿当前文件覆盖旧结果。

界面复用原右侧预览区、动效和消息组件。核心实现位于 `platforms/desktop/Sources/RelayCore/Workforce/TurnChanges.swift`、`WorkforceProgress.swift`，以及 `platforms/desktop/Sources/Relay/RelayAssistantActivity.swift`、`RelayTurnChanges.swift`。

## 3. 验收边界

本次没有调用真实模型重新执行用户项目。协议由本机 Codex 官方二进制生成类型核对，连接器使用本地协议测试；原生界面使用明确标注的隔离夹具，实际写入两个临时文件，再走真实宿主、消息持久化和预览流程。

历史记录没有保存过的差异无法补造；执行器没有返回成功编辑证据时不显示文件卡。超出单条或总保存上限的差异会提示截断。已保存差异只读，没有增加撤销操作。

## 4. 证据

针对性回归 82 项通过，覆盖公开进度分流、失败／拒绝过滤、幂等、有界存储、重试重启、交错调用和图片保留。原生完整清单登记 699 项，分六组串行运行，697 项通过、2 项按既有条件跳过；每组测试进程树硬上限 60 秒。

完整回归对应 [源码快照](assets/2026-11-09-turn-presentation/source-sha256.json) 与 [测试清单](assets/2026-11-09-turn-presentation/test-list.txt)。验证期间其他会话继续修改共享仓库，这组结果不代表之后新增的媒体、榜单或终端改动都由本轮重新测试。交付前复核，本轮 11 个独立实现及测试文件与该快照一致。

根仓库首次检查因另一工作项的 `lancer-video` 尚未登记而退出；来源登记完成后重跑 `npm run verify` 通过，边界、许可、类型检查及 231 项测试全部通过，耗时 15.696 秒。没有跳过或关闭许可检查。

- [针对性测试结果](assets/2026-11-09-turn-presentation/targeted-results.json)
- [原生分组结果与首次仓库检查](assets/2026-11-09-turn-presentation/full-results.json)
- [仓库检查最终结果](assets/2026-11-09-turn-presentation/repository-results.json)
- [协议依据](assets/2026-11-09-turn-presentation/protocol-evidence.json)
- [重启记录一致性](assets/2026-11-09-turn-presentation/restart-evidence.json)

原生验收实点了运行中收起／展开、完成自动折叠、完成后重新展开、查看变更、选择另一个文件、关闭预览，以及重启后再次查看。下面均为实际窗口截图，不是离屏效果图；消息明确标注未调用模型。

浅色完成状态只突出结论和修改文件：

![浅色完成结果](assets/2026-11-09-turn-presentation/light-completed.png)

当前正式安装包的相同副本，深色运行中默认展开过程：

![正式包深色执行过程](assets/2026-11-09-turn-presentation/installed-dark-running.png)

同一轮结束后自动收起，显示两文件、累计新增四行与删除一行：

![正式包深色完成结果](assets/2026-11-09-turn-presentation/installed-dark-completed.png)

点击文件打开右侧差异：

![正式包右侧差异预览](assets/2026-11-09-turn-presentation/installed-dark-diff.png)

本轮先构建并签名了 1.1.0／20261109105851，完成浅深色和重启验收。安装前发现正式应用已由榜单任务更新为 20261109111857，因此没有降级覆盖；复制当前正式包到隔离目录，核对主程序哈希相同后，再次实测运行、结束和预览。

当前安装版签名严格校验通过，主程序 SHA-256 为 `b763edb63ec10cd1f1ff8e7e0a37f66b6a6f49ff40e539b36bc4a1e7d3b91dee`。本轮验收前后，员工、连接、路由、模型策略、项目和分组设置语义一致。详情见 [安装版验收](assets/2026-11-09-turn-presentation/installed-evidence.json)；两个测试副本已退出并清理，正式应用保留运行。

## 5. 用户怎么自己复核

打开当前 Dravion，发起一轮正常工作：执行时可以看到公开进度，结束后用时行自动折叠；有成功文件回执时，结论下方出现修改文件卡，点击进入右侧预览。已有旧消息缺少回执时不会凭空出现文件卡。

自动复核需要 macOS、Xcode 和本仓已解析的 SwiftPM 依赖。以下命令会先构建，再运行本轮针对性测试，不访问个人数据库，不调用模型：

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-09-turn-presentation/reproduce.py --targeted
```

原生完整清单固定在 `native-shards.json`，用于追溯本轮已跑过的范围；之后新增测试会被脚本明确报告为尚未映射，不会悄悄漏测。

## 6. 参考

本轮未切分支、提交或推送；保留共享工作区已有及其他会话的改动。详细完成记录见 [P 阶段](../milestones/P-personal-butler.md)，需求见 [R71／R78 细化](../requirements.md)，复用与协议来源见 [源码登记](../source-provenance.md)。

构建与长测试日志分别保留在 `/tmp/dravion-turn-bundle.log`、`/var/folders/0f/mjlt162d285c1mc1byhp2msh0000gn/T/dravion-turn-checks-hjyzfkiy/`，会随临时目录清理。报告中的结果摘要、截图、辅助功能状态及哈希已保存在仓库证据目录。
