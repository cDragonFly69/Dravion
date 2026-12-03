# 思考等级使用客户端原生名称

日期：2026-11-08。范围：R67，修订输入框、员工设置、任务配置与执行参数的等级一致性。

## 1. 一句话结论

已安装新版，输入框和员工设置使用客户端原生等级，选 `medium` 就保存和传递 `medium`。选项按连接和模型提供；不支持的旧值会明确提示，不自动替换成另一个等级。

## 2. 做完了什么

**名称与参数一致。** Bot、私聊、群聊、员工设置和任务配置复用同一套规则，不再把所有客户端统一翻译成六档。`客户端默认` 仍表示交给客户端决定，不假装等于某个固定等级。输入框调整继续同步员工默认，正在进行的调用不被打断。

**按模型提供选项。** Codex 从所选执行器的原生模型目录读取等级，包括目录实际提供的 `none`、`ultra` 等值。Claude 按官方模型支持表提供选项，例如 4.6 不列 `xhigh`；可被客户端重映射的别名和未知模型需要先选择明确模型。API、OpenCode、DeepSeek Harness、WorkBuddy 和豆包当前未实现可验证的等级控制，仅提供客户端默认。

**不静默改变等级。** 不支持的历史配置保留原值并标注原因，保存和调用时拒绝。Claude 同时传递一致的命令参数与本轮环境覆盖，防止旧会话设置抢占指定值。Codex 在开始消息前检查客户端返回的确认等级，不一致或未报告时停止，不能转到 CLI 重试掩盖问题。

**同步前检查两处。** 活跃任务与员工默认可能使用不同模型；输入框只提供两处共同支持的等级，执行时再次校验，避免只改成功一处。模型、职责、启用状态和已结束任务历史不随本次等级选择变化。

## 3. 验证边界

本轮没有发真实模型消息，也没有验证第三方网关内部是否再次改写请求。自动测试证明 Dravion 构造的 CLI 参数、环境变量与 App Server 请求保持原值；本机 Codex 的临时会话握手证明六个指定等级得到同值确认，没有发送模型轮次。

Claude 的 CLI 不在这里提供与 Codex 相同的调用前确认字段，所以本轮证明的是明确模型支持范围与发送参数一致，不把请求等级冒充服务端实际报告。自定义模型名、可重映射别名和未接入的连接方式不会凭空出现可选等级。

## 4. 证据

针对性 49 项测试通过，覆盖 Claude/Codex 新调用与续接的实际参数、默认省略、目录分页、非法等级拦截、客户端确认不一致、双向持久化、任务配置及员工模型不同的情况。桌面全量登记 561 项，其中 559 项通过，2 项因真实服务端或专用夹具条件跳过；进程组 37.929 秒结束，未超过 60 秒硬上限。

仓库 `npm run verify` 退出 0，边界、许可、类型检查和 231 项测试通过。见 [测试结果原文摘录](assets/2026-11-08-native-effort/test-results.txt)、[针对性执行记录](assets/2026-11-08-native-effort/targeted-result.json) 和 [全量执行记录](assets/2026-11-08-native-effort/native-full-result.json)。

本机 Claude Code 2.1.319、Codex 0.166.0-alpha.6 已核对。Codex 对 `low`、`medium`、`high`、`xhigh`、`max`、`ultra` 六档均返回同值，模型轮次为 0，见 [本机客户端核对](assets/2026-11-08-native-effort/native-client-check.json)。官方资料通过 OpenAI Docs 与 web-access 工作流核对，模型目录读取复用仓库既有 JSONL 连接器，没有引入第三方实现。

下面是 1020×700 点隔离应用的原生截图。浅色检查原生菜单与输入框到员工设置的同步，员工设置保存 `xhigh` 后输入框同步；深色检查重启保留和 Claude 4.6 的旧 `xhigh` 提示。第一次点击员工保存按钮时它尚未进入可见区域，没有保存成功；滚动到按钮后出现保存确认，并复核返回输入框的值。

![Claude 使用原生等级，medium 已选中](assets/2026-11-08-native-effort/light-claude-menu.png)

![Codex 根据当前模型目录提供原生等级](assets/2026-11-08-native-effort/light-codex-menu.png)

![Claude 4.6 的旧 xhigh 明确标注不支持](assets/2026-11-08-native-effort/dark-unsupported-legacy.png)

![未接入等级控制的连接明确沿用客户端设置](assets/2026-11-08-native-effort/dark-client-default.png)

同步结果见 [员工设置 medium](assets/2026-11-08-native-effort/employee-synced-medium.txt)、[返回输入框 xhigh](assets/2026-11-08-native-effort/composer-synced-xhigh.txt) 和 [隔离持久化核对](assets/2026-11-08-native-effort/ui-persistence.json)。截图与 AX 只含隔离夹具，未保存真实聊天、记忆或凭据。

正式应用已更新为 1.1.0／20261108153801，主程序 SHA-256 为 `46e3cf23545ab62fe2b99bdef5ecd7c9a8b125a8fb4561ea350e42dd30bebbfb`，严格签名校验通过。安装前确认应用空闲并正常退出；安装后原生展开菜单，仍保留用户原来的 `max`，见 [安装记录](assets/2026-11-08-native-effort/installation.json) 和 [正式菜单摘要](assets/2026-11-08-native-effort/installed-menu.txt)。

QA 包与正式包机器代码段一致，见 [机器代码比对](assets/2026-11-08-native-effort/qa-machine-code.json)、[构建记录](assets/2026-11-08-native-effort/build-result.json)、[源码摘要](assets/2026-11-08-native-effort/source-manifest.json)。构建到安装之间源码摘要未变化。

旧正式包 20261108151739 与本轮三份 QA／验证包已移入废纸篓，未清空废纸篓；清单见 [可恢复清理记录](assets/2026-11-08-native-effort/cleanup.json)。未启动调试浏览器。完整日志保留在 `platforms/desktop/.build/native-effort-20261108/`，随构建目录清理；关键结果已复制进本报告目录。

## 5. 自己复核

打开 Bot 或员工私聊，在输入框选择 `medium`，再进入对应员工的设置，思考等级应为 `medium`。反向修改员工设置需要点击“保存设置”，返回输入框后应立即显示同值。

Codex 菜单以实际模型目录为准，点击“刷新模型目录”可更新。Claude 先选择支持 effort 的完整模型 ID；例如 `claude-opus-4-6` 不能选择 `xhigh`。选择客户端默认表示不指定固定等级。

在已安装 Xcode 和仓库依赖的本机环境中，可重复运行以下验证。`Scripts/test.py` 在编译后对测试进程组施加 60 秒硬超时，避免与其他验证同时写它的默认日志。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
cd platforms/desktop
python3 Scripts/test.py
```

## 6. 参考

本次是 R67 的修订，替代上一轮统一中文六档的说明，其他会话与员工同步规则保持原约定。

- [R67 需求](../requirements.md)、[阶段完成记录](../milestones/E-frontend-integration.md)、[上一轮输入框等级报告](2026-11-08-composer-effort.md)。
- [共享等级规则](../../platforms/desktop/Sources/RelayCore/ReasoningEffort.swift)、[调用参数](../../platforms/desktop/Sources/RelayCore/Providers.swift)、[Codex 协商](../../platforms/desktop/Sources/RelayCore/CodexConnector.swift)、[统一菜单](../../platforms/desktop/Sources/Relay/RelayComposerEffort.swift)。
- [Claude Code 模型与 effort 官方说明](https://code.claude.com/docs/en/model-config#adjust-effort-level)。
- [OpenAI 官方配置参考](https://developers.openai.com/codex/config-reference/) 与 [App Server](https://developers.openai.com/codex/app-server/)。

工作保留在原分支 `desktop/scheduler-visuals`，未提交、未推送，既有和并行改动保留。
