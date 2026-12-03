# R97 聊天翻译设置页崩溃修复

日期：2026-12-01  
范围：OT 桌面阶段，聊天翻译设置和错误恢复入口  
结论：隔离隐藏窗口中的聊天翻译设置与跳转已修复，实际供应商翻译调用和已安装应用更新尚未完成。

## 1. 一句话结论

打开设置里的“聊天界面”以及从聊天翻译错误提示跳进 API 配置，都不再使设置页崩溃；原草稿保留，翻译失败时不发送原文。现有安装包没有替换，所以日常运行的版本还不包含这次修复。

## 2. 做完了什么

**设置页可以正常打开。** 供应商下拉把异步状态当作 Radix 分组标题渲染。菜单关闭时内容也会挂载，因此首次加载就能触发 `SelectLabel` 缺少 `SelectGroup` 的错误。新增的 `SelectMessage` 用于普通状态文字，供应商和模型选择器的同类状态都已修正。

**失败后仍可继续配置。** 隔离测试让模型目录返回 HTTP 503；错误在菜单内可见，已有配置型号仍可选择并保存。供应商没有可用项时手动配置表单也能打开。

**聊天草稿得到保留。** 聊天错误提示中的“设置”能进入同一翻译配置区域，关闭设置后原文仍留在输入框，失败原文没有进入合成聊天进程。

## 3. 没做完什么

**安装版本尚未更新。** 只读检查确认 `/Applications/Tavro.app` 版本为 `1.4.214-local.1796106356290.c276d0b22a8a`，包内没有本次修复，验证用的 Electron 构建已经包含修复。更新本机应用还需要使用现有证书签名并替换，替换前可保留旧版用于回滚。

**真实供应商翻译未验证。** 本次使用临时本地 503 响应验证目录故障恢复，没有使用真实密钥或请求外部翻译 API；需要配置可用 API 并明确授权后，才能验证实际翻译往返。

## 4. 证据

修复前直接打开聊天设置和从聊天错误跳转，均复现同一个组件错误；修复后重新执行相同路径，设置错误数与页面错误数均为 0。

![修复前聊天设置崩溃](assets/2026-12-01-chat-translation-settings-repair/before-chat-settings.png)

![修复后的聊天翻译设置](assets/2026-12-01-chat-translation-settings-repair/chat-settings-no-providers.png)

![模型目录失败后仍可用已配置型号](assets/2026-12-01-chat-translation-settings-repair/chat-translation-model-catalog-error.png)

![从聊天错误提示跳转后的设置](assets/2026-12-01-chat-translation-settings-repair/chat-translation-link.png)

隐藏窗口回执记录了设置直达、手动配置、开关、模型目录 HTTP 503、选择并保存已有型号、错误入口跳转、草稿保留、0 页面错误、进程退出和临时 profile 清理：[修复后结果](assets/2026-12-01-chat-translation-settings-repair/after.json)。修复前堆栈见[复现结果](assets/2026-12-01-chat-translation-settings-repair/before.json)。截图是固定 1280×860 视口的隐藏 Electron 渲染器，不证明真实供应商 API 可用或安装包已更新。

```sh
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" pnpm exec electron-vite build --mode e2e
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" TAVRO_BACKGROUND_LAUNCH=1 \
  pnpm exec tsx docs/reports/assets/2026-12-01-chat-translation-settings-repair/verify-ui.ts \
  docs/reports/assets/2026-12-01-chat-translation-settings-repair after
```

Electron E2E 构建成功，修复后隐藏窗口复测成功；目标源码 Oxfmt 和 Oxlint 通过。限定增量门禁 31 项中 21 项通过、10 项失败；失败包括更新器 TypeScript 定义、迁移／定时器和主阻塞 API 基线、仓库本地化 catalog 与其他页面的 React Compiler ratchet。完整输出在[门禁日志](assets/2026-12-01-chat-translation-settings-repair/scoped-gate-output.txt)，结构化摘要见[门禁结果](assets/2026-12-01-chat-translation-settings-repair/scoped-gate-result.json)。本次门禁使用临时 Git 索引，真实索引哈希保持 `a4481fa8527a5433a54ad68da75f946ffefe77f57ffb30c92cc34f13ece64bc0`。

## 6. 怎么自己复核

在仓库根目录，已安装项目依赖并使用 Node 24、pnpm 12.18.0 的条件下，运行证据段的两条命令。脚本只在隔离临时 HOME 内启动隐藏 Tavro，测试结束会关闭 Electron 并移除临时 profile。

## 7. 参考

修复属于 R97，在 OT 桌面阶段记录了实现和验证。

- 需求编号：[R97](../requirements.md#r97-chat-translation-settings-repair-20261201)
- 阶段记录：[OT 桌面完成记录](../milestones/OT-desktop.md#chat-translation-settings-repair-20261201)
- 页面错误边界：`src/renderer/src/components/error-boundaries/RecoverableRenderErrorBoundary.tsx`
- 通用 Select 菜单：`src/renderer/src/components/ui/select.tsx`
- 翻译设置：`src/renderer/src/components/settings/chat/TranslationSourcePicker.tsx`、`src/renderer/src/components/settings/chat/TranslationProviderModel.tsx`

---

源码与报告留在 `desktop/scheduler-visuals` 分支，没有提交或推送，也没有修改当前安装包。
