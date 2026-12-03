# 模型目录二级切换与供应商铭牌

模型菜单已区分官方目录和当前供应商 API 目录，供应商名称已移到模型、思考等级下方的小铭牌。已安装并启动新版客户端，原思考等级滑条保留。

## 做完了什么

模型列表增加“官方模型”和“当前 API 供应商”两个页签。官方页展示 Codex 原生目录；供应商页展示所选 API 返回的模型。本地配置放在单独的“API 未确认”区域，不混称接口已支持；目录读取失败继续提供原错误和刷新入口。

同一个模型可以同时属于两份目录。宿主保存独立的原生模型 ID，旧缓存首次打开会补齐来源信息；切换页签只筛选已有目录，不重新请求、不保存选择。选模型仍通过原连接、供应商、模型与等级组合保存，当前调用维持冻结配置。

输入框中模型与思考等级在上排，供应商以 10px 小字放在下排，无外框，悬停可看完整名称。模型设置卡的 24px 粗轨道和 28px 圆形滑块保留，选择等级的行为没有改变。

## 验证边界

本轮使用隔离模型接口和原生元数据夹具，验证目录归属、真实窗口、持久化和重载，没有发送付费模型请求。供应商是否允许实际推理仍以调用回执为准；其他客户端没有提供官方目录时明确显示未读取，不从配置猜造“全部官方模型”。用户截图中的具体供应商网络错误不属于本轮已修复结论。

## 证据

模型组件 5 个文件、131 项测试通过，覆盖来源交集、API 空列表、错误时保留目录、搜索隔离、键盘页签、刷新期间保存与原等级处理。原生 ModelSourcesTests 的 28 项测试通过，覆盖原生 ID 与 API ID 独立保存、旧缓存补齐和供应商作用域，测试进程限制 60 秒。见[组件结果](assets/2026-11-26-model-catalog-tabs/model-tests-final.txt)和[原生输出](assets/2026-11-26-model-catalog-tabs/native-tests.txt)。

桌面[类型检查](assets/2026-11-26-model-catalog-tabs/typecheck.json)、[生产构建](assets/2026-11-26-model-catalog-tabs/build.txt)通过。整仓 `npm run verify` 用时 39.338 秒：149 个文件通过、3 个跳过，1,997 项通过、10 项跳过。首次架构清单过期，按现有脚本重新生成后通过；[首次回执](assets/2026-11-26-model-catalog-tabs/verify.json)和[最终回执](assets/2026-11-26-model-catalog-tabs/verify-final.json)均保留。

实际 Electron 窗口验证了 10 个官方模型与 1 个供应商接口模型的分离、页签键盘切换无额外请求或保存、原供应商和等级保持，以及浅深色、900px 窄窗和 125% 缩放。模型选中后保存至隔离工作区，重载恢复；测试窗口正常退出，临时目录删除。见[窗口结果](assets/2026-11-26-model-catalog-tabs/window/result.json)与[布局和目录记录](assets/2026-11-26-model-catalog-tabs/window/codex-layout-checks.json)。

下面截图来自实际隔离客户端，名称与模型均为测试数据。官方列表可滚动查看全部，截图显示当前选中项附近。

签名包 `20261126105443` 已安装，4,346 个构建输入前后一致，严格签名验证通过。[构建回执](assets/2026-11-26-model-catalog-tabs/package/build.json)记录版本和哈希；[包内窗口验证](assets/2026-11-26-model-catalog-tabs/packaged/result.json)再次通过全部目录、保存和布局检查，无渲染异常，临时窗口与数据已清理。

保护安装器从 `20261126102433` 更新，392 条消息、176 条分工，以及配置、知识和附件摘要均保持一致。主进程及原生宿主正常运行，旧 App 位于废纸篓可恢复，见[安装回执](assets/2026-11-26-model-catalog-tabs/installation.json)。

[最终核对](assets/2026-11-26-model-catalog-tabs/final-review.json)确认源码未在构建后变化、报告链接有效，两轮测试进程和临时数据均已回收，多余候选安装包已清理。

![官方模型页签](assets/2026-11-26-model-catalog-tabs/window/models-list-light.png)

![深色供应商目录](assets/2026-11-26-model-catalog-tabs/window/supplier-list-dark.png)

![输入框供应商小铭牌](assets/2026-11-26-model-catalog-tabs/window/layout-light-narrow.png)

## 自己复核

在 macOS 仓库根目录且依赖、原生宿主已经准备好的环境中执行。脚本创建隔离窗口，结束后清理本次临时数据和进程。

```sh
npx vitest run --config apps/desktop-client/renderer/model-access.vitest.config.ts
npm run typecheck -w @dravion/desktop-client
DRAVION_SMOKE_OUTPUT=/tmp/dravion-model-catalog-review node apps/desktop-client/scripts/smoke-window-lifecycle.mjs --codex-layout
```

在客户端点击输入框的模型入口，再点击模型名称，分别选择两个目录页签；用左右方向键切换，再选一个模型，确认下方仍显示原供应商且思考等级未被自动替换。

## 参考

需求细化 R67／R88，记录在[需求说明](../requirements.md#21-2026-11-26-模型目录二级切换与供应商铭牌)。代码主要位于 `apps/desktop-client/renderer/SourceModelMenu.tsx`、`composer-model-controls.css`、原生 `ModelSources.swift` 和 `ProviderModelDiscovery.swift`。来源见[登记](../source-provenance.md)，完整完成记录见[统一桌面里程碑](../milestones/U-universal-desktop.md#model-catalog-tabs-20261126)。

本轮未提交或推送，保留 `desktop/scheduler-visuals` 分支上的已有改动。
