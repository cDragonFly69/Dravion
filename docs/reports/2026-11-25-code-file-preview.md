# 点击文件直接预览代码

日期：2026-11-25。范围：R29／R65／R82／R96。

## 1. 结论

点击聊天文件卡中的代码文件，现在直接展开代码内容。已安装到本机，阶段和规格记录保留在次级入口，原有会话与附件数据已核对保留。

## 2. 做完了什么

文件直接打开在原右栏标签内，显示行号、语法高亮、复制和刷新。工具栏中的“变更”可查看历史差异，“查看文件”可切回当前代码。顶部小字标注“当前文件”，不把磁盘现状说成某一轮的冻结版本。

快照超过总大小上限或没有差异正文时，代码仍通过真实编辑回执读取。该入口不受最近 20 个产物的展示上限影响；文件被删除、超限、重定向、属于其他消息或敏感路径时仍明确报错。

工作资料默认显示可搜索的紧凑文件列表，阶段资料、规格依据和执行计划留在“资料记录”中。图片继续沿用居中预览。

## 3. 证据

界面单测 30 项、宿主与投影测试 275 项通过。类型检查与构建通过；整仓验证 1,955 项通过、10 项跳过，148 个文件通过、3 个文件跳过。测试使用隔离数据，没有调用在线模型。

- [界面单测](assets/2026-11-25-code-file-preview/renderer-tests.json)
- [文件接口与投影](assets/2026-11-25-code-file-preview/host-tests-fixed.json)
- [类型检查](assets/2026-11-25-code-file-preview/typecheck-final.json)
- [构建](assets/2026-11-25-code-file-preview/build-final.json)
- [整仓验证](assets/2026-11-25-code-file-preview/repository-final.json)

首次宿主测试受沙箱本机监听限制，改为获准的隔离测试后通过；快照专项测试修正了夹具更新时机。整仓首轮发现架构清单过期，按原生成脚本更新后通过。窗口失败记录均保留：目录别名匹配、构建期间资源刷新、旧按钮定位已分别纠正。长任务的另一轮通过功能步骤后发现共享构建产物漂移，因此仍记为失败，改用固定签名包重验。

### 实际窗口

开发构建的完整文件工作区验收 23.714 秒通过，冻结差异专项 19.215 秒通过。实测 70 MiB 工作区触发真实快照失败，工具没有返回 diff 的文件仍直接显示源码；刷新只更新当前代码，历史差异保持原版本。截图来自隔离的真实 Electron 窗口，不能代表在线模型能力。

- [文件工作区结果](assets/2026-11-25-code-file-preview/window-final/result.json)
- [实际不完整快照与无 diff 回执](assets/2026-11-25-code-file-preview/window-final/incomplete-checkpoint.json)
- [历史差异、复制、撤销及群聊回归](assets/2026-11-25-code-file-preview/turn-changes/result.json)

![安装版浅色代码预览](assets/2026-11-25-code-file-preview/installed/code-file-light.png)

![安装版深色无快照代码预览](assets/2026-11-25-code-file-preview/installed/code-without-snapshot-dark.png)

![安装版精简文件列表](assets/2026-11-25-code-file-preview/installed/file-list-light.png)

### 签名构建

最终候选版本为 `0.1.0 / 20261125231004`，打包耗时 139.964 秒。4,295 个构建输入前后一致，严格签名校验通过；[构建记录](assets/2026-11-25-code-file-preview/package/build.json)保留版本、命令和摘要。

此前一轮因并行任务修改模型菜单及验证脚本被拒绝交付，没有安装，见[拒绝记录](assets/2026-11-25-code-file-preview/package-drift/rejected-build.json)。最终包使用稳定后的共享源码，包括这些既有并行改动；本轮没有覆盖它们。

最终签名包内的[文件预览](assets/2026-11-25-code-file-preview/packaged/result.json) 29.791 秒、[长任务](assets/2026-11-25-code-file-preview/packaged-long-task/result.json) 21.446 秒、[阶段与规格记录](assets/2026-11-25-code-file-preview/packaged-work-evidence/result.json) 15.465 秒全部通过。被拒绝候选的试跑只保留作排查记录，不作为最终交付依据。

安装器已将本机版本从 `20261125223705` 更新为 `20261125231004`，应用及原生宿主正常打开，无调试参数。安装前后 390 条消息、175 条分工、配置、知识与附件摘要一致；数据库检查正常，无活动或未确认的任务，见[安装记录](assets/2026-11-25-code-file-preview/installation.json)。旧应用保留在废纸篓的本轮独立目录，额外候选副本已移除。

实际安装版的完整文件窗口再次通过，耗时 23.724 秒；[安装版结果](assets/2026-11-25-code-file-preview/installed/result.json)和上方截图来自这个版本。交付时独立核对安装身份、签名、源码摘要、证据链接与所有测试进程、端口和目录清理，见[最终复核](assets/2026-11-25-code-file-preview/delivery-review.json)。本轮被拒绝的候选副本已单独[清理](assets/2026-11-25-code-file-preview/superseded-build-cleanup.json)，失败记录保留。

## 4. 自己复核

在聊天中展开“已编辑 N 个文件”，点击一个代码文件。右栏应直接显示代码；点“变更”才进入历史记录。修改磁盘文件后点刷新，应显示新内容，历史差异仍保留当时的版本。

打开工作资料，应先显示文件列表；点击“资料记录”可以找到阶段副本、规格和执行计划。文件不存在时应显示明确错误。

## 5. 参考

实现位于 `apps/desktop-client/renderer/changed-file-preview.tsx`、`turn-changes.tsx`、`work-evidence.tsx` 以及 `apps/desktop-client/host/changed-file.ts`。复用来源见[登记](../source-provenance.md)，需求见[目标记录](../requirements.md#code-file-preview-20261125)。未提交或推送，保留共享工作区已有改动。
