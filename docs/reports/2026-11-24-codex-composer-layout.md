# U 桌面聊天排版与 Codex 模型菜单报告

日期：2026-11-24  
范围：R18／R29／R67／R78／R82／R96，U 阶段桌面聊天输入与执行过程。

## 1. 一句话结论

排版修复已完成并安装，新版已打开，原有聊天和配置数据完整。聊天标题与正文分开占位，输入区移除了语音入口，并按参考图将上下文、模型、思考等级和供应商放在同一行。

## 2. 做完了什么

**标题和会话按钮。** 用量汇总与消息滚动区分开排版，历史会话按钮为右侧展开入口留出空间。正常宽度、窄窗口与 125% 缩放均检查相交边界，避免靠负边距遮住文字。

**输入区和模型菜单。** 保留一个 28px 圆形上箭头发送按钮，去掉听写和语音通话按钮；空草稿时仍显示禁用箭头。模型、等级和供应商不再另占第二行，冻结的本轮调用身份仍可从控件悬停详情核对。

默认模型菜单改为 260px 单列，只显示推荐模型集和模型行。点击供应商名称仍可进入完整来源面板，保留其他客户端、搜索、刷新及自定义模型。按钮蓝色与深色输入底色来自用户参考图采样，见[参考规格](assets/2026-11-24-codex-composer-layout/reference-spec.json)。

**Codex 原生目录。** 所选供应商合并同一配置版本的原生模型、接口模型和配置模型，原生模型不再被裁回 CCS 的少量预填项。菜单、保存与执行校验共用目录；接口返回数量、模型来源、允许范围和模型时段保持各自真实语义。

旧版已缓存的 API 目录会在第一次打开时补齐原生目录，完成后复用缓存，不在每次打开时重复请求。原生读取失败仍保留真实 API 目录及错误说明，不能将缺失能力当作完整目录。

**原生过程。** CLI 的公开 reasoning 文本和 App Server 的公开 summary 分段按事件顺序展示，使用弱色斜体与圆点。终态摘要替换对应流式分段，重复终态和迟到增量不再重复展示；摘要不会成为最终答复，也不会误触发任务完成。

## 4. 证据

测试验证了本地目录、协议和排版；隔离窗口中的模型名称、过程和上下文数值均为明确夹具，不代表线上供应商已接受这些模型或真实产生了这些用量。本轮没有发送收费模型请求，也没有读取或展示私有、加密推理字段。

### 自动验证

相关检查和完整输出已保存在本轮目录，后端测试进程硬上限为 60 秒。

| 验证 | 结果与证据 |
| --- | --- |
| 整仓边界、类型与测试 | 1,878 项通过、10 项跳过，144 个文件通过、3 个跳过，36.045 秒；[回执](assets/2026-11-24-codex-composer-layout/upgrade-repository-verified.json)、[日志](assets/2026-11-24-codex-composer-layout/upgrade-repository-verified.log) |
| 原生模型、Codex 协议与任务进度 | 76 项测试、5 个套件通过，19.559 秒；[原始日志](assets/2026-11-24-codex-composer-layout/native-upgrade-final.log) |
| 模型菜单和等级 | 116 项通过，1.856 秒；[回执](assets/2026-11-24-codex-composer-layout/reference-final-ui-tests.json) |
| 事件投影与模型名称 | 159 项通过，0.963 秒；[回执](assets/2026-11-24-codex-composer-layout/event-projection-tests.json) |
| 过程和提示组件 | 581 项通过，3.929 秒；[回执](assets/2026-11-24-codex-composer-layout/progress-ui-tests.json) |
| 桌面类型和构建 | 最终类型检查 2.173 秒、升级修复后的前端与宿主构建 21.257 秒；[类型](assets/2026-11-24-codex-composer-layout/reference-final-typecheck.json)、[构建](assets/2026-11-24-codex-composer-layout/upgrade-desktop-build.json) |
| 包内输入区回归 | 模型／供应商／等级保存、忙碌下一次生效、重载、无效保存、附件、草稿与来源边界通过；[结果](assets/2026-11-24-codex-composer-layout/release-gates/composer.json) |

整仓验证之后仅移除了等级文字旁的装饰箭头；最终控件测试、类型检查、签名包重建与包内窗口验收覆盖这一外观调整。

### 窗口与清理

最终签名包的实际 Electron 窗口已验证浅深色、900px 窄窗口、1200px 正常窗口和 125% 缩放。十个原生 GPT 夹具模型中，仅一个同时存在于 CCS 和供应商 API；其余模型仍能沿所选供应商保存。上下文浮层使用 56k／258k 合成值，明确标为夹具，见[窗口结果](assets/2026-11-24-codex-composer-layout/packaged-window/result.json)及[测量值](assets/2026-11-24-codex-composer-layout/packaged-window/codex-layout-checks.json)。

旧缓存解码由原生测试验证，窗口通过旧目录响应重放触发一次真实原生元数据补读，完整缓存重开时不再请求。另用真实鼠标滚动检查历史摘要在浅深色下可见，见[摘要窗口](assets/2026-11-24-codex-composer-layout/packaged-reasoning-review/result.json)和[可见区域](assets/2026-11-24-codex-composer-layout/packaged-reasoning-review/reasoning-dark.json)。两轮窗口、进程组和临时数据均已回收。

一轮响应拦截错误曾绕过旧测试清理路径，遗留的本次专用进程和临时目录已定向清理，见[恢复回执](assets/2026-11-24-codex-composer-layout/window-verified/cleanup-recovered.json)。脚本现保留未处理拒绝的原错误，并进入统一清理；[受控失败验证](assets/2026-11-24-codex-composer-layout/cleanup-negative/verification.json)确认失败未被报告为成功、进程组退出且临时目录删除。

最终输入区回归第一次未启用工作区夹具而被脚本拒绝，随后按要求重跑通过。两轮均正常回收窗口与数据，见[首次清理](assets/2026-11-24-codex-composer-layout/composer-reference-final/fixture-cleanup.json)和[最终清理](assets/2026-11-24-codex-composer-layout/composer-reference-workspace/fixture-cleanup.json)。用户日常浏览器没有参与这些测试。

升级修复后的完整验证首次因沙箱禁止清理测试读取 `ps` 而失败，正常申请所需权限后整链通过，见[首次输出](assets/2026-11-24-codex-composer-layout/upgrade-repository-verify.log)。没有跳过检查或修改安全规则。

### 最终包和截图

macOS 构建 `0.1.0 / 20261124231145` 已安装并打开，严格签名检查通过；4,236 项输入在构建前后及安装复核时一致。包内[工作区](assets/2026-11-24-codex-composer-layout/release-gates/workspace.json)、[输入区](assets/2026-11-24-codex-composer-layout/release-gates/composer.json)、[长任务](assets/2026-11-24-codex-composer-layout/release-gates/long-task.json)与本轮排版验收均通过，[构建记录](assets/2026-11-24-codex-composer-layout/build.json)保留哈希和命令。

安装前后 370 条消息、165 条分工记录及配置、知识和附件摘要一致，数据库检查为 ok，主程序及原生宿主运行且没有调试参数。旧版保存在专属废纸篓目录，未清空；两个被替代的本轮构建副本已核对身份后删除。见[安装回执](assets/2026-11-24-codex-composer-layout/installation.json)、[独立复核](assets/2026-11-24-codex-composer-layout/installation-verification.json)和[副本清理](assets/2026-11-24-codex-composer-layout/superseded-build-cleanup.json)。

下图来自最终签名包的隔离窗口，展示修复后的窄窗口排版与单列模型菜单。原生截图按内嵌 ICC 转为 sRGB 后，三处参考色值在一个通道等级误差内匹配；发送圆实测为 28 CSS px，见[视觉复核](assets/2026-11-24-codex-composer-layout/visual-verification.json)。

![最终包的窄窗口排版](assets/2026-11-24-codex-composer-layout/packaged-window/layout-dark-narrow.png)

![最终包的 Codex 单列模型菜单](assets/2026-11-24-codex-composer-layout/packaged-window/models-dark.png)

更多截图可查看[浅色菜单](assets/2026-11-24-codex-composer-layout/packaged-window/models-light.png)、[125% 缩放](assets/2026-11-24-codex-composer-layout/packaged-window/layout-dark-zoom.png)、[上下文浮层](assets/2026-11-24-codex-composer-layout/packaged-window/context-dark.png)和[滚动到公开摘要](assets/2026-11-24-codex-composer-layout/packaged-reasoning-review/reasoning-dark.png)。用户提供的六张原图已按原字节归档，[清单](assets/2026-11-24-codex-composer-layout/reference/references.json)保留各自 SHA-256。

第一轮候选构建和基础窗口验收通过，但复查发现旧缓存不会自动补齐原生模型，因此未安装该候选。修复兼容路径后重新构建，见[替代记录](assets/2026-11-24-codex-composer-layout/superseded-candidate.json)。

第二轮候选后，对照原图移除了等级文字旁多余的下拉箭头，再次构建并安装最终版；[外观修订记录](assets/2026-11-24-codex-composer-layout/superseded-visual-candidate.json)保留版本关系。本轮验收范围为本机 macOS，没有将共用前端视为其他平台已经通过。

## 6. 怎么自己复核

在本仓库根目录、依赖已安装的环境执行以下检查。macOS 窗口验收需允许启动专用 Electron 窗口，脚本只使用临时数据，结束后自动关闭。

```sh
npm run verify
npm run typecheck -w @dravion/desktop-client
npx vitest run --config apps/desktop-client/renderer/model-access.vitest.config.ts
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' \
DRAVION_SMOKE_OUTPUT='/private/tmp/dravion-codex-layout-review' \
node apps/desktop-client/scripts/smoke-window-lifecycle.mjs --codex-layout
```

打开正式应用后，可核对输入区单行控件、点击模型菜单、点击供应商切换来源，再打开历史会话确认头部按钮没有被展开入口盖住。真实服务支持哪些模型，以对应供应商的实际回执为准。

## 7. 参考

需求、决策与修改位置均有记录；本轮复用原有组件和原生事件管线，没有导入新的界面框架。

- [本轮需求](../requirements.md#codex-composer-layout-20261124)、[U 阶段完成记录](../milestones/U-universal-desktop.md#codex-composer-layout-20261124)、[ADR-073](../decisions.md)。
- 模型目录：`platforms/desktop/Sources/RelayCore/ModelSources.swift`、`platforms/desktop/Sources/RelayCore/Providers.swift`；原生协议：`platforms/desktop/Sources/RelayCore/CodexConnector.swift`。
- 输入和菜单：`third_party/openmausbot-ui/src/components/Composer.tsx`、`third_party/openmausbot-ui/src/components/ModelPicker.tsx`、`apps/desktop-client/renderer/SourceModelMenu.tsx`、`apps/desktop-client/renderer/ComposerModelControls.tsx`。
- [源码来源](../source-provenance.md)、[上游补丁](../../third_party/openmausbot-ui/DRAVION-PATCHES.md)、[补丁摘要核对](assets/2026-11-24-codex-composer-layout/vendor-patch-verification.json)。原始 LICENSE／NOTICE 与打包声明保留。
- 官方公开行为参考：[App Server 协议](https://github.com/openai/codex/blob/rust-v0.167.0/codex-rs/app-server/README.md)、[CLI 可见摘要样式](https://github.com/openai/codex/blob/main/codex-rs/tui/src/history_cell/messages.rs)，读取日期 2026-11-24。

保留原分支和已有未提交工作，本轮未提交或推送。
