# DeepSeek 思考等级修复

等级无法选择的根因已修复并安装：官方 DeepSeek 模型现在提供真实的三档选择，空能力目录也不再显示无效滑条。保存、重开及实际调用参数均已验证。

## 做完了什么

截图所选供应商使用 DeepSeek 官方 Anthropic 接口。此前能力目录只根据 Claude 型号或本地显式声明提取等级，模型接口的等级元数据又被丢弃，所以 deepseek-flash 被投影为空列表，界面随之禁用。

现在按实际接口和精确模型确认能力，提供 low、high、max。官方模型接口返回的 `effort.supported_levels` 会校验并保存，当前供应商配置对应的新目录优先；旧目录缺字段时使用已核对的官方能力表。明确的空数组保留，不填回固定档位。其他代理、未知型号和别名不会只凭名字获得 DeepSeek 能力。

滑条保留原来的 24 像素粗轨道和 28 像素圆滑块，默认仍表示沿用客户端设置。medium 和 xhigh 在官方接口会映射成 high，因此不列为独立档位。low 是较低思考强度，不是关闭思考。员工保存、会话重开、新建及续接调用共用原有设置和传参通道。

没有可验证等级时，改为简洁状态说明；未接入控制和未知能力分别说明原因，读取失败提供重试。旧的不兼容等级仍显示，只有用户明确选择或恢复默认后才修改。

## 没做完什么

本次请求范围已完成。没有调用在线模型做付费推理，因此不把隔离接口验证当作线上推理质量测试；实际供应商模型目录已只读核对。未修改 CC Switch 的全局供应商或真实聊天数据。

## 证据

以下检查证明能力识别、保存、参数和 UI 状态行为；本机模拟接口不证明供应商线上推理质量。

- [界面测试](assets/2026-11-25-deepseek-effort/renderer-final.json)：127 项通过，覆盖真实档位、未知状态、刷新、失败及显式修复。
- [原生测试](assets/2026-11-25-deepseek-effort/native-final.log)：40 项测试通过，覆盖官方接口范围、元数据空值、保存重开、非法档位拒绝和新建／续接传参。
- [实际 Claude CLI 请求](assets/2026-11-25-deepseek-effort/claude-wire.json)：本机 Claude Code 2.1.319 的三个请求分别携带 low／high／max；临时 HOME 与本机接口已清理，无在线推理。
- [宿主投影测试](assets/2026-11-25-deepseek-effort/host-tests.json)：164 项通过；[类型检查](assets/2026-11-25-deepseek-effort/typecheck.json)、[前端构建](assets/2026-11-25-deepseek-effort/build-final.json)通过。
- [整仓验证](assets/2026-11-25-deepseek-effort/repository-final.json)：1,955 项通过、10 项跳过，38.819 秒；原生及后端测试进程均有 60 秒硬上限。
- [官方依据](assets/2026-11-25-deepseek-effort/official-source.json)：公开接口、思考模式和模型元数据文档，保留访问日期与摘要。
- [实际窗口](assets/2026-11-25-deepseek-effort/window-verified/result.json)：23.168 秒通过，含保存重开、恢复默认、拒绝 medium、慢刷新、DSH／Pi、浅深色与窄窗。[DeepSeek 专项记录](assets/2026-11-25-deepseek-effort/window-verified/deepseek-effort.json)中的滑块 CSSOM 宽度读数不作为视觉尺寸证据；截图已逐一检查，轨道 24 像素、滑块源码 28 像素保持。
- [实际供应商目录](assets/2026-11-25-deepseek-effort/live-catalog/results.json)：截图中的供应商 0.178 秒返回两个 API 模型，仅读取元数据，全局供应商选择未变化，无在线推理。
- [签名包](assets/2026-11-25-deepseek-effort/package/build.json)：版本 0.1.0／20261125234557，139.065 秒构建，4,297 个输入前后一致；[包内窗口](assets/2026-11-25-deepseek-effort/packaged/result.json) 30.124 秒通过。
- [安装回执](assets/2026-11-25-deepseek-effort/installation.json)：状态 passed／verified，390 条消息、175 项分工与配置／知识／附件摘要全部保持，数据库正常；正式应用和宿主运行，无调试参数。
- [安装版复验](assets/2026-11-25-deepseek-effort/installed-verified/result.json)与[最终审计](assets/2026-11-25-deepseek-effort/delivery-review.json)记录实际安装身份、源码一致、证据链接和所有隔离窗口清理。

以下两张是隔离窗口中的真实渲染。该夹具禁止读取外部供应商，因此底部如实显示目录刷新失败，已确认的三档仍可选择；不把夹具失败说明隐藏后冒充线上读取成功。

![浅色等级卡](assets/2026-11-25-deepseek-effort/window-verified/deepseek-effort-light-popover.png)

![深色等级卡](assets/2026-11-25-deepseek-effort/window-verified/deepseek-effort-dark-popover.png)

首次整仓检查因手动模型新增说明字段而使旧测试预期失败，已修正预期后重验；首次窗口指定旧 debug 宿主，第二次 Pi 用例遇到自动目录读取与保存同时发生，第三次夹具试图通过设置接口写入探测字段被宿主正确拒绝。分别改为当前 Release 宿主、预读 Pi 目录、读取实际配置后全部通过。失败与清理记录保留，未计入通过。

安装版首轮复验在已有滑条鼠标拖动用例超时，未出现请求或渲染异常；保留失败证据后重跑同一流程，22.841 秒全部通过，没有修改已安装代码或用模拟点击代替拖动。

## 用户怎么自己复核

安装本轮版本后，打开当前 deepseek-flash 的模型设置，分别选择低、高、最大，再关闭重开。设置应保留；恢复默认后回到默认。切换到未知模型，应看到状态说明与刷新入口，没有不可操作的滑条。

开发复核需要仓库依赖、Xcode 和本机 Claude CLI 已安装。从仓库根执行：

```sh
npx vitest run --config apps/desktop-client/renderer/model-access.vitest.config.ts
python3 platforms/desktop/Scripts/test.py --locked --filter 'ModelSourcesTests|ReasoningEffortTests|CCSwitchConfigurationTests'
python3 docs/reports/assets/2026-11-25-deepseek-effort/verify-claude-effort.py
npm run verify
```

## 参考

本次对应 R67／R82／R88／R96，见[需求](../requirements.md#deepseek-effort-20261125)、[阶段记录](../milestones/U-universal-desktop.md#deepseek-effort-20261125)与[来源登记](../source-provenance.md)。主要代码是 RelayReasoningEffort、ModelSources、ProviderModelDiscovery、SourceModelMenu 和 ComposerEffortSlider，沿用原保存与调用校验。
