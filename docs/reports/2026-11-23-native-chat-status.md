# 聊天原生状态展示报告

日期：2026-11-23。范围：R29／R67／R82／R96，统一桌面聊天展示。

## 1. 一句话结论

聊天中的启动占位提示已去掉，确认停止和失败改用原有状态、详情与重试交互。代码和隔离界面验证已完成，等待纳入统一安装包。

## 2. 做完了什么

**正文更自然。** 不再为已知的“Codex 已开始本次调用”生成一条聊天状态。服务繁忙改为“服务繁忙，请稍后重试。”，真实回复、工具过程和重连次数继续显示。实时和保存历史走同一个展示规则。

**停止与失败使用原有组件。** 确认取消显示一条“已停止”；确认失败和超时使用原生错误行、详情与重试入口。错误原文完整保存供展开查看，超过 600 字的已有输出不会因工具名称限制而丢失。

**保留原始记录。** 调整仅在展示转换层，保留消息身份、回合归属、完成时间和文件变更。正常模型回复即使引用相同句子也不删除；非占位的部分正文继续显示。

## 3. 没做完什么

本轮按统一交付约定没有独立打包安装，当前日常安装版是否包含本项以统一包回执为准。代码与交接状态已经留好，不需要用户重复确认。

部分旧取消记录只剩 interrupted 标记，无法证明是用户停止，仍保留原文。此处不能安全地靠一句文本改写终态，无需用户操作。

未使用真实模型验证在线繁忙或重连响应。隔离执行器用于验证消息转换与交互；真实服务行为不在本轮结论内。

## 4. 证据

### 测试与构建

测试分别覆盖消息展示的边界和现有聊天组件。后端检查均有 60 秒进程组硬超时，原始命令与耗时保存在回执中。

| 验证 | 结果与证据 |
| --- | --- |
| 投影、启动过滤、停止和失败 | [163 项通过](assets/2026-11-23-native-chat-status/projection-complete.json)，包括历史、正常文本、unknown 和完整错误输出 |
| 聊天与原生失败组件 | [524 项通过](assets/2026-11-23-native-chat-status/chat-verified.json)，33 个文件；包括长详情、转义和重试入口 |
| 桌面类型检查与构建 | [均通过](assets/2026-11-23-native-chat-status/build-verified/verification.json)，分别 2.384 秒、21.157 秒 |
| 根验证 | [四组共 1780 项通过、1 项既有跳过](assets/2026-11-23-native-chat-status/repository/verification.json)；该轮架构清单过期导致总体失败，刷新后[单项复验通过](assets/2026-11-23-native-chat-status/architecture-final.json) |
| 实际窗口 | [13 类检查通过](assets/2026-11-23-native-chat-status/smoke-final/result.json)，[无渲染或请求异常](assets/2026-11-23-native-chat-status/smoke-final/renderer-diagnostics.json) |

### 实际窗口截图

截图来自真实 Electron 窗口、隔离 Workspace 和合成执行器。它证明停止去重、历史重载、原始存储不改及原生失败展示；不证明真实供应商响应或正式安装包。长错误展开由组件测试覆盖，未在本轮窗口中展开检查。

![浅色：已停止与原生重试](assets/2026-11-23-native-chat-status/smoke-final/native-stopped-light.png)

![深色：工具过程、重连与原生失败行](assets/2026-11-23-native-chat-status/smoke-final/native-failure-dark.png)

测试进程正常退出，临时业务数据与浏览器会话均已清理，见[清理回执](assets/2026-11-23-native-chat-status/smoke-final/fixture-cleanup.json)。截图中的隔离验收说明属于测试执行器输出。

窗口结果对应[输入指纹](assets/2026-11-23-native-chat-status/smoke-final/runner-inputs.json)记录的当时构建。其他任务随后重建了共享 dist；本报告不将旧截图作为当前最新产物或统一安装包的验证。

### 保留的失败记录

初次回归暴露旧测试仍期望错误包装文字，随后更新期望；类型检查发现测试字面量推断和组件读取不存在的 terminal 属性，均修复后复验通过。原始记录见 [projection.log](assets/2026-11-23-native-chat-status/projection.log)、[typecheck.log](assets/2026-11-23-native-chat-status/typecheck.log)和[第一次完整类型检查](assets/2026-11-23-native-chat-status/build-final/desktop-typecheck.txt)。

第一次窗口检查使用已隐藏的旧文件预览关闭按钮，改为现有固定侧栏按钮后重跑通过，原[失败状态](assets/2026-11-23-native-chat-status/smoke/failure-state.json)保留。首次与最终窗口均执行了清理。

临时扩大到上游完整页面套件时有 [49 项失败、542 项通过](assets/2026-11-23-native-chat-status/chat-native-components.json)，涉及 Dravion 夹具缺失、EventSource 及德语包未预载。该临时扩展已撤回，最终集合为适用的失败组件与桌面现有基线；未删除上游测试，也未把这些失败计为通过。

## 6. 怎么自己复核

前置条件是已有仓库依赖；窗口复核另需已构建的桌面 UI／host 和本机 Swift 宿主。应在统一源码稳定后运行，避免并行构建改变共享产物。下面两个测试命令都复用仓库已有的硬超时记录器。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-23-message-navigation/run-check.py --cwd /Users/dragonfly/codeproject/Dravion/apps/desktop-client --label projection --output /tmp/dravion-native-chat-status-review -- node ../../node_modules/vitest/vitest.mjs run --config vitest.config.ts test/projection.test.ts test/execution-notices.test.ts
python3 docs/reports/assets/2026-11-23-message-navigation/run-check.py --cwd /Users/dragonfly/codeproject/Dravion --label chat --output /tmp/dravion-native-chat-status-review -- node node_modules/vitest/vitest.mjs run --config apps/desktop-client/renderer/chat-notices.vitest.config.ts
DRAVION_NATIVE_HOST=/Users/dragonfly/codeproject/Dravion/platforms/desktop/.build/out/Products/Release/DravionDesktopHost DRAVION_SMOKE_OUTPUT=/tmp/dravion-native-chat-status-review/smoke node apps/desktop-client/scripts/smoke-electron.mjs --workspace-authority
```

窗口脚本自动创建隔离数据并在结束时清理。核对 result.json、workspace-authority.json 和 fixture-cleanup.json；预期四次结果为完成、完成、取消、失败，且实际服务请求为零。

## 7. 参考

本项复用现有 OpenMausBot 组件，没有引入新的状态界面或执行权威。相关实现和交付入口如下。

- [需求](../requirements.md#native-chat-status-20261123)、[U 阶段完成记录](../milestones/U-universal-desktop.md#native-chat-status-20261123)、[源码来源](../source-provenance.md)。
- [状态转换](../../apps/desktop-client/shared/execution-notices.ts)、[消息投影](../../apps/desktop-client/host/projection.ts)、[原生聊天组件](../../third_party/openmausbot-ui/src/components/ChatView.tsx)。
- [统一打包交接](assets/2026-11-23-native-chat-status/handoff.json)、[最终复核](assets/2026-11-23-native-chat-status/final-review.json)。

改动保留在 desktop/scheduler-visuals，与现有并行修改共存；本轮未提交、推送或独立安装。
