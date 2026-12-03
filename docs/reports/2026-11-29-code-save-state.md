# Code 连接与保存提示修复报告

日期：2026-11-29。范围：R97 的内嵌 Code、未保存状态和本机更新。

## 1. 一句话结论

连接与保存交互已修复，旧版已按用户授权结束。当前新版已经打开到 Code 页面，文件树、内嵌会话及工具按钮正常，未出现连接或未保存警告。保存与关闭流程已通过隔离验收。

## 2. 做完了什么

**连接含义与根因。** 连接指 Tavro 和内嵌编辑器之间的内部通信，不需要连接账号或配置网络。旧版桥被当作用户扩展，在某些未信任目录下无法激活。本包包含内置桥及旧副本迁移，保持工作区信任保护；状态读取失败不再暗示用户一定有文件未保存。

**明确要保存的文件。** 顶部显示未保存数量和文件名，悬停可查看列表，并提供“保存全部”。退出时列出具体文件，选择“继续编辑”或“保存全部并关闭”；列表最多展示十项，更多项目显示剩余数量。

**保存完成才关闭。** 复用编辑器原生保存，确认没有剩余编辑后才允许关闭。取消保存、写入失败或出现新编辑都会保留窗口。没有强行开启自动保存，也没有把未知状态当作零个未保存文件。

## 3. 没做完什么

**最新固定签名包的额外隐藏复测未启动。** 本轮保存修复包已完成全部隐藏验收；期间另一个会话安装了包含本次修复的固定签名包。对这个替换包的额外隐藏重跑被自动权限审核连续两次超时阻止，命令没有执行，超时不代表检测到安全问题。

已改用实际可见窗口验收和包内只读核对：Code 控件正常启用、Restricted Mode 保留、错误条不再出现，桥实现及清单与已验收包完全一致；未在用户项目中制造编辑。本轮不再次请求相同授权，也不将这组替代证据表述为最新包的完整隐藏保存复测。[核对与边界](assets/2026-11-29-code-save-state/current-package-check.json)

## 4. 证据

### 自动测试与构建

扩展专项 8 项、定向 16 项通过。完整 verify 覆盖 292 个测试文件、1,579 项测试，以及四工程类型、导入边界和原生运行环境，耗时 234.460 秒；各测试批次硬超时 60 秒。Electron、Web、独立 arm64 打包、PTY 自检和本机签名检查通过。

- [扩展专项](assets/2026-11-29-code-save-state/verification/extension-tests.txt)、[定向测试](assets/2026-11-29-code-save-state/verification/targeted-confirmed.txt)、[完整回归](assets/2026-11-29-code-save-state/verification/migration-final/result.json)。
- [桌面构建](assets/2026-11-29-code-save-state/verification/build-electron.result.json)、[Web 构建](assets/2026-11-29-code-save-state/verification/build-web.result.json)、[打包结果](assets/2026-11-29-code-save-state/verification/package.result.json)。

早期沙箱权限、测试环境、参数、类型与格式失败均保留在同一证据目录；修正后的最终回执如上，没有删除失败来伪造通过。

### 包内真实流程

隐藏窗口使用实际 Code runtime、临时 HOME 和合成文件，证明文件列表、取消关闭保留编辑、真实写盘、断线重连及保存后关闭。没有向模型发送请求，也不证明用户实际账号启动成功。测试结束后的已观察进程均已清理，详见[包内回执](assets/2026-11-29-code-save-state/packaged-final/result.json)。

退出确认现在列出要保存的文件。下图来自包内真实隐藏窗口，固定视口 1440×960。

![退出确认显示具体未保存文件](assets/2026-11-29-code-save-state/packaged-final/named-unsaved-files.png)

重新加载编辑器后恢复连接，保存状态为干净，错误条消失。

![真实重连后的 Code 页面](assets/2026-11-29-code-save-state/packaged-final/reconnected-clean.png)

### 本机安装

本轮首先安装 `/Applications/Tavro.app`，版本 `1.4.214-local.20261129.code-save-state`，ASAR SHA256 为 `1ef16a210f378c39dc2618a8defd46bdd9d58879a4225406280319f994d547fe`。旧 Dravion 的强制退出经过用户明确授权；上一安装包已备份，安装步骤没有改写用户资料。

随后[固定签名任务](2026-11-29-code-resize-stable-signing.md)替换为 `1.4.214-local.1795956643420.c276d0b22a8a`，当前 ASAR SHA256 为 `5bb6fb3b4a3e09e3010ff383b9d5c658b5911bb3ef38db52eb5f3079ee1864a2`。本轮保留该较新安装，未用旧包覆盖；用户完成钥匙串处理后，已进入日常项目的 Code 页面。[安装及运行回执](assets/2026-11-29-code-save-state/installation.json)

下图来自当前真实用户窗口，不是隐藏测试。未编辑项目文件，也未发送聊天消息。

![当前安装版 Code 已连接](assets/2026-11-29-code-save-state/installed-code-ready.jpg)

## 6. 怎么自己复核

主窗口出现后，进入 Code 并打开项目。无编辑时应正常退出；编辑一个测试文件后，顶部应显示文件名，关闭时选择“继续编辑”应保留草稿，选择“保存全部并关闭”应先写入文件再关闭。

自动复核需在 macOS 上使用本仓库已安装的 Node、pnpm、Electron 和 Code runtime。以下命令运行已有夹具，使用临时资料，不改动日常项目；输出写到新的复核目录。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
node --test scripts/code-workbench/extension-bridge.test.mjs
pnpm exec tsx docs/reports/assets/2026-11-29-code-save-state/verify-workbench.mts /Applications/Tavro.app .dravion/code-save-state/recheck --home-root
```

## 7. 参考

源码与复核记录均保存在仓库中，报告不依赖可清理的构建目录。

- [R97 需求](../requirements.md#r97-code-save-state-20261129)、[OT 完成记录](../milestones/OT-desktop.md#code-save-state-20261129)、[来源登记](../source-provenance.md#code-save-state-20261129)。
- [本轮源码差异](assets/2026-11-29-code-save-state/source-changes.diff)、[最终审查与指纹](assets/2026-11-29-code-save-state/final-audit.json)、[此前内置桥根因](2026-11-29-code-bridge-builtin.md)。

工作保留在现有 `desktop/scheduler-visuals` 分支，未提交、推送或改动 Git 暂存区；其他会话的已有改动保留。
