# Codex 重连超时诊断

日期：2026-11-28。范围：R97 原生 Codex 会话的超时与模型元数据警告。

## 1. 一句话结论

截图中的请求最终成功，长时间等待主要发生在 WebSocket 超时重试阶段。CLI 在约 116 秒后切换到 HTTPS，随后约 12 秒收到回答，总耗时约 129 秒。模型目录缺失警告是另一个配置问题，不能据此判断模型不存在或额度不足。

## 2. 查明了什么

**传输重试耗时。** 截图对应回合的原始 Codex 记录与 Dravion 会话数据库均记录了成功结束。中间明确出现 WebSocket 转 HTTPS 的通知；切换前占总时长的约 89.9%。以下时间采用 Asia/Shanghai，均为 2026-11-28。

| 时间         | 记录到的事件                        | 相对回合开始          |
| ------------ | ----------------------------------- | --------------------- |
| 23:34:36.016 | 回合开始                            | 0 秒                  |
| 23:35:25.770 | Reconnecting 2/5，request timed out | 49.754 秒             |
| 23:35:41.155 | Reconnecting 3/5，request timed out | 65.139 秒             |
| 23:35:57.011 | Reconnecting 4/5，request timed out | 80.995 秒             |
| 23:36:13.681 | Reconnecting 5/5，request timed out | 97.665 秒             |
| 23:36:32.205 | WebSocket 转 HTTPS                  | 116.189 秒            |
| 23:36:44.127 | 收到非空 assistant 回答             | 128.111 秒            |
| 23:36:45.304 | 回合 completed / success            | 上报总耗时 129.287 秒 |

第一条可恢复的重连通知是 2/5；这里没有补造未记录的 1/5。原始 rollout 上报首 token 为 128.114 秒，与 Dravion 收到正文的时间相差 3 毫秒。切换前也包含启动准备时间，不能把全部 116 秒解释为纯网络握手耗时。

**模型目录不匹配。** 该回合实际选择 `gpt-6.1-sol / low`。全局配置通过 `model_catalog_json` 指向 `cc-switch-model-catalog.json`，该文件仅列出 `gpt-6.2-astra` 与 `gpt-6-astra`。普通模型缓存包含 `gpt-6.1-sol`，但当前显式目录不包含它，符合截图中的元数据回退警告。

**旧会话保留来源。** 这条会话的持久化 provider 是 `openai`，没有显式 CC Switch 路由绑定；全局配置的 provider 已是 `custom`。现有恢复逻辑在没有显式来源覆盖时保留旧会话 provider。因此不能把全局配置中的自定义 API 地址直接当成本回合的实际目标地址。

**运行时确有区别。** 进程检查确认 Dravion 启动的是 Homebrew 安装的 Codex CLI 0.172.0；桌面 App 自带的是 0.171.0-alpha.13.2。版本不同是事实，现有证据不能据此认定版本缺陷。Dravion 的本轮持久化结果表明模型在传输回退后能够回答。

## 3. 诊断边界与修复方向

本次完成原因排查，产品传输策略尚未修改。恢复行为、原始成功记录和目录内容已足以解释截图；没有追加真实模型调用，也没有更改账号、模型或全局配置。

日志只有超时与协议切换，没有 HTTP 状态码和握手细节；Codex 的本机日志库当时没有可查询日志。因此还不能区分代理、网络中间设备、TLS／握手或上游服务问题，也不能确认具体请求 URL。若继续修复，应对同一账号、同一模型执行隔离的 WebSocket／HTTPS 对照，并记录握手结果。

优先验证 Dravion 会话范围内的显式 HTTPS 传输设置，避免每次新进程重复等待 WebSocket 超时；同时让原生来源使用与其匹配的模型元数据。应保留用户选择的模型与思考等级，不靠换模型或增加超时掩盖问题。修复后的耗时仍需真实调用验证，不能将本次 HTTPS 阶段的 12 秒当作性能承诺。

## 4. 证据

证据只保存从本机记录提取的诊断字段，不复制原始日志、认证文件、数据库、消息正文或截图中的个人目录。结果证明的是这一个已完成回合，不代表其他渠道持续可用。

| 文件                                                                                                                                                                 | 证明的内容                                                           |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| [诊断数据](assets/2026-11-28-codex-websocket-timeout/diagnosis.json)                                                                                                 | 两份持久化记录的耗时、重试顺序、传输切换、成功状态及模型目录差异     |
| [只读提取脚本](assets/2026-11-28-codex-websocket-timeout/inspect-session.py)                                                                                         | 参数化复核入口；数据库使用 mode=ro 与 query_only，输出使用字段白名单 |
| [运行时观察](assets/2026-11-28-codex-websocket-timeout/runtime-inspection.json)                                                                                      | 本轮 ps 与 --version 观察到的两套 CLI 路径、版本和配置覆盖状态       |
| [复核结果](assets/2026-11-28-codex-websocket-timeout/verification.json)                                                                                              | 脚本再次读取与存档一致，两份记录耗时一致，原 Git 索引未变            |
| [增量检查](assets/2026-11-28-codex-websocket-timeout/changed-gate-final.txt)／[既有格式问题](assets/2026-11-28-codex-websocket-timeout/existing-format-finding.json) | 本次交付文件的隔离检查；OT 阶段文档在本次修改前已无法通过格式检查    |

本次未修改产品代码，未运行应用 UI 或构建验收；仅执行诊断脚本与交付文件检查，不把它们称为产品修复测试。

增量检查使用临时 Git 元数据限定本次文件，真实索引未变。changed-code quality 通过；OT 阶段文档的既有格式问题仍使门禁未全部通过，其修改前原文单独检查也失败。保留已有文档内容，未为此次诊断重排其他任务的记录。

## 5. 用户怎么自行复核

在这台机器上使用 Python 3.11 或更新版本，保留原会话数据库与对应 rollout 后运行以下命令。命令只读原始资料，在终端打印诊断字段；后续配置变化会反映在新输出中。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-28-codex-websocket-timeout/inspect-session.py \
  --thread 01a21a8f-4a4a-7b50-89bb-c1696ea27f8e \
  --turn 01a222cb-42e5-78d2-95f3-17a321b49d7a \
  --orca-data '/Users/dragonfly/Library/Application Support/orca' \
  --codex-home /Users/dragonfly/.codex
```

## 6. 参考

来源恢复逻辑位于 `src/main/codex/structured/launch/codex-structured-launch-resolution.ts` 和 `src/main/codex/structured/threads/codex-structured-thread-open.ts`。需求与阶段记录见 [R97](../requirements.md#r97) 和 [OT 完成记录](../milestones/OT-desktop.md#codex-websocket-timeout-20261128)。

官方配置参考 `https://developers.openai.com/codex/config-reference/` 将 `model_catalog_json` 定义为启动时载入的模型目录，并提供 `model_providers.<id>.supports_websockets` 传输能力配置。本报告关于这次等待和成功的结论来自本机记录，未由通用文档替代实测。
