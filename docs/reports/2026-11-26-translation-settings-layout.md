# 翻译设置布局优化

日期：2026-11-26。范围：R29／R78／R82／R96，设置中的翻译页面。

## 1. 当前结论

翻译设置已改为清晰的纵向分区，模型选择和操作按钮不再紧贴。界面和翻译功能回归已通过，并随 2026-11-26 的 WorkBuddy 稳定性修复安装到正式应用。

## 2. 做完了什么

页面保留一处“翻译”标题，当前配置独立显示，与下方选择区域用细线分隔。API 和模型字段间距为 24px，选择框高 40px，标签与控件之间保留空间。

“读取模型列表”移到模型标签右侧，使用无描边的轻量按钮。“使用此 API”与添加、编辑操作在同一行区分主次；底部说明改为两行无底框文字。

新增和编辑 API 沿用原表单。常规宽度下名称与接口方式并列，地址和密钥占完整宽度；窄窗口自动改为单列。保留自定义模型、失败时草稿、已保存凭据的重试语义及当前配置的禁用状态。

## 3. 未完成项

本节记录的安装阻塞现已解除：并行任务修复后整仓 1,986 项通过、10 项跳过，稳定源码生成 `20261126024559` 签名包，包内统一设置与翻译流程再次通过，保护安装器确认用户数据摘要不变。见[稳定性报告](2026-11-26-workbuddy-doubao-stability.md)、[包内设置回归](assets/2026-11-26-workbuddy-doubao-stability/packaged-settings-consolidation/result.json)和[安装回执](assets/2026-11-26-workbuddy-doubao-stability/installation.json)。以下保留此前失败经过。

正式安装等待共享源码的实时用量检查通过。并行新增的 request-usage 用例在调用结束后继续写入进度，宿主抛出“已经结束或未确认的调用不能继续写入过程”。整仓检查与单独复测均可复现，见[失败回执](assets/2026-11-26-translation-settings-layout/concurrent-usage-test.txt)。已向用户确认并行任务是否完成，未覆盖其源码或跳过断言。

第二次打包完成原生宿主编译后，构建桥接检查提示“原生宿主构建记录已变化，请在构建结束后重试”。另一个任务同时使用原生构建目录，因此本轮没有产生可安装的最终包。需并行任务修复测试、结束共享构建后继续；用户无需改动账号或数据。具体[失败记录](assets/2026-11-26-translation-settings-layout/package-final/rejected.json)与[构建输出](assets/2026-11-26-translation-settings-layout/package-final/package.log)保留。

## 4. 证据

翻译相关 55 项测试通过，覆盖来源切换、模型目录、自定义模型、保存失败重试和聊天草稿。[测试输出](assets/2026-11-26-translation-settings-layout/translation-tests.txt)与[桌面类型检查](assets/2026-11-26-translation-settings-layout/desktop-typecheck.json)记录命令结果。

统一设置的 133 项组件测试也通过，见[设置验证](assets/2026-11-26-translation-settings-layout/settings-tests.txt)。该组与翻译测试存在重叠，不将数量相加。

早期整仓验证 1,976 项通过、10 项跳过，见[验证输出](assets/2026-11-26-translation-settings-layout/verify-r2.txt)。并行任务新增用量测试后，最近一次为 1,977 项通过、1 项失败、10 项跳过，见[合并后结果](assets/2026-11-26-translation-settings-layout/verify-stable.txt)，不将此前通过当作最新源码全部通过。

新增 CSS 和并行新增测试分别触发架构清单过期，更新清单后均继续执行；原[首次输出](assets/2026-11-26-translation-settings-layout/verify.txt)与[后次输出](assets/2026-11-26-translation-settings-layout/verify-final.txt)保留。首包也因构建期间九项输入变化被[拒绝](assets/2026-11-26-translation-settings-layout/package/rejected.json)，没有安装不一致的候选。

实际 Electron 窗口通过完整设置回归，覆盖 API 与模型保存、目录读取、自定义模型、重载、设置导航、草稿与焦点。[窗口结果](assets/2026-11-26-translation-settings-layout/window-r3/result.json)和[布局数据](assets/2026-11-26-translation-settings-layout/window-r3/translation-models.json)记录十种深浅色、常规和窄窗组合；390px、736px 和 1440px 页面均无横向溢出。

截图来自隔离工作区，供应商和模型为合成样例。设置流程没有发送推理请求；本项验证不表示真实 API 的连通性或翻译质量。

![深色翻译设置](assets/2026-11-26-translation-settings-layout/preview-dark.png)

![浅色翻译设置](assets/2026-11-26-translation-settings-layout/preview-light.png)

![窄窗口新增 API](assets/2026-11-26-translation-settings-layout/window-r3/translation-editor-light-390.png)

首轮窗口测试发现 Electron 默认视口为 null，测试改为读取实际窗口尺寸；第二轮发现文档预览已改为 article，原测试仍查找 complementary。两项均修正测试定位，完整第三轮通过，未修改文档预览业务。失败证据分别保存在 [window](assets/2026-11-26-translation-settings-layout/window/failure-diagnostics.json) 和 [window-r2](assets/2026-11-26-translation-settings-layout/window-r2/failure-diagnostics.json)。

本轮三个隔离窗口的目录和调试端口均已清理，首个拒绝候选副本已删除；正式应用保持原构建 `20261126015749`。[最终复核](assets/2026-11-26-translation-settings-layout/final-review.json)记录当前应用摘要、源码范围与清理结果。没有将构建失败写成已发布。

## 6. 用户怎么自己复核

已安装新版，可打开“设置 > 翻译”，检查当前配置、两项选择框和下方操作的间距；点击“添加 API”，缩窄窗口检查字段自动换列。原有配置无需重新输入。

自动复核需要已安装仓库 Node／npm 依赖及桌面编译环境。以下窗口测试会创建并清理隔离数据，不使用真实账号或模型。

```sh
cd /Users/dragonfly/codeproject/Dravion
npx vitest run --config apps/desktop-client/renderer/translation.vitest.config.ts
npm run typecheck -w @dravion/desktop-client
npm run build -w @dravion/desktop-client
DRAVION_SMOKE_OUTPUT=/tmp/dravion-translation-layout-recheck node apps/desktop-client/scripts/smoke-electron.mjs --settings-consolidation
```

## 7. 参考

本轮复用现有组件、设置容器和测试入口，没有新增第三方依赖。保留已有工作区改动，没有提交、推送或创建分支。

- [需求](../requirements.md)、[阶段完成记录](../milestones/U-universal-desktop.md#translation-settings-layout-20261126)、[来源登记](../source-provenance.md)。
- 界面：`apps/desktop-client/renderer/translation-settings.tsx`、`translation-model-picker.tsx`、`translation-settings.css`。
- 窗口验证：`apps/desktop-client/scripts/smoke-translation-models.mjs`、`smoke-settings-consolidation.mjs`。
