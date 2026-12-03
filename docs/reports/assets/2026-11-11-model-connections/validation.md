# 模型连接与全链路验证记录

本轮安装版使用旧 Dravionbot 的连接、账号和模型目录。连接页只显示连接概况、客户端状态、最近调用状态和检测原因，不再要求用户在页面中重新填写 API 地址、协议、可执行文件或密钥。

## 自动验证

仓库总验证为 44 个测试文件、538 项测试，用时 14.50 秒，边界、许可、类型检查和测试全部通过。桌面工作区为 15 个测试文件、290 项测试通过。原生宿主测试为 RelayCore 759 项、79 个 suite，以及浏览器 6 项、2 个 suite，全部通过。

与最终安装包哈希相同的 release 包重新执行了两组包内 smoke：

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
DRAVION_SMOKE_BINARY='/Users/dragonfly/codeproject/Dravion/apps/desktop-client/release/mac-arm64/Dravion.app/Contents/MacOS/Dravion' \
  DRAVION_SMOKE_OUTPUT="$PWD/.build/model-connections-final-baseline" \
  node scripts/smoke-electron.mjs
DRAVION_SMOKE_BINARY='/Users/dragonfly/codeproject/Dravion/apps/desktop-client/release/mac-arm64/Dravion.app/Contents/MacOS/Dravion' \
  DRAVION_SMOKE_OUTPUT="$PWD/.build/model-connections-final-regression" \
  node scripts/smoke-electron.mjs --regression-fixes
```

基础 smoke 的 10 项检查通过，包括原生启动、两轮聊天、重载历史、浅深色、右侧浏览器、无渲染异常和隔离数据清理。连接页专项的 8 项检查通过，确认六张旧连接卡片存在，并且没有“添加连接”、API 协议或原始凭据表单。

结果原文见 [package-baseline.json](package-baseline.json)、[package-regression.json](package-regression.json)、[root-verify.log](root-verify.log) 和 [native-tests.log](native-tests.log)。

## 重启后的连接检查

连接检测结果已经写回旧连接记录并在应用重启后保留。最终显示 4 个客户端可用、2 个需处理、6 个旧配置：

| 连接 | 客户端状态 | 最近调用 | 检测结果 |
| --- | --- | --- | --- |
| Claude Code | 可用 | 成功 | `2.1.319`，已登录 |
| Codex | 可用 | 未调用 | Codex App 握手成功，命令行保底开启 |
| DeepSeek Harness | 可用 | 排队 | `0.2.2-rc.1`，安全启动器可执行 |
| WorkBuddy | 需处理 | 失败 | 缺少 macOS 辅助功能权限 |
| 豆包 | 需处理 | 未调用 | 缺少 macOS 辅助功能权限 |
| Codex 官方命令行 | 可用 | 失败 | 客户端和登录可用，最近真实调用仍返回 `401` |

机器可读结果见 [connection-results.json](connection-results.json)，界面见 [connections-final.png](connections-final.png)。

## 最终版真实回复

最终持久化构建 `20261111194300` 在 2026-11-11 19:46:22 发出消息序号 46：“请只回复：持久化版本连接正常”。19:47:32，消息序号 47 收到员工正文“持久化版本连接正常”。对应 assignment 为 `completed / idle / ended`，attempt 为一次，状态 `succeeded`。

Claude Code 在这条请求开始时输出过一条 `unrecognized_model` 进度诊断，但同一 attempt 随后报告模型 `claude-fable-5-2`、输入 13,287 tokens、输出 3,092 tokens，并完成正文回复。最终持久记录和界面均为成功，没有把中途诊断当作终态失败。

数据库摘录见 [message-flow.txt](message-flow.txt)，最终聊天界面见 [final-persistence-success.png](final-persistence-success.png)。

## 安装与清理

安装路径为 `/Applications/Dravion.app`，版本 `0.1.0`，构建号 `20261111194300`。`app.asar` 的 SHA-256 为 `a475a95aa5515518f10a97bb6af7b473525a13a4925b8a14952b5c7b0895ea90`，原生宿主为 `12718b8f2ecf26937bfa66a247b53be4663d419cd6ebf3ce44f28942571d20a7`。签名检查通过。

旧应用移至 `/Users/dragonfly/.Trash/Dravion-model-connections-persist-install-20261111-194405`，约 3.5 GB 的构建目录移至 `/Users/dragonfly/.Trash/Dravion-model-connections-build-artifacts-20261111-1951`，均可恢复。仓库内不再保留本轮 `release`、`.build`、`dist`、`resources` 或 SwiftPM 构建目录。

安装信息见 [installed-app.json](installed-app.json)。

## 仍需处理的外部条件

WorkBuddy 和豆包需要用户在 macOS“系统设置 → 隐私与安全性 → 辅助功能”中为 Dravion 授权，然后点击连接页的“重新检测”。Codex 官方命令行的自定义令牌需要更新。Claude Code 的客户端与登录可用，但上游账户验证、模型别名或 `429` 仍可能影响个别请求；界面会显示真实错误并允许重试。
