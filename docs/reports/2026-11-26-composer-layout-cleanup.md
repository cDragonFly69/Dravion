# 欢迎图标与输入区优化

日期：2026-11-26。范围：R18／R28／R29／R67／R82／R88／R96。

## 1. 当前结论

欢迎图标的方形底块已移除，输入区已加宽并增加三行编辑空间，模型入口外层只显示模型和思考等级。正式应用已更新，安装版窗口复验通过。

## 2. 做完了什么

欢迎页的品牌头像使用透明背景，保留原头像与问候排版。只调整欢迎区域，员工列表及用户上传头像继续使用原呈现。

默认输入区最大宽度从欢迎页约 740px 增加到 896px，编辑区至少能容纳三行文字。空白会话和发送后共用宽度规则，窄窗口继续自适应；标准、宽版和全宽设置分别实测为 896px、1280px 和当前可用宽度。翻译开关保持草稿及输入区尺寸。

输入框的模型入口恢复为单行，供应商只在点击后打开的设置卡片中显示、选择。原生等级、24px 蓝色轨道、28px 白色滑块、Fast 及配置保存继续复用原组件。

## 3. 交付状态

正式应用已更新为 `20261126152750`。复用并行模型目录任务的最终安装包，其界面归档与本轮三组验收通过的候选完全一致，同时包含最后的原生目录修复。安装记录确认 398 条消息、179 项分配，以及配置、知识、附件摘要前后一致；旧版留在废纸篓备份目录。

安装身份、来源和摘要见[安装说明](assets/2026-11-26-composer-layout-cleanup/installation-resolution.json)与[安装回执](assets/2026-11-26-composer-layout-cleanup/installation.json)。没有重新覆盖同一安装或绕过源码保护。

## 4. 证据

模型组件 134 项、聊天组件 831 项通过，覆盖供应商仅在展开面板显示、等级保存、草稿与聊天交互。[组件回执](assets/2026-11-26-composer-layout-cleanup/unit-verified/result.json)记录执行命令和耗时。桌面类型检查及生产构建分别在 2.458 秒、20.506 秒通过，见[构建回执](assets/2026-11-26-composer-layout-cleanup/build-verified/verification.json)。

整仓分组验证 2,088 项通过、1 项既有跳过，包含边界、许可、架构、类型和测试；两组测试分别用时 21.640 秒和 36.697 秒。测试进程均有 60 秒硬上限，见[整仓回执](assets/2026-11-26-composer-layout-cleanup/repository-verified/verification.json)。

合入并行目录测试更新后的最终两组回归为 2,089 项通过、1 项跳过，分别用时 22.844 秒和 37.372 秒，见[最终回归](assets/2026-11-26-composer-layout-cleanup/repository-final/verification.json)。该轮早于最后四项原生目录修订；后者由并行任务的[61 项原生专项](assets/2026-11-26-official-model-catalog/native-tests-current.txt)及最终安装版窗口复验覆盖。

真实 Electron 隔离窗口检查浅深色、760px 窄窗、540px 矮窗、宽度设置、首条发送和翻译开关。欢迎页完整通过，实际测量记录在[几何数据](assets/2026-11-26-composer-layout-cleanup/window-passed/welcome/welcome-geometry.json)，交互和清理结果在[窗口回执](assets/2026-11-26-composer-layout-cleanup/window-passed/welcome/result.json)。

发送和翻译动画专项在 26.542 秒通过，包括 500 毫秒保存延迟、快速反向切换、保存失败、125% 缩放与减少动态效果，见[动画回归](assets/2026-11-26-composer-layout-cleanup/window-passed/motion/result.json)。这些检查使用临时工作区及合成执行器，未调用真实模型或修改正式聊天。

以下截图来自实际隔离应用窗口，分别展示浅色和深色的欢迎输入区。

![浅色：透明欢迎图标、加宽输入区与单行模型入口](assets/2026-11-26-composer-layout-cleanup/installed/welcome/welcome-bot-light.png)

![深色：三行输入空间与简化后的模型入口](assets/2026-11-26-composer-layout-cleanup/installed/welcome/welcome-bot-dark.png)

最初的失败记录全部保留。窄窗切换紧凑输入布局时，三行高度规则曾未覆盖，已补齐；另外修正了夹具自动打开文件侧栏后的比较条件，以及设置宽度前展开“显示与界面细节”的测试步骤。模型目录的并行扩展导致旧登录夹具断言和刷新次数过时，回归继续逐项核对原别名、等级和菜单重开不重复读取；未改变登录或目录产品逻辑。详情见[首次整仓记录](assets/2026-11-26-composer-layout-cleanup/repository/verification.json)与[源码差异](assets/2026-11-26-composer-layout-cleanup/task-diff.patch)。

候选 `20261126151824` 的 4,391 项源码输入在构建前后一致，203.133 秒完成打包，严格签名通过。ASAR 为 `ad06da823fe0f99d35e7dd48e4c42ed3e03ebec50fd4ee65953b94b44263a0df`，原生宿主为 `d30193d3c12deccab742a3f40d6cfe411a1fde2948e1795881f2000d3ca7148e`，见[构建记录](assets/2026-11-26-composer-layout-cleanup/package-final/build.json)。欢迎页、模型面板及发送／翻译三组包内验收分别在 20.684、17.600、26.062 秒通过，前后包摘要一致且测试进程正常退出，见[候选验收](assets/2026-11-26-composer-layout-cleanup/candidate/bundle-verification.json)。

首包构建期间源码发生变化，被一致性守卫[拒绝](assets/2026-11-26-composer-layout-cleanup/package/rejected.json)，未安装。上述通过的候选在构建后又遇到四项并行模型目录源码更新，[变更记录](assets/2026-11-26-composer-layout-cleanup/post-build-source-changes.json)保留具体文件；没有绕过安装保护。第二轮整仓检查的许可扫描遇到正在被打包脚本移除的临时资源目录，随后单独复验许可和桌面类型检查均通过，见[补充回执](assets/2026-11-26-composer-layout-cleanup/final-checks/result.json)。

最终安装版 `20261126152750` 严格签名通过，界面 ASAR 与上述候选相同；原生宿主摘要为 `d6f6fb4505790b1d0d0905bdd2dcecd2465cf00c6e827b2e9a3cb8dbc0ac5a18`，4,391 项源码摘要为 `441701cff1d4e5a599d154d7d4b046ca2a796cea5c8bef17cf5a54076b2df6d7`，见[最终构建身份](assets/2026-11-26-composer-layout-cleanup/installed-build.json)。正式路径启动的隔离欢迎页检查在 13.084 秒通过；模型面板所有功能检查首次通过，但该测试窗口退出超过原定 5 秒，整体失败记录保留。保持原时限复验在 17.132 秒完整通过，未修改产品退出逻辑或放宽断言。

安装版通过回执分别为[欢迎页](assets/2026-11-26-composer-layout-cleanup/installed/welcome/result.json)与[模型面板](assets/2026-11-26-composer-layout-cleanup/installed-codex-verified/result.json)，后者包含正常退出和临时目录清理。第一次退出延迟仍可从[原始记录](assets/2026-11-26-composer-layout-cleanup/installed/codex/result.json)追溯；原因未在本轮定位，不据单次复验宣称它永不发生。

最终[交付复核](assets/2026-11-26-composer-layout-cleanup/delivery-review.json)确认正式包与 4,391 项源码一致，最终测试进程、目录和已记录调试端口均已清理。消息、分配、知识和附件摘要仍与安装回执一致；配置摘要在安装完成后发生变化，原因未判定，因此仅对安装事务前后的配置一致性作结论。本轮生成的过时包和验证副本已[清理](assets/2026-11-26-composer-layout-cleanup/delivery-cleanup.json)。

## 6. 自己复核

在仓库根目录、依赖和本机原生宿主已准备好的环境执行以下命令。窗口脚本自动创建并清理隔离数据，不使用正式账号执行模型请求。

```sh
node node_modules/vitest/vitest.mjs run --config apps/desktop-client/renderer/model-access.vitest.config.ts
DRAVION_SMOKE_OUTPUT=/tmp/dravion-composer-check node apps/desktop-client/scripts/smoke-electron.mjs --conversation-welcome
DRAVION_SMOKE_OUTPUT=/tmp/dravion-model-check node apps/desktop-client/scripts/smoke-window-lifecycle.mjs --codex-layout
```

## 7. 参考

本轮沿用既有组件和测试入口，没有增加依赖。源码主要位于 `apps/desktop-client/renderer/composer.css`、`conversation-welcome.css`、`claude-chat.css`、`composer-model-controls.css` 与 `third_party/openmausbot-ui/src/components/ModelPicker.tsx`。

需求修订见[需求文档第 21、22 节](../requirements.md#conversation-welcome-20261126)，来源登记见[源码复用记录](../source-provenance.md)，完整过程见[阶段完成记录](../milestones/U-universal-desktop.md#composer-layout-cleanup-20261126)。保留共享工作区其他改动，未提交或推送。
