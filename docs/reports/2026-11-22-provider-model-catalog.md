# U 供应商模型目录修复报告

日期：2026-11-22
续接交付：2026-11-23
范围：R67／R82／R88／R96；macOS 通用桌面的输入框模型菜单。

## 1. 一句话结论

模型菜单已按供应商接口获取目录，并随队列响应修复安装。原排队工作已收到回复，当前安装版的统一模型菜单验收通过。

## 2. 做完了什么

展开 Claude、Codex 或 Pi 的供应商会自动读取该来源，顶部刷新作用于正在展开的来源。接口模型不再被裁回默认配置；接口未列出的配置模型有独立标记，刷新不自动更改员工选择或 CCS 全局供应商。

菜单、保存与实际调用共用原模型来源校验。Codex 的等级来自同一供应商下的原生元数据，未报告的等级保持默认；API 目录成功而原生能力读取失败时，会显示具体问题。

成功目录由宿主缓存，凭据或配置变化使旧结果失效。分页、重复游标、无效 ID、超限及凭据回显都有明确失败路径；多个供应商同时刷新不会互相覆盖。

## 3. 没做完什么

部分真实供应商尚不能读取完整接口目录。Agent Router 返回 HTTP 401，AI INPUT 返回 HTTP 403，xsj-1000 出现 TLS 连接失败（-1200）；本轮没有改用其他凭据或降低 TLS 校验。需要供应商侧确认模型目录接口的访问条件，或修复对应网络连接后，从菜单刷新。

此前安装保护曾因原排队工作停止替换，用户选择保留工作。之后查明员工排班误挡手动聊天，修复与继续执行见 [队列响应报告](2026-11-22-queue-response.md)。原消息成功结束后，正式应用已通过受控安装；此前候选包和安装等待记录仅作历史证据，不再是当前待办。

## 4. 证据

验证覆盖来源一致性、API 独有模型保存与实际 CLI 参数、配置别名保留、分页、缓存失效、错误来源、默认等级及原有控件。测试与截图使用隔离数据，真实接口检查只有元数据 GET，没有付费推理。

| 验证 | 结果 | 证据 |
| --- | --- | --- |
| 原生测试 | 28 项测试定义通过，2.659 秒 | [原始日志](assets/2026-11-22-provider-model-catalog/native-release-inputs.log) |
| 宿主模型与配置 | 314 项通过，4.188 秒 | [回执](assets/2026-11-22-provider-model-catalog/workspace-verified/verification.json) |
| 菜单、等级与原控件 | 103 项通过，1.574 秒 | [回执](assets/2026-11-22-provider-model-catalog/ui-release-inputs/result.json) |
| 整库 verify 链 | 1,623 项通过，1 项既有跳过 | [完整回执](assets/2026-11-22-provider-model-catalog/repository-final/verification.json) |
| 实际窗口 | 开发版与签名包各 17 项通过 | [包内验收](assets/2026-11-22-provider-model-catalog/packaged-window/result.json) |
| 当前安装版统一菜单 | 18 项通过，16.718 秒 | [续接验收](assets/2026-11-22-queue-response/delivery/model-picker/result.json) |

DeepSeeklglg 接口实测返回 2 个模型，含 1 个配置中没有的新模型；保留 1 个配置模型后，共 3 个有效选择，读取用时 0.162 秒。其他三家接口的失败原因也如实保存，均未改变 CCS 全局选择，见 [DeepSeek 结果](assets/2026-11-22-provider-model-catalog/real-deepseek-final/results.json)及 [Codex 供应商结果](assets/2026-11-22-provider-model-catalog/real-codex-final/results.json)。

此前候选包 0.1.0／20261122021754 的严格签名、4,110 个稳定输入及 395.196 秒构建记录保留在 [历史构建回执](assets/2026-11-22-provider-model-catalog/package/build.json)，该候选没有作为最终交付安装。

当前安装为 0.1.0／20261123111209，严格签名与受测包身份核对通过；安装前后 360 条消息、160 项分工、配置、知识库及附件摘要一致，见 [当前包身份](assets/2026-11-22-queue-response/delivery/installed-package.json)和 [共同安装记录](assets/2026-11-22-queue-response/delivery/installation-shared.json)。最新整库检查 1,663 项通过、10 项跳过，见 [续接回执](assets/2026-11-22-queue-response/delivery/repository-final.json)。

以下图像来自当前安装版、真实 Electron 窗口和隔离接口。它们证明没有预填模型的供应商可以读取并保存接口模型，不代表截图中的合成供应商拥有真实账户。

![浅色接口模型及保存结果](assets/2026-11-22-queue-response/delivery/model-picker/supplier-api-light.png)

![深色接口模型完整显示](assets/2026-11-22-queue-response/delivery/model-picker/supplier-api-dark.png)

本次所有验收窗口、接口与执行器均关闭，见 [最终清理核对](assets/2026-11-22-queue-response/delivery/cleanup-final.json)。首次窗口脚本错误与架构库存失败记录保留，修正后验收通过。历史安装保护记录见 [安装输出](assets/2026-11-22-provider-model-catalog/installation-run.log)与 [当时的只读等待](assets/2026-11-22-provider-model-catalog/installation-wait.jsonl)。

当时只读复核的排队状态和下一次工作时间见 [等待原因](assets/2026-11-22-provider-model-catalog/installation-wait-diagnosis.json)，原消息的最终状态见 [成功结束回执](assets/2026-11-22-queue-response/original-queued-work-completed.json)。[原修复代码差异](assets/2026-11-22-provider-model-catalog/task-changes.diff)以当时文件快照为基准，包含 21 个已有文件的改动和 2 个新源码文件；[差异摘要](assets/2026-11-22-provider-model-catalog/source-change-review.json)保留对应指纹。

## 6. 怎么自己复核

需要本仓库的 Node、Xcode 与已解析的依赖。测试使用隔离数据；真实接口检查只读指定供应商的模型目录。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 platforms/desktop/Scripts/test.py --locked --filter 'ModelSourcesTests|CCSwitchConfigurationTests|DeepSeekTranslationTests'
python3 scripts/verify-dsh-desktop.py --suite workspace-validation
node node_modules/vitest/vitest.mjs run --config apps/desktop-client/renderer/model-access.vitest.config.ts
```

## 7. 参考

本轮需求与决定记入 [requirements](../requirements.md#provider-model-catalog-20261122)、[ADR-073](../decisions.md)与 [U 阶段](../milestones/U-universal-desktop.md#provider-model-catalog-20261122)。源码复用记录见 [source-provenance](../source-provenance.md)。

代码留在既有 desktop/scheduler-visuals 分支，保留原有未提交工作；没有提交或推送。
