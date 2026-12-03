# 思考状态条优化报告

日期：2026-11-25  
范围：R67／R82／R88，输入框内的思考等级设置卡。

本候选界面已被同日用户要求撤销：恢复此前的粗蓝色状态条与居中模型卡片。以下仅保留当时的实现和验证历史，最终交付以[恢复与安装报告](2026-11-25-effort-account-restore.md)为准。

## 1. 一句话结论

思考设置卡已优化，当前等级、滑条和模型来源更容易区分，浅深色及原有交互验证通过。签名候选包已生成并通过包内窗口验收，正式应用尚未替换。

## 2. 做完了什么

**等级更清晰。** 顶部显示“思考强度”和当前原生等级，恢复默认按钮独立放在右侧。保留本日已确认的局部蓝色，等级文字分别适配浅色、深色背景。

**滑条更轻。** 原来的粗蓝色胶囊改为 4px 轨道、6px 刻度和 20px 实心滑块，实际操作区域保留 32px 高度。两端显示默认与此模型最高等级；滑块、轨道和刻度共用尺寸变量，鼠标按下与键盘焦点有明确反馈。

**来源更好找。** 模型、供应商改为下方两条独立行，保留完整名称提示和同浮层切换。未支持等级、不可用来源、目录刷新禁写、拖动松手保存及忙碌时后续生效继续使用原流程。

实现复用现有 `ComposerEffortSlider` 与 `SourceModelMenu`，未引入新依赖。窗口脚本的来源夹具增加可传入的原生等级，验证本例六档加默认，以及另一个来源只有单档的情况。

## 4. 证据

验证采用隔离工作区、实际 Electron 窗口和受控元数据接口，没有发送真实模型请求。窗口证据能证明布局、选择与保存流程，不能证明供应商实际生成质量。

| 检查 | 结果 |
| --- | --- |
| 模型与滑条回归 | 5 文件、122 项通过，1.11 秒；[回执](assets/2026-11-25-effort-bar-refinement/model-controls-tests.json) |
| 桌面类型检查 | 通过，2.284 秒；[回执](assets/2026-11-25-effort-bar-refinement/typecheck.json) |
| UI 与宿主构建 | 通过，19.097 秒；[回执](assets/2026-11-25-effort-bar-refinement/build.json) |
| 整仓验证 | 144 文件通过、3 文件跳过；1,892 项通过、10 项既有跳过，总用时 31.231 秒；[回执](assets/2026-11-25-effort-bar-refinement/repository-verify-unrestricted.json) |
| 开发窗口 | 5 组交互及无异常、清理、指纹检查通过；[结果](assets/2026-11-25-effort-bar-refinement/window/result.json)、[布局](assets/2026-11-25-effort-bar-refinement/window/composer-controls-checks.json)、[清理](assets/2026-11-25-effort-bar-refinement/window/fixture-cleanup.json) |
| macOS 签名包 | 构建 20261125142031，374.499 秒；4,246 个输入前后一致、严格深度签名通过；[回执](assets/2026-11-25-effort-bar-refinement/package/build.json) |
| 最终包内窗口 | 8 项检查通过，含浅深色、六档加默认、拖动、键盘、重载、窄窗与草稿附件；[结果](assets/2026-11-25-effort-bar-refinement/packaged-verified/result.json)、[布局](assets/2026-11-25-effort-bar-refinement/packaged-verified/composer-controls-checks.json)、[清理](assets/2026-11-25-effort-bar-refinement/packaged-verified/fixture-cleanup.json) |

整仓首轮在清理测试读取进程列表时被沙箱拒绝，正常权限下原命令通过；[首次失败](assets/2026-11-25-effort-bar-refinement/repository-verify.json)保留。开发窗口截图复核后，键盘焦点框由向外扩展改为贴合操作区域，并给刻度文字增加间距，最终状态以包内截图为准。

用户原图已保存为[修改前截图](assets/2026-11-25-effort-bar-refinement/before.png)。源码相较此前候选包的变化见[摘要](assets/2026-11-25-effort-bar-refinement/source-change-summary.json)，其中明确区分本轮四个文件和此前已有的三个验收脚本差异。

首轮包内原始鼠标拖动超时，浮层关闭且无渲染或接口异常，见[失败回执](assets/2026-11-25-effort-bar-refinement/packaged-window/failure-diagnostics.json)。脚本此前在浮层入场后立即读取坐标；现改为等待滑条位置稳定，并断言两端均命中实际滑条，再执行原拖动和保存检查。同一包通过，见[命中坐标](assets/2026-11-25-effort-bar-refinement/packaged-verified/drag-geometry.json)。

打包后只修改了不随应用分发的验收脚本，产品源码及 ASAR 保持不变，见[最终核验](assets/2026-11-25-effort-bar-refinement/delivery-verification.json)。候选包位于 `.build/releases/2026-11-25-effort-bar-refinement/mac-arm64/Dravion.app`；正式安装仍为 20261125093509。长日志保留在 `.build/effort-bar-refinement/`，随构建目录清理，关键回执与截图已进入报告资产目录。

下图来自最终签名包的实际窗口，显示的是隔离夹具中的模型与供应商。

![浅色思考设置卡](assets/2026-11-25-effort-bar-refinement/packaged-verified/model-settings-light-popover.png)

![深色思考设置卡](assets/2026-11-25-effort-bar-refinement/packaged-verified/model-settings-dark-popover.png)

另有[键盘焦点](assets/2026-11-25-effort-bar-refinement/packaged-verified/model-settings-keyboard-dark-popover.png)及[窄窗草稿与附件](assets/2026-11-25-effort-bar-refinement/packaged-verified/model-settings-narrow-dark.png)可供复核。

## 6. 怎么自己复核

在已安装依赖、原生宿主构建可用的 macOS 环境，从仓库根目录执行。窗口脚本使用临时数据，完成后关闭本次窗口、调试端口和目录接口。

```sh
npx vitest run --config apps/desktop-client/renderer/model-access.vitest.config.ts
npm run typecheck -w @dravion/desktop-client
npm run verify
DRAVION_WORKSPACE_FIXTURE=1 \
DRAVION_SMOKE_BINARY="$PWD/.build/releases/2026-11-25-effort-bar-refinement/mac-arm64/Dravion.app/Contents/MacOS/Dravion" \
DRAVION_SMOKE_OUTPUT=/private/tmp/dravion-effort-bar-review \
node apps/desktop-client/scripts/smoke-electron.mjs --composer-controls
```

## 7. 参考

需求与完成记录保留在原项目文档，报告只总结本轮界面调整。

- [需求](../requirements.md#model-settings-single-entry-20261125)、[U 阶段完成记录](../milestones/U-universal-desktop.md#effort-bar-refinement-20261125)。
- 组件：`apps/desktop-client/renderer/ComposerModelControls.tsx`、`apps/desktop-client/renderer/SourceModelMenu.tsx`。
- 样式与验收：`apps/desktop-client/renderer/composer-model-controls.css`、`apps/desktop-client/scripts/smoke-composer-controls.mjs`。

保留工作区已有改动，当前分支为 `desktop/scheduler-visuals`；未提交或推送。
