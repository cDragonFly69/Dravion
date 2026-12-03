# WorkBuddy 与豆包接入报告

日期：2026-11-28。范围：R97 追加执行接入、ADR-078 和 OT 阶段。

## 1. 一句话结论

WorkBuddy 和豆包已接入当前原生聊天及 Bots，独立 App 已完成本机打包、签名和隐藏窗口验收。两个入口可选、可保存，各自独立模型调用已通过；豆包长消息回执问题已修复并通过原生测试。修复后的完整输入框实发仍被权限审核超时阻断，不能宣称整条回复保存链路已经通过。

## 2. 做完了什么

**WorkBuddy 使用已登录的官方客户端。** Dravion 找到本机 WorkBuddy 安装及其内置 CLI，启动独立 ACP 进程，并将项目目录与账户绑定到该会话。模型菜单读取实际目录，本机返回 17 个模型。选择属于 WorkBuddy 的客户端模型权益，普通登录不会被转换成通用 API Key，单独 API 套餐也没有被伪装为已购买。

独立进程解决了原有 HTTP Gateway 沿用启动目录、忽略新会话 cwd 的问题。保持客户端原生加密引导，版本检查不触发登录引导。认证、额度和内部错误各自显示诊断，不将内部异常统一解释成需要登录。实现位于 `src/main/workbuddy/` 与现有 ACP 启动、结束处理模块。

**豆包作为文本聊天来源。** 当前 macOS 客户端通过既有辅助功能桥接入 stdio ACP。第一次发送前，Dravion 请求确认绑定当前豆包对话；以后核对对话与消息归属。菜单显示“豆包 · 客户端当前模型”，具体型号在豆包客户端选择，不声称支持项目文件、MCP 或编程工具。

发送前先保存待确认记录，多个 Dravion 会话不能同时控制同一豆包客户端。未知发送结果保留记录且不自动重发；`/recover` 只读取原回复，`/release` 需要确认原调用结束。停止必须取得原生回执，关闭绑定／恢复确认框也不会让锁一直占用。实现位于 `src/main/doubao/`、共享模型目录及 `native/doubao-macos/`。

完整 Bot 验收发现，豆包会隐藏用户正文中成对的单反引号。约 3 万字符的提示中有 147 处行内代码，显示后少了 294 个反引号，其余正文一致，因此旧逻辑未能确认已发送的消息。现在仅兼容这种已证实的显示转换，保留正文、草稿、对话和新增用户消息计数检查；转义、未闭合标记、代码围栏与其他标点不做宽松删除。Swift 编译和原生解析回归通过，修复后完整链路仍需实发复核。

**入口使用当前界面和保存流程。** 两项都在原生 Agent 菜单、Bot 设置、会话标签和品牌图标目录注册。切换 Agent 沿用原确认框，重新创建相应主聊天；reload 后保持选择。两项均只提供聊天入口，不显示无法运行的伪终端命令。桌面与移动端共用品牌资源。

## 3. 尚未通过的部分

**Dravion 输入框完整往返。** 修复前已实际从 Dravion 向豆包发送，客户端也返回正确字符，但回执因上述格式差异失败，所以 Dravion 当时没有保存成功回复。用户随后再次明确允许最终验收；修复后的源码窗口请求连续两次审核超时。实际包的无消息验收通过后，又提交了实际包的最终实发请求，也连续两次超时，命令均未启动。授权已经具备，尚缺实际运行证据，不能将独立 ACP 成功或解析测试通过替代该项验收。

**平台边界。** 本机 macOS Apple Silicon 是本轮实际执行平台。豆包需要解锁桌面、辅助功能权限、保持指定聊天窗口可读取；Windows／Linux 明确不启用豆包桌面桥。WorkBuddy 的其他平台路径有实现，但没有实机验证，不能宣称所有平台已可用。

**发行范围。** 本机 Apple Silicon 独立 App 已打包并通过深度签名检查，版本为 `1.4.214-local.20261128.workbuddy-doubao`，保存在 `.dravion/workbuddy-doubao/package-final/mac-arm64/Dravion.app`。使用本机临时签名，未公证、未发布、未替换 `/Applications` 中的安装版。Windows／Linux 与其他 macOS 机器未做实机验收。

## 4. 证据

以下证据只保留合成验收信息，不含用户凭据或原有对话正文。隐藏截图来自实际 Electron 渲染，证明菜单、选择和保存；独立 ACP 回执证明客户端执行，二者范围分别列出。实际 App 截图为最终打包版本，完整测试资料与进程均已清理。

| 检查                 | 结果与证据                                                                                                                                                                                                                                                                                                                                                    |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WorkBuddy 模型调用   | CLI 2.176.0，实际模型 hy4std，测试字符匹配，正常退出；[调用回执](assets/2026-11-28-workbuddy-doubao-integration/workbuddy-isolated-acp.json)                                                                                                                                                                                                                  |
| WorkBuddy 生命周期   | 输出过程中取消得到 cancelled；新进程 load 后续问恢复合成上下文；19.182 秒，0 工具；[生命周期](assets/2026-11-28-workbuddy-doubao-integration/workbuddy-isolated-lifecycle.json)                                                                                                                                                                               |
| WorkBuddy 版本与加密 | 版本快路径和加密拒绝降级证据；[版本](assets/2026-11-28-workbuddy-doubao-integration/workbuddy-version-fast-path.json)、[加密边界](assets/2026-11-28-workbuddy-doubao-integration/workbuddy-encryption-boundary.json)                                                                                                                                          |
| 豆包实际 ACP         | 确认测试对话后发送，原生助手回复字符精确匹配；11.401 秒，load 成功、pending 清除、退出码 0；[回执](assets/2026-11-28-workbuddy-doubao-integration/doubao-live-roundtrip.json)                                                                                                                                                                                 |
| 隐藏菜单与持久化     | 1440×900，两个 Agent 可见、切换保存、创建新会话、reload 恢复，页面错误为空，临时资料清理；[回执](assets/2026-11-28-workbuddy-doubao-integration/ui-result.json)                                                                                                                                                                                               |
| 定向状态与安全测试   | 3 文件、12 项通过，涵盖未知发送不重发、对话归属、跨进程互斥、取消回执、确认中取消、原生错误分类和脱敏；[测试输出](assets/2026-11-28-workbuddy-doubao-integration/targeted-tests-final.txt)                                                                                                                                                                    |
| 仓库 verify          | 四工程类型、导入边界和 241 文件／1,390 项通过；每个测试进程 60 秒硬超时；[摘要](assets/2026-11-28-workbuddy-doubao-integration/verification-summary.json)                                                                                                                                                                                                     |
| 豆包长消息回执修复   | 只读核对原文与 AX 显示，确认只少了行内代码反引号；原生解析回归通过，修复后实发被审核超时阻断；[差异统计](assets/2026-11-28-workbuddy-doubao-integration/doubao-markdown-audit.json)、[解析回归](assets/2026-11-28-workbuddy-doubao-integration/native-parser-final.txt)、[状态](assets/2026-11-28-workbuddy-doubao-integration/receipt-fix-verification.json) |

独立 App 的[打包与签名检查](assets/2026-11-28-workbuddy-doubao-integration/package-verification.json)通过，包括名称、图标、深度签名、双架构豆包桥解析自检、包内 ACP 入口启动和源码／许可证逐字节核对。[实际包隐藏窗口](assets/2026-11-28-workbuddy-doubao-integration/packaged-ui-result.json)通过菜单、切换、保存和重载，页面错误为零，实际发送消息数为零，进程已退出、临时资料已删除。

首次实际打包发现网页客户端清单缺失，重新执行既有 `build:web-from-renderer` 后资源检查通过。默认开发证书签名达到 600 秒时限，随后改用本机临时签名及 `timestamp=none` 完整重跑，打包退出码为 0；没有跳过资源、终端或签名检查。[打包摘要](assets/2026-11-28-workbuddy-doubao-integration/package-build-summary.json)

第一次沙箱内 `verify` 因 `listen EPERM: operation not permitted 127.0.0.1` 失败；允许本机端口后完整重跑通过。隐藏测试中完全隔离 HOME 会使 WorkBuddy 找不到原客户端身份；最终测试仅为该子进程保留原系统身份，WorkBuddy 配置和 Dravion profile 仍位于临时目录，没有复制登录文件。

完整桌面资源构建已通过，移动端入口 11,538,505 字节，低于既有 11,550,720 字节预算。[构建摘要](assets/2026-11-28-workbuddy-doubao-integration/desktop-build-summary.txt)保留构建指纹。最后的类型检查、定向测试、Zod 延迟 schema 检查、翻译覆盖及目录检查通过。

仓库增量 gate 扫描了 79,269 个已有变化，54 项检查中有 26 项失败，涉及迁移旧路径、历史 baseline、命令参数长度及测试超时；本轮发现的 eager schema 和未翻译标签已修复并单独重验，未宣称整个增量 gate 通过。[失败摘要](assets/2026-11-28-workbuddy-doubao-integration/changed-gate-summary.json)

![实际 App 中的 WorkBuddy 模型选择](assets/2026-11-28-workbuddy-doubao-integration/packaged-agent-picker-dark.png)

![实际 App 中的豆包 Bot 选择已保存](assets/2026-11-28-workbuddy-doubao-integration/packaged-doubao-bot-dark.png)

## 6. 如何复核

先安装并登录 WorkBuddy；豆包另外需要打开测试对话并允许辅助功能。下面命令从当前仓库执行，使用已准备的本机工具链。两个真实调用命令会消费客户端模型用量；UI 默认只检查菜单，加 `--live` 才发送消息。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export ORCA_PNPM_GLOBAL_VIRTUAL_STORE=0
export PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false
export ORCA_BACKGROUND_LAUNCH=1
timeout 60 pnpm test src/main/doubao/doubao-turn.test.ts src/main/doubao/doubao-acp-cancellation.test.ts src/main/workbuddy/workbuddy-dialect.test.ts --maxWorkers=2
pnpm run build:electron-vite
python3 docs/reports/assets/2026-11-28-workbuddy-doubao-integration/verify-doubao.py
node --import tsx docs/reports/assets/2026-11-28-workbuddy-doubao-integration/verify-ui.ts
```

核对已生成的本机 App 可执行下面两条命令。第二条默认不发送消息；追加 `--live` 才会在两个测试对话各发送一条新验收字符，需要豆包测试对话保持打开、系统允许辅助功能，并允许运行本机隐藏窗口。

```sh
python3 docs/reports/assets/2026-11-28-workbuddy-doubao-integration/verify-package.py "$PWD/.dravion/workbuddy-doubao/package-final/mac-arm64/Dravion.app"
node --import tsx docs/reports/assets/2026-11-28-workbuddy-doubao-integration/verify-ui.ts --app "$PWD/.dravion/workbuddy-doubao/package-final/mac-arm64/Dravion.app"
```

## 7. 参考

这次实现继续以当前 Orca runtime 和原生 Bots 为权威，来源与许可单独登记。当前工作分支为 `desktop/scheduler-visuals`，没有提交、推送或清理其他会话改动。

- [需求 R97](../requirements.md#workbuddy-doubao-20261128)与[OT 完成记录](../milestones/OT-desktop.md#workbuddy-doubao-20261128)。
- [ADR-078](../decisions.md#adr-078)与[来源、许可证登记](../source-provenance.md#workbuddy-doubao-20261128)。
- [早期只读研究](../research/2026-11-28-workbuddy-bots-integration.md)保留为接入前的历史状态。
