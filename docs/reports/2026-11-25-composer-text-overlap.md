# 输入框文字重影修复

日期：2026-11-25。范围：U 统一桌面客户端，R29／R82／R96。

## 一句话结论

输入框文字重影已修复并在当前安装的客户端生效。中文输入、多行、提及高亮、浅深色及窗口缩放验收均通过，原聊天数据保持一致。

## 做完了什么

重影来自 Claude 聊天样式覆盖了原生输入层的透明文字，同时将内边距放到了编辑器外层。安装版实测两份“你好”相差横向 8px、纵向 4px。

现在内边距归原生输入层，由已有 MentionTextarea 同步给高亮层；文字颜色沿用同一变量，原生层保持透明，只显示光标、选区和高亮层文字。空输入框的高度和文字位置保留，产品修改仅为聊天样式中的两条规则。

复用现有 Electron 隔离验收入口，增加文字透明度、排版原点、尺寸、字体和滚动位置断言，并检查实际输入法组合事件、@ 菜单选择、浅深色、窄窗和强制对比模式。原生窗口额外验证 125% 与 150% 缩放。

## 验证边界

本轮没有在线模型调用。中文输入法使用 Chromium 的真实 composition 事件验证，不代表手动遍历所有第三方输入法。所有消息、提及和执行器响应均来自隔离工作区。

整仓首轮有一项模型选择测试失败：并行修改给手动模型增加了 `effortNote`，旧测试仍比较不含该字段的完整对象。对应任务同步测试后，整仓复验通过，原始失败保留。

## 证据

修复前的安装版明确触发透明度断言，排版测量也证实两层错位。修复后两层的位置、尺寸、字体与滚动值一致。

![修复前](assets/2026-11-25-composer-text-overlap/before/composer-text-dark-wide.png)

![当前安装版的深色输入框](assets/2026-11-25-composer-text-overlap/installed/composer-text-dark-wide.png)

![当前安装版的浅色输入框](assets/2026-11-25-composer-text-overlap/installed/composer-text-light-wide.png)

具体自动验证结果如下；浏览器数据来源都是隔离样例。

| 检查 | 结果与证据 |
| --- | --- |
| 安装版复现 | [原始测量](assets/2026-11-25-composer-text-overlap/before/composer-text-dark-wide.json)，输入文字非透明，原点差 8px／4px |
| 类型与构建 | [验证记录](assets/2026-11-25-composer-text-overlap/build/verification.json)，类型 2.133 秒、构建 17.994 秒通过 |
| 聊天渲染与交互 | [测试记录](assets/2026-11-25-composer-text-overlap/renderer-tests.json)，45 文件、695 项通过，7.655 秒 |
| 模型控件回归 | [测试记录](assets/2026-11-25-composer-text-overlap/model-regression.json)，5 文件、127 项通过，1.259 秒 |
| 输入、发送、历史与 Codex 回归 | [Electron 结果](assets/2026-11-25-composer-text-overlap/after-native/result.json)通过；[输入测量](assets/2026-11-25-composer-text-overlap/after-native/composer-text-checks.json) |
| 原生窗口缩放 | [窗口结果](assets/2026-11-25-composer-text-overlap/window-zoom-2/result.json)，13 项检查通过，含 125%／150% 缩放和进程清理 |
| 整仓首轮 | [原始记录](assets/2026-11-25-composer-text-overlap/repository/verification.json)，1,963 项通过、1 项跳过、1 项失败 |
| 整仓复验 | [最终记录](assets/2026-11-25-composer-text-overlap/repository-final/verification.json)，1,964 项通过、1 项跳过，44.879 秒 |
| 当前安装版复验 | [13 项窗口检查](assets/2026-11-25-composer-text-overlap/installed/result.json)通过，含输入、发送、历史重载、缩放和清理 |

首份签名候选包因构建期间的并行模型源码修改被指纹校验拒绝，未安装。[拒绝记录](assets/2026-11-25-composer-text-overlap/package/rejected.json)保留了五个变化的文件和前后摘要；不使用该包作为最终交付证据。

最终复用模型等级任务的稳定签名包 `0.1.0 / 20261125234557`。4,297 个输入在构建前后完全一致，本轮五个修复及验证文件与其源码摘要一致；[构建记录](assets/2026-11-25-composer-text-overlap/shared-build.json)与[输入核对](assets/2026-11-25-composer-text-overlap/shared-package-inputs.json)可查。严格签名和正式应用文件摘要均独立复核通过。

应用已安装到 `/Applications/Dravion.app`，本轮直接针对该路径重新执行完整输入窗口检查并查看截图。安装前后 390 条消息、175 项分工、配置、知识与附件摘要一致，数据库检查正常；旧应用已保留。见[安装记录](assets/2026-11-25-composer-text-overlap/shared-installation.json)和[最终交付核验](assets/2026-11-25-composer-text-overlap/delivery.json)。

验收脚本开发中的失败也保留：前两轮提及样例未按实际名称和空格边界输入；第三轮读取了旧的开发宿主，缺少 Claude 聊天样例。改为实际菜单选择与当前安装版宿主后通过。首轮原生缩窗小于产品 900px 的最小窗口约束，修正测试尺寸后通过，未放宽产品或验证断言。

最终包被并行安装任务移走时，对旧候选路径的附加验收未能启动。随后改为正式安装路径，13 项检查全部通过；候选路径失败记录保留在 `assets/2026-11-25-composer-text-overlap/packaged/`。本轮全部隔离进程与测试数据已清理。

## 怎么自己复核

在已安装依赖的 macOS 仓库中运行以下命令。它会启动新的隔离工作区，关闭后清理，不写入真实聊天。

```sh
cd /Users/dragonfly/codeproject/Dravion
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' \
DRAVION_SMOKE_OUTPUT='/tmp/dravion-composer-text-check' \
node apps/desktop-client/scripts/smoke-window-lifecycle.mjs --claude-chat
```

## 参考

需求对应 [R29／R82／R96 的本轮细化](../requirements.md#composer-text-overlap-20261125)，完整完成记录见 [U 里程碑](../milestones/U-universal-desktop.md#composer-text-overlap-20261125)。修复文件为 `apps/desktop-client/renderer/claude-chat.css`，复用既有 OpenMausBot MentionTextarea，没有引入第三方源码。

保留分支 `desktop/scheduler-visuals` 与其他任务改动；本轮没有提交或推送。
