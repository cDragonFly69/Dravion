# 官方模型目录与品牌图标修复

官方模型读取与供应商接口已分开，打开菜单即可使用内置模型目录；真实刷新成功后更新目录，失败保留现有选项并说明来源。模型列表和输入框已显示对应品牌图标，新版本已签名安装，原有会话与配置完整保留。

## 做完了什么

原来供应商 API 请求失败会阻断后续官方目录查询，Claude 普通连接也没有实现官方模型读取；这两处属于 Dravion 的适配问题。现在两条查询独立完成，一个失败不会丢弃另一个的结果。

默认目录内置本机官方客户端核对过的 11 个 Codex 模型与 4 个 Claude 模型，Swift 与 TypeScript 读取同一份数据。界面区分“内置官方目录”和“官方客户端目录”，不会把供应商独有模型标成官方模型。

Codex 使用官方 App Server 的 model/list，Claude 使用 list_models 控制请求。查询有时限和响应校验，不发送用户消息或推理请求，也不改写用户配置的模型数组。模型与等级的显示、保存和执行校验使用同一规则；明确的空等级不会被默认等级覆盖。

模型名称前复用已有品牌图形，按模型 ID 识别 OpenAI、Claude 等品牌，中转供应商保持原显示与选择逻辑。账号重新登录、身份或配置变化会清除旧目录；读取中切换账号不会复用旧账号请求的结果。

## 验证范围与限制

本机 Claude Code 的真实控制协议已在禁网、临时配置、无凭据与无用户消息的条件下核对。Codex 默认数据来自本机官方二进制的可见模型元数据，在线 model/list 链路使用隔离协议夹具验证。模型目录表示客户端认识这些模型，不保证每个账号或中转供应商允许调用。

截图中具体供应商的在线失败没有复现：两次只读诊断都在自动审批等待阶段超时，命令没有执行，因此不能据此认定供应商、网络或账号有问题。此次已经修复可确认的 Dravion 目录耦合，并用供应商 HTTP 503 验证错误隔离；没有发送付费推理请求。

## 证据

以下记录都在仓库内。单元测试覆盖解析、账号归属、异常与保存语义；窗口截图来自真实 Electron 窗口和隔离临时账号，不代表真实供应商调用成功。

| 验证 | 结果与记录 |
| --- | --- |
| 宿主与账号目录 | [121 项通过](assets/2026-11-26-official-model-catalog/host-tests-final.txt)，包含 Codex 两账号的独立子进程查询、Claude 读取中换号及身份失效 |
| 模型菜单 | [134 项通过](assets/2026-11-26-official-model-catalog/ui-tests-final.txt)，覆盖选择、等级、错误与异步刷新 |
| 原生目录与执行 | [61 项通过](assets/2026-11-26-official-model-catalog/native-tests-current.txt)，测试执行 7.708 秒，进程组硬超时 60 秒；包括新官方结果替换旧供应商缓存 |
| 仓库完整检查 | [验证回执](assets/2026-11-26-official-model-catalog/repository/verification.json)，边界、许可、架构、清理、类型及四组回归通过，共 2,088 项、1 项既有跳过；最后新增的 Codex 账号用例由上述宿主专项覆盖 |
| 窗口流程 | [结果](assets/2026-11-26-official-model-catalog/window-final/result.json)与[清理记录](assets/2026-11-26-official-model-catalog/window-final/fixture-cleanup.json)，验证离线默认值、独立刷新、供应商恢复、深色与窄窗，全部临时进程和数据已关闭清理 |
| 最终签名包 | [构建回执](assets/2026-11-26-official-model-catalog/package-final/build.json)，版本 `20261126152750`，4,391 个输入构建前后一致，严格签名通过 |
| 包内专项 | [候选包验收](assets/2026-11-26-official-model-catalog/candidate/bundle-verification.json) 18.810 秒、[安装版复测](assets/2026-11-26-official-model-catalog/installed/bundle-verification.json) 10.715 秒均通过，含旧供应商缓存不遮挡新官方目录 |
| 保护安装 | [安装回执](assets/2026-11-26-official-model-catalog/installation.json)，398 条消息、179 项分配以及配置、知识、附件摘要前后相同 |

最终[一致性与清理核对](assets/2026-11-26-official-model-catalog/final-audit.json)通过：当前源码与包一致，全部本轮测试进程、临时目录和调试端口关闭，过期候选副本已清理，旧应用备份保留。

浅色窗口中，即使两条目录请求都失败，内置选项仍可选择，输入框同步显示品牌图标。

![浅色默认模型与品牌图标](assets/2026-11-26-official-model-catalog/window-final/builtin-codex-light.png)

深色窄窗中，Codex 真实协议夹具结果取代默认目录，Claude 也使用自己的图标及模型名称。

![Codex 深色窄窗目录](assets/2026-11-26-official-model-catalog/window-final/official-codex-dark-narrow.png)

![Claude 深色目录与输入框图标](assets/2026-11-26-official-model-catalog/window-final/official-claude-dark.png)

## 用户怎么自己复核

在新版本打开聊天输入框右下角的模型设置，进入“选择模型／官方模型”。未完成刷新时已有默认条目；刷新成功后显示官方客户端目录。选择模型后回到输入框，再次打开或重启，模型、等级和供应商应保留。

开发环境在仓库根目录执行以下命令，使用已安装依赖与临时夹具，不需要真实 API 凭据。

```sh
npm test --workspace @dravion/desktop-client -- test/official-model-discovery.test.ts test/workspace-validation.test.ts test/workspace-claude-accounts.test.ts test/workspace-codex-accounts.test.ts
npx vitest run --config apps/desktop-client/renderer/model-access.vitest.config.ts
python3 platforms/desktop/Scripts/test.py --locked --filter 'OfficialModelsTests|ClaudeModelCatalogTests|ModelSourcesTests|ReasoningEffortTests'
```

## 参考

本轮细化 R67／R82／R88／R96，来源登记见[源码来源](../source-provenance.md)，阶段记录见[通用桌面完成记录](../milestones/U-universal-desktop.md#official-models-20261126)。[Codex 元数据摘要](assets/2026-11-26-official-model-catalog/dravion-official-models-reference.json)与[Claude 控制协议探针](assets/2026-11-26-official-model-catalog/dravion-claude-model-probe.json)包含版本、参数和清理结果，没有凭据。

共享默认数据在 `platforms/desktop/Sources/RelayCore/Resources/official-models.json`。原生实现为 `OfficialModels.swift`、`ClaudeModelCatalog.swift`；跨平台宿主实现为 `apps/desktop-client/host/official-model-discovery.ts`，界面复用 `SourceModelMenu.tsx` 与 `ModelBrandIcon.tsx`。未新增运行引擎或第三方依赖。
