# 模型设置单入口报告

日期：2026-11-25  
范围：R29／R67／R72／R82／R88／R96，通用桌面输入框的模型、供应商与思考等级。

## 1. 一句话结论

已完成并安装。模型、思考等级与供应商合并在输入框的一个入口，设置卡片、模型列表和供应商列表共用同一浮层，原有聊天数据保持一致。

## 2. 做完了什么

**一个入口。** 输入框将模型、等级与供应商作为一个按钮展示。点击先打开紧凑设置卡，当前等级、模型、供应商和思考滑条直接可用；不再要求分别打开模型、等级和供应商三个按钮。

**同一浮层切换。** 点卡片中的模型进入单列清单，点供应商查看各客户端和连接的来源。兼容的模型或供应商选择直接保存并回到卡片；返回、Esc 和重新打开均有明确位置，列表高度受窗口空间限制。

**原生等级。** 滑条只包含客户端默认和所选模型实际声明的档位，Codex 显示原生英文名称。拖动时实时预览，松手才保存；键盘可直接调节，也能恢复默认。若旧等级与新来源不兼容，保留候选并明确提示，选择支持的等级或默认后才提交。

**原选择与保存。** 模型目录、手动模型 ID、供应商身份、员工默认与原会话保存继续使用既有流程。目录刷新时禁止写入，不可用来源保留原因；已经开始的调用保持冻结配置，调整从下一次调用生效。CCS 全局选择、草稿、附件和只读上下文圆环保持原有语义。

## 4. 证据

验证使用 macOS 的隔离工作区和实际 Electron 窗口。供应商接口与原生目录由受控夹具提供，只接受元数据查询，不发送在线模型请求；原有正式聊天用于安装前后的只读摘要比对。

| 检查 | 结果与证据 |
| --- | --- |
| 模型选择与滑条回归 | 5 文件、122 项通过，2.419 秒；[回执](assets/2026-11-25-model-settings-single-entry/refined-model-tests.json) |
| 桌面类型检查 | 通过，2.495 秒；[回执](assets/2026-11-25-model-settings-single-entry/refined-typecheck.json) |
| UI 与宿主构建 | 通过，19.425 秒；[回执](assets/2026-11-25-model-settings-single-entry/refined-build.json) |
| 整仓检查 | 144 文件通过、3 文件跳过，1,878 项通过、10 项既有跳过，35.488 秒；[回执](assets/2026-11-25-model-settings-single-entry/repository-verify.json) |
| 单入口实际窗口 | 5 组功能及异常／清理／输入指纹检查通过；[回执](assets/2026-11-25-model-settings-single-entry/window-verified/result.json)、[清理](assets/2026-11-25-model-settings-single-entry/window-verified/fixture-cleanup.json) |
| 参考图与原生模型 | 十个原生 GPT、缓存补齐、900px 与 125% 缩放通过；[回执](assets/2026-11-25-model-settings-single-entry/codex-reference-verified/result.json)、[原始指标](assets/2026-11-25-model-settings-single-entry/codex-reference-verified/codex-layout-checks.json) |
| 签名安装包 | 构建 20261125093509，142.507 秒；4,241 个输入前后一致，严格深度签名通过；[回执](assets/2026-11-25-model-settings-single-entry/release/build.json) |
| 包内发布检查 | 工作区、单入口控件、长任务分别 13／8／7 项检查通过；[检查与清理](assets/2026-11-25-model-settings-single-entry/release/provenance.json) |
| 包内参考窗口 | 原生全模型、卡片、模型清单、上下文与缩放通过；[回执](assets/2026-11-25-model-settings-single-entry/packaged-reference/result.json)、[原始指标](assets/2026-11-25-model-settings-single-entry/packaged-reference/codex-layout-checks.json) |
| 正式安装核验 | 构建 20261125093509 已安装并打开，370 条消息、165 项分工及配置／知识／附件摘要保持；[安装回执](assets/2026-11-25-model-settings-single-entry/release/installation.json)、[安装后核验](assets/2026-11-25-model-settings-single-entry/installed-proof.json) |

专项覆盖了同浮层切换、供应商相同模型 ID 的等级隔离、跨连接身份、旧等级不兼容、手动模型 ID、刷新禁写、拖动取消、默认恢复和忙碌时的后续生效。测试集合有重叠，不累加成独立总数。

最终卡片由签名候选包的实际窗口截取。下方为第一层卡片，点模型打开[单列模型清单](assets/2026-11-25-model-settings-single-entry/packaged-reference/models-list-dark.png)，点供应商打开[客户端与供应商清单](assets/2026-11-25-model-settings-single-entry/release/composer/model-providers-dark-popover.png)；三个页面共用一个浮层。

![单入口模型设置卡片](assets/2026-11-25-model-settings-single-entry/packaged-reference/settings-card-light.png)

更多效果可查看[浅色完整窗口](assets/2026-11-25-model-settings-single-entry/packaged-reference/settings-light.png)、[深色卡片](assets/2026-11-25-model-settings-single-entry/packaged-reference/settings-card-dark.png)和[窄窗多行草稿](assets/2026-11-25-model-settings-single-entry/release/composer/model-settings-narrow-dark.png)。本轮运行与验收输入相对前一正式包只变化十个文件，其中五个产品界面文件、五个测试或窗口脚本，见[改动摘要](assets/2026-11-25-model-settings-single-entry/change-summary.json)。

正式包与已验候选包身份一致，主程序和原生宿主运行正常，无调试参数。旧版本保留在废纸篓的本轮专属目录，额外候选副本已移除；安装器未写业务数据。本轮测试进程、调试端口和临时数据的清理结果记录在安装后核验中。

用户提供的三张参考图以原始字节归档，[清单](assets/2026-11-25-model-settings-single-entry/reference/references.json)保留尺寸和 SHA-256。窗口初验的文字分段、动画尺寸及旧单次 Esc 脚本失败记录保留；尺寸按动画结束后测量，Esc 按新导航逐层返回，没有放宽业务断言。

## 6. 怎么自己复核

在仓库根目录、依赖已安装的 macOS 环境执行。窗口脚本会创建自己的临时目录，验证后关闭测试程序和本地目录接口并删除夹具数据；不修改真实 CCS 配置。

```sh
npx vitest run --config apps/desktop-client/renderer/model-access.vitest.config.ts
npm run verify
DRAVION_WORKSPACE_FIXTURE=1 \
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' \
DRAVION_SMOKE_OUTPUT='/private/tmp/dravion-model-settings-review' \
node apps/desktop-client/scripts/smoke-electron.mjs --composer-controls
```

## 7. 参考

本轮复用原菜单、滑条、目录校验和保存，没有引入新的 UI 库或模型执行路径。

- [需求](../requirements.md#model-settings-single-entry-20261125)、[U 阶段记录](../milestones/U-universal-desktop.md#model-settings-single-entry-20261125)、[来源登记](../source-provenance.md)。
- 入口为 `third_party/openmausbot-ui/src/components/ModelPicker.tsx`；卡片与导航位于 `apps/desktop-client/renderer/SourceModelMenu.tsx` 和 `ComposerModelControls.tsx`。
- 验收复用 `apps/desktop-client/scripts/smoke-composer-controls.mjs` 与 `smoke-codex-layout.mjs` 的原生目录及工作区夹具，未导入 Codex 私有界面源码。

保留共享工作区已有改动；未提交或推送。
