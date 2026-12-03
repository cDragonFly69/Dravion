# OT97 厂商模型导航与思考等级

日期：2026-12-01（续办）
范围：R97 模型选择与思考等级；普通聊天与 Code 共用入口
结论：最终 arm64 包已安装，并从空白资料正常启动。Dravion 与 orca 两份旧资料已移入可恢复备份，没有永久删除。

## 1. 一句话结论

Tavro 现在以空白资料进入工作区，旧资料仍保存在可恢复备份中。模型菜单按 GPT、Claude、Gemini、DeepSeek、智谱及其他厂商浏览，思考等级常驻显示；这些功能已在正式安装包中验证。

## 2. 做完了什么

**按厂商选择模型。** 普通聊天和 Code 的菜单按常用厂商排列，未知来源可通过配置目录查找型号；选择后来源与模型一起保存。实现位于 `src/renderer/src/components/native-chat/session/options/controls/`，品牌图标许可记录在 `resources/licenses/model-provider-icons/`。

**常驻思考等级。** 支持时可以选择档位并切换 Fast；型号明确不支持思考等级时，滑动器仍显示但禁用。实际 Codex app-server 协议帧已验证 high 与 Fast 会传到 turn-start，恢复默认会清除覆盖。相关逻辑位于会话选项和执行选项序列化模块。

**保留来源组件并适配。** 用户提供的滑动器原稿缺少配套画布与动效模块，本次使用已有 Radix Slider 与局部 CSS 实现刻度、拖动预览和松手保存。实现位于 `src/renderer/src/components/ui/effort-slider.tsx` 和相邻样式文件。

## 3. 没做完什么

**工作区增量检查仍有失败。** `pnpm check:changed --base=HEAD` 检查了 83,759 个工作区差异，54 项中 21 项通过、33 项失败；关联测试报告 50 项失败。该范围包含其他既有改动，不能将这些失败归因于本功能。若需要整个工作区门禁通过，须按[检查记录](assets/2026-11-30-provider-effort-picker/verification/rebuild-gate.result.json)逐项确认并处理；这不影响本轮安装与空白启动验收。

**当前严格签名信任检查失败。** 本机再次验证 `/Applications/Tavro.app` 时，`codesign --verify --deep --strict` 返回 `CSSMERR_TP_NOT_TRUSTED`，签名详情显示 `Authority=(unavailable)`。安装版本与 ASAR 指纹仍和启动回执一致，应用已成功打开；本轮没有重签。若要在其他设备分发或通过 Gatekeeper 评估，需先恢复可信签名链并重新验证。

## 4. 证据

### 测试

最终签名包的隐藏窗口验收通过，覆盖品牌顺序、API 来源筛选、Gemini 与智谱选择、DeepSeek 远端目录型号、Claude 跨客户端新会话、Code 侧栏、窄窗口、思考档位拖动与 Fast 闪电状态。该证据来自合成资料，不代表真实服务商响应，也不验证用户数据迁移。[最终包回执](assets/2026-11-30-provider-effort-picker/final-packaged-ui-v2/result.json)

[包内操作回执](assets/2026-11-30-provider-effort-picker/packaged/result.json) · [浅色来源菜单](assets/2026-11-30-provider-effort-picker/packaged/sources-light.png) · [思考滑动器](assets/2026-11-30-provider-effort-picker/packaged/slider-light.png) · [窄窗口](assets/2026-11-30-provider-effort-picker/packaged/slider-narrow.png)

生产序列化与隔离 Codex app-server stdin 管线收到了 `high / fast` 和恢复默认后的 `low / default` 两组帧。这证明本地执行协议编码正确，不证明线上提供商接受该档位。[协议帧回执](assets/2026-11-30-provider-effort-picker/effort-wire-result.json) · [包内原生回合帧](assets/2026-11-30-provider-effort-picker/native-turns/native-turn-start.jsonl) · [回合结果](assets/2026-11-30-provider-effort-picker/native-turns/result.json)

首次发送夹具的失败回执保留本机准备错误；后续隔离原生回合验证已通过。[首次失败结果](assets/2026-11-30-provider-effort-picker/sent-first-attempt/result.json)

此前一次增量 gate 为 41 项中 33 项通过、8 项失败。[此前输出](assets/2026-11-30-provider-effort-picker/scoped-gate-output.txt) · [此前汇总](assets/2026-11-30-provider-effort-picker/scoped-gate-result.json)。本轮按 `--base=HEAD` 检查 83,759 个工作区差异，54 项中 21 项通过、33 项失败，包含格式、多个类型项目、ratchet、RPC 参数目录、本地化与关联测试；关联测试报告 50 项失败。该检查覆盖整个现有工作区差异，不能据此判断失败均由本功能引入。逐项摘要见[本轮 gate 记录](assets/2026-11-30-provider-effort-picker/verification/rebuild-gate.result.json)。

### 构建

最终安装版为 `1.4.214-local.1796086953147.c276d0b22a8a`，ASAR SHA256 为 `b9fc9522dd7a7bec84f2bd3068a8a841aae5e0872b0ddf29e429829209acadb7`。包回执显示签名成功、包内 1,346 项 renderer 资源与构建一致；`/Applications/Tavro.app` 的版本和 ASAR 指纹与回执相同。Electron 与 Web 重新构建记录见 [Electron 构建](assets/2026-11-30-provider-effort-picker/verification/rebuild-electron-vite.txt) 与 [Web 投影](assets/2026-11-30-provider-effort-picker/verification/rebuild-web-projection.txt)。arm64 打包曾因本机旧数据目录和隔离环境中的依赖闭包失败，最终使用隔离临时数据目录重建通过，记录见 [最终 arm64 构建](assets/2026-11-30-provider-effort-picker/verification/final-arm64-package-isolated.txt)。

桌面快捷方式指向 `/Applications/Tavro.app`。此前的正式安装验签记录为通过；本次收尾复核同一版本时，macOS 严格验签返回 `CSSMERR_TP_NOT_TRUSTED`。版本与 ASAR SHA256 和安装回执一致，但当前系统的签名信任检查未通过。[此前安装验签回执](assets/2026-11-30-provider-effort-picker/verification/final-installed-package.txt) · [本次严格验签结果](assets/2026-11-30-provider-effort-picker/verification/final-installed-signature-recheck.txt) · [安装状态](assets/2026-11-30-provider-effort-picker/replacement.json) · [首次启动回执](assets/2026-11-30-provider-effort-picker/final-desktop-launch.json) · [数据目录冲突摘要](assets/2026-11-30-provider-effort-picker/data-migration-conflict.json)

用户要求删除两份旧资料时，自动审批审查拒绝了不可逆删除，因为 `orca` 目录可能属于仍安装的 Orca。用户接受归档方案后，Dravion 和 orca 两个目录已移动到 `~/Library/Application Support/Tavro-legacy-backup-2026-12-01/`，合计约 3.77 GB；回执确认使用移动而非复制或删除，规范 Tavro 目录在启动前为空。[删除尝试状态](assets/2026-11-30-provider-effort-picker/data-deletion-attempt.json) · [归档回执](assets/2026-11-30-provider-effort-picker/data-archive-result.json)

最新版从桌面快捷入口启动，窗口稳定可见 12.2 秒，未观察到迁移或启动错误；空白 Tavro 资料目录随启动创建。[全新启动回执](assets/2026-11-30-provider-effort-picker/final-fresh-start-launch.json)。本轮遗留的回滚包已清理，当前安装版本与 ASAR 指纹仍一致。[回滚包清理回执](assets/2026-11-30-provider-effort-picker/rollback-cleanup.json)

### 截图

截图来自已签名的最终包和隔离合成窗口。它们证明模型菜单布局与交互状态，不代表默认用户数据路径已成功迁移或真实在线请求结果。

![最终包中的厂商来源列表](assets/2026-11-30-provider-effort-picker/final-packaged-ui-v2/sources-light.png)

## 5. 怎么自己复核

在仓库根目录可核对先前安装验签、此次严格复核、归档、首次启动和回滚包清理回执。备份目录仍位于用户的 Application Support 中，内容可恢复。

```sh
cat docs/reports/assets/2026-11-30-provider-effort-picker/verification/final-installed-package.txt
cat docs/reports/assets/2026-11-30-provider-effort-picker/verification/final-installed-signature-recheck.txt
cat docs/reports/assets/2026-11-30-provider-effort-picker/data-archive-result.json
cat docs/reports/assets/2026-11-30-provider-effort-picker/final-fresh-start-launch.json
cat docs/reports/assets/2026-11-30-provider-effort-picker/rollback-cleanup.json
```

## 6. 参考

- 需求与阶段：`docs/requirements.md` R97；`docs/milestones/OT-desktop.md`
- 决策：`docs/decisions.md` ADR-076 与 ADR-082
- 图标来源与许可证：`resources/licenses/model-provider-icons/NOTICE`
- 本次源码差异与指纹：`docs/reports/assets/2026-11-30-provider-effort-picker/source-files.json`、`source-changes.diff`、`source-sha256.json`
