# Code 模式入口、文件夹与内容同步修正

日期：2026-11-27。范围：R97、OT 桌面阶段的 Code 模式修正。

## 1. 当前结论

品牌、模式切换和自选文件夹已完成，新 App 已通过真实生产包窗口验证。可以打开本机文件夹、指定工作树和子目录；代码读写、外部修改同步及草稿保护均已验证。

## 2. 做完了什么

左上角及窗口标题现在使用共享产品名称 Dravion。模式按钮固定在同一位置，以“Code 模式”和“Dravion 协作”切换，宽度保持一致；右侧返回按钮已移除。进入 Code 后，背景协作页保留状态并隐藏，避免提示卡与悬浮按钮盖住编辑区。

“打开文件夹…”调用系统目录选择器，支持普通文件夹、Git 项目、其他工作树和项目子目录。标题栏显示真实路径、分支与执行主机；自选目录时可以返回“当前工作区”。命令面板的 File: Open Folder 也接入同一流程。

进入 Code、重新激活窗口和点击刷新时，会重新读取未修改文档的磁盘内容。原有文件观察器继续处理外部变更；切换协作模式保留编辑器及草稿，有未保存内容时阻止更换目录，保存继续使用原有磁盘签名冲突保护。

这次检查确认了两份不同的项目目录：`/Users/dragonfly/codeproject/Dravion` 使用 `desktop/scheduler-visuals`，`/Users/dragonfly/orca/workspaces/Dravion/Dravion` 使用 `dragonfly/Dravion`。打开后者不会自动显示前者的未提交修改，不能将两者差异一概归因于缓存。[路径核验](assets/2026-11-27-code-mode-refinement/verification/project-paths.json)

## 3. 验收边界

验证运行在 Apple Silicon macOS 的隔离生产包中，Windows／Linux 没有实机复测。系统目录选择器仅替换返回值，选择结果后的业务链路使用生产代码；没有自动点击系统对话框。测试结束已确认进程退出、临时用户目录删除，无模型调用。

数据库浏览和完整 VS Code 像素一致性仍沿用原型报告的未完成状态，本轮没有将它们登记为已实现。

## 4. 证据

项目要求的 `npm run verify` 通过：四组类型检查、导入边界，以及 173 个测试文件、986 个用例。每个测试子进程的硬超时为 60 秒；这不等同于最终生产包的全部交互验证。[完整结果](assets/2026-11-27-code-mode-refinement/verification/project-verify.json) · [执行日志](assets/2026-11-27-code-mode-refinement/verification/verify-final.txt)

Code 子包独立类型检查、定向 lint、增量代码质量和本地化检查通过。增量门禁本轮记录为 43 项中 34 项通过，失败包括并发文件格式／lint、主进程静态规则、既有定时器和 React Compiler，以及临时索引带入的历史测试快照／CSS 扫描问题。CSS 扫描已在修正临时索引忽略配置后单独通过；Code 相关组件的编译诊断为零，顶栏原有五项豁免已按扫描结果删除。未放宽基线或改写并发模块。[门禁日志](assets/2026-11-27-code-mode-refinement/verification/check-changed-final.txt) · [组件编译结果](assets/2026-11-27-code-mode-refinement/verification/compiler-final.json) · [CSS 检查](assets/2026-11-27-code-mode-refinement/verification/css-scope-final.txt)

最终生产包的隐藏窗口全流程通过。两种模式的按钮横坐标均为 179.03125、宽度均为 112 像素；未保存编辑在模式切换后保留。普通文件夹、命令面板打开另一工作树、子目录范围、返回当前工作区、实际磁盘保存、外部变更、主动刷新和全文搜索均成功，页面异常为零。[窗口验证回执](assets/2026-11-27-code-mode-refinement/verification/packaged-smoke.json)

第一轮实测暴露的命令面板入口隐藏已修复；最后一轮脚本中的重复定位器也已修正。审核服务一度超时及达到并发上限，恢复后完成测试。以下截图来自最终 App 的真实隐藏窗口，内容是可复现的隔离测试项目。

![Code 模式：Dravion 品牌、同位置切换、文件夹入口与实际代码](assets/2026-11-27-code-mode-refinement/code-mode.png)

![普通文件夹与返回当前工作区入口](assets/2026-11-27-code-mode-refinement/opened-folder.png)

新版位于 `dist/Dravion-20261127-code/mac-arm64/Dravion.app`，版本为 `1.4.214-local.1795791102649.c276d0b22a8a`。保留已确认的 D 图标，包内终端能启动并提供 PTY；网页资源验证及 `codesign --verify --deep --strict` 均通过。包未替换 `/Applications` 的现有应用。[包身份与哈希](assets/2026-11-27-code-mode-refinement/verification/package-identity-final.json) · [签名验证](assets/2026-11-27-code-mode-refinement/verification/codesign-final.txt) · [包内 Code 资源](assets/2026-11-27-code-mode-refinement/verification/packaged-code-assets.json)

## 5. 自己复核

在新包中点击左上角“Code 模式”，再点击“打开文件夹…”，选择 `/Users/dragonfly/codeproject/Dravion`。检查标题栏路径及分支后打开文件；修改、保存，再用外部编辑器改动同一文件，观察内容刷新。再次点击同一位置的“Dravion 协作”可以回到原工作台。

自动复测需要本机已安装依赖、构建好的 Apple Silicon App，以及运行隔离 Electron 窗口的权限。脚本只替换系统目录选择器的返回结果，文件登记、读写、搜索、工作树与 UI 点击均使用生产代码；不声称自动点击过系统原生对话框。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export ORCA_PNPM_GLOBAL_VIRTUAL_STORE=0
export PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false
node node_modules/esbuild/bin/esbuild tests/tools/code-workbench/verify-packaged-code-mode.ts \
  --bundle --platform=node --packages=external --format=cjs \
  --outfile=/private/tmp/dravion-code-mode-smoke.cjs
node /private/tmp/dravion-code-mode-smoke.cjs \
  "$PWD/dist/Dravion-20261127-code/mac-arm64/Dravion.app" \
  "$PWD/docs/reports/assets/2026-11-27-code-mode-refinement"
```

## 6. 参考

需求登记在 [R97](../requirements.md#r97)，实现记录在 [OT 阶段](../milestones/OT-desktop.md)，依赖来源见 [源码登记](../source-provenance.md)。主要实现为 `src/renderer/src/components/code-mode/`、`src/code-workbench/src/main.ts` 和 `src/main/ipc/repos/local-repo-registration.ts`。

本轮继续使用 `desktop/scheduler-visuals`，未提交或推送，也未修改真实 Git 索引。构建与调试完整日志位于 `/private/tmp/dravion-code-mode-refinement-20261127/`，会随临时目录清理；以上必要证据已复制到本报告同名的 assets 目录。
