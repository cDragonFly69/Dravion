# 完全访问提示、模型图标与网络侧栏

三处界面修改已写入源码并完成独立构建。真实窗口截图仍被运行权限拦住，当前安装的 App 没有替换，不能把这轮结果视作已完成窗口验收。

## 做完了什么

选择“完全访问”后，输入区盾牌使用主题警示色，悬停和菜单展开时仍保留该颜色。选择其他权限后恢复原有样式，实际权限保存与生效流程沿用原实现。

输入区模型名称、可选模型列表及需要升级 CLI 的模型行增加品牌图标。OpenAI、Claude 使用现有品牌图形；其他或未知模型使用通用图形。品牌筛选和图标共享模型 ID 判断，不依据中转提供商标识冒充模型品牌。

右侧活动栏增加地球图标“网络”。面板复用设置中的连接读取和刷新，展示地址、来源、时间、收发字节与代理状态，支持筛选及展开详情。整机采样明确标注本机范围、首次观察时间与未知路线；受管连接独立展示。关闭侧栏会卸载列表，窗口隐藏后的刷新继续遵循原可见性控制。

网络页签也接入原侧栏排序和恢复。静态页签校验改为读取同一份页签目录，避免新增入口在恢复时被另一份名单遗漏。

## 还未完成什么

隐藏窗口测试两次申请沙箱外执行，自动权限审核均超时，没有获准启动。沙箱内执行在创建本机回环测试连接时返回 `listen EPERM 127.0.0.1`，尚未启动 Electron、采样或截图；临时 profile 已清理。继续真实窗口复核需要运行环境放行这次隔离测试。

全量验证被本轮未修改的 Code 模式三处类型错误挡住，涉及 `saveAll` 消息类型及缺失的 `PreloadApi.codeServer`。全仓门禁另有既有同步 I/O、定时器、React Compiler 与 Code 模式文案目录问题。未调整这些基线，也未修改其他会话的实现；详细结果见证据。

## 证据

以下材料记录源码差异、成功的构建与检查，以及未通过项目。构建通过证明资源可编译，不证明按钮已经在真实窗口完成交互验收。

- [验证记录](assets/2026-11-27-composer-network-controls/verification.json)
- [本轮源码差异](assets/2026-11-27-composer-network-controls/source.diff)
- [隐藏窗口启动结果](assets/2026-11-27-composer-network-controls/ui-result.json)
- [全量验证输出](assets/2026-11-27-composer-network-controls/verify-output.txt)
- [增量门禁摘要](assets/2026-11-27-composer-network-controls/gate-summary.txt)

## 自己复核

使用仓库的 Node 24 工具链；以下命令会创建隔离 profile、临时 Git 项目和本机测试连接。窗口保持隐藏，不访问真实模型；网络真实采样截图只筛选测试连接，代理与错误状态使用明确的测试数据。脚本退出时清理本次窗口、daemon 和临时 profile。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export ORCA_PNPM_GLOBAL_VIRTUAL_STORE=0
export PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false
node node_modules/electron-vite/bin/electron-vite.js build --mode e2e --outDir .dravion/composer-network/out
node node_modules/esbuild/bin/esbuild docs/reports/assets/2026-11-27-composer-network-controls/verify-ui.ts --bundle --platform=node --format=cjs --packages=external --outfile=.dravion/composer-network/verify-ui.cjs
node config/scripts/native-build/node-addons/ensure-native-runtime.mjs --runtime=electron
node .dravion/composer-network/verify-ui.cjs
```

成功标准是浅深色下权限按钮及模型图标可见、网络条目与筛选正确、未知值不被显示为零、错误恢复和关闭／隐藏停止刷新。核验脚本分为[窗口与模型控件](assets/2026-11-27-composer-network-controls/verify-ui.ts)及[网络交互](assets/2026-11-27-composer-network-controls/verify-network.ts)。尚未运行成功的步骤不登记为通过。

## 参考

本次对应 [R97](../requirements.md#r97) 和 [OT 完成记录](../milestones/OT-desktop.md#composer-network-controls-20261127)。沿用已有 Orca 组件和本仓库网络能力，没有导入新的外部依赖。

主要源码为 `src/renderer/src/components/native-chat/session/options/controls/NativeChatPermissionModePicker.tsx`、`NativeChatModelIcon.tsx`、`src/renderer/src/components/right-sidebar/network/NetworkPanel.tsx` 及 `src/renderer/src/components/settings/advanced/network/ManagedNetworkConnections.tsx`。
