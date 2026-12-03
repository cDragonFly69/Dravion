# DSH Mac 桌面接入报告

日期：2026-11-15。范围：R96，DSH0／DSH1 的 Mac 桌面接入子项，以及 DSH5 的单平台打包子项。

## 1. 一句话结论

本批 Mac 桌面已经能选择应用自带的 DSH，完成聊天、工具调用、用量记录、实际停止和重启续聊。打包版在仓库外副本通过了真实 DSH 与 GUI 验证，模型使用 localhost 合成服务。旧数据完整迁移、日常模型账号、服务器和其他平台仍未验收，全仓检查也尚未取得完整通过结果。

## 2. 做完了什么

**独立模型连接。** 可以在“Dravion 功能 > 模型与连接”添加、编辑本地 DSH，再在输入框的 DSH 菜单选定连接和模型，点击“应用选择”。连接保存明确的协议、地址、模型 ID 和凭据引用；当前只支持需要认证的连接与默认思考等级。入口是 [LocalDSHConnection.tsx](../../apps/desktop-client/renderer/LocalDSHConnection.tsx)。

**真实执行和工具过程。** 前端请求经过原生宿主调用包内 DSH，正文、Swift MCP 工具过程和 Token 用量进入原会话。任务和分工仍由 Workforce 保存，DSH 只负责执行会话与回执。接线见 [LocalDSH.swift](../../platforms/desktop/Sources/RelayCore/LocalDSH.swift)和[桌面桥](../../apps/runtime-host/dsh/desktop-bridge.mjs)。

**停止和续聊。** 私人 Bot 的本地 DSH 会话不再被每轮清空，重启宿主后仍能带上原上下文。停止等实际结束后才确认，旧取消请求不能停止新一轮；401、撤权和文件工具失败有独立证据。未知执行继续保留保护，相关修复在 [WorkforceHost.swift](../../platforms/desktop/Sources/RelayCore/Workforce/WorkforceHost.swift)。

**随包运行。** 生产包携带固定 DSH、Node 和完整依赖，不依赖本机安装的 DSH。打包复用上游部署、链接实体化、去重与依赖检查，修正了许可文件名和 SDK peer dependencies 缺失问题。Node 的实验性功能提示不再进入正常聊天。入口是[生产资源脚本](../../apps/desktop-client/scripts/prepare-dsh-sidecar.mjs)。

## 3. 没做完什么

**完整业务迁移与协作。** 本批仍使用现有 Workforce 业务权威，没有实施旧业务库迁移、新旧写入者切换、十五域功能保留矩阵、三类 Agent 共用契约及 DSH3 长期协作。它们需要独立迁移样例、回滚和功能回归，继续按已批准的 DSH 阶段执行，本地实施无需重新确认范围。

**日常模型与质量对照。** 此次没有使用付费账号或日常密钥，不能据合成服务宣布任意模型协议兼容、质量通过或推理提速。对应实测需要已授权的服务地址、精确模型 ID 和本机安全保存的凭据；当前证据只证明运行链路。

**服务器和其他平台。** 本批没有服务器部署与配对输入，也没有 Windows／Linux 的本轮安装和实机记录。个人实例需要选定服务器及配对设备；其他平台需要在对应机器验证。Mac 包采用 Apple Development 签名且没有公证，当前属于本机验收产物。

**全仓检查。** `npm run verify` 的边界、许可、架构、脚本测试和根 TypeScript 检查完成；全量 Vitest 在 Temporal 测试期间达到 60 秒进程组上限，被 SIGKILL，退出码为 -9。仍需排查全量测试耗时并取得完整结果，不能把本批专项通过写成全仓通过。

**原前端接口。** GUI 保留了 25 条控制台错误，来自 `/api/inbox`、`/api/app-triggers`、`/api/limit-resets`、`/api/presence/active`、`/api/attachment-storage` 的 501。它们尚未适配到现有宿主，须纳入 DSH2 功能矩阵；没有未捕获的 renderer 异常不代表全部 HTTP 请求成功。无需额外运行输入即可继续这部分适配。

## 4. 证据

本节保存最终源码、仓库外产物和真实 GUI 的永久证据。每项结果按实际验证范围记录，完整命令与指纹可以从链接复核。

### 测试

所有后端测试进程组都保留 60 秒硬限。下面列的是各组的单次结果与证明范围，重复复核不累计成新增覆盖。

| 范围 | 实际结果 | 永久记录 |
| --- | --- | --- |
| 固定源码与运行时 | 21,630 个原始文件／链接校验通过；62 项 Node、4 项 Python 测试通过，步骤合计 25.946 秒 | [运行时验证](assets/2026-11-15-dsh-desktop-integration/runtime-final/verification.json) |
| 原生及前端契约 | 25 项 Swift、217 项桌面 TypeScript 测试通过；最新源码先重新编译 | [桌面验证](assets/2026-11-15-dsh-desktop-integration/desktop-final/verification.json)、[原生测试构建](assets/2026-11-15-dsh-desktop-integration/native-tests-build-final/result.json) |
| 仓库外真实调用 | 8 项 DSH 桥测试、3 项 HTTP／Swift 宿主集成通过，含重启、取消、撤权、只读和认证失败 | [桥接原始输出](assets/2026-11-15-dsh-desktop-integration/desktop-final/desktop-bridge-integration.txt)、[宿主原始输出](assets/2026-11-15-dsh-desktop-integration/desktop-final/real-desktop-dsh.txt) |
| 产品 GUI | 创建和编辑连接、选择模型、两轮重载、停止后继续、401 保留通过；21.715 秒正常退出并清理 fixture | [GUI 结果](assets/2026-11-15-dsh-desktop-integration/gui-verified/result.json)、[调用事实](assets/2026-11-15-dsh-desktop-integration/gui-verified/dsh-gui-evidence.json) |
| 静态检查 | 桌面 TypeScript、GUI 脚本语法和架构 inventory 检查通过 | [检查记录](assets/2026-11-15-dsh-desktop-integration/static-verified/verification.json) |
| 全仓与原前端限制 | 全仓进程组超时；GUI 的五类 501 原样保留 | [全仓结果](assets/2026-11-15-dsh-desktop-integration/repository-complete/verification.json)、[renderer 诊断](assets/2026-11-15-dsh-desktop-integration/gui-verified/renderer-diagnostics.json) |

GUI 五轮最终为三次完成、一次确认取消、一次认证失败，共六次合成模型请求；第二轮的真实请求包含第一轮上下文。认证失败没有自动重放，用量带同一 attempt 身份。完整命令、代码 hash 和验收编号对应关系见阶段完成记录。

### 构建

最终 [Dravion.app](../../apps/desktop-client/release/mac-arm64/Dravion.app) 为 Mac arm64，版本 0.1.0，构建号 20261115021518。`npm run package:mac` 退出 0，耗时 319.198 秒，原生宿主、Widget、资源和签名检查通过；[构建记录](assets/2026-11-15-dsh-desktop-integration/mac-package-final/result.json)与[原始输出](assets/2026-11-15-dsh-desktop-integration/mac-package-final/build.txt)已归档。

DSH 固定为 0.2.2-rc.3、commit `39163dd30f703a79079e2d2446545cff3c453738`。Node 24.21.0 的官方归档按上游锁文件核对 SHA-256，包内布局为 `deployed-runtime`。原 `LICENSE`、`THIRD_PARTY_NOTICES.md` 和 Node 许可随资源保存，见[生产 manifest](assets/2026-11-15-dsh-desktop-integration/mac-package-final/dravion-dsh.json)。

整个 App 复制到仓库外临时目录后再次通过严格签名校验，五个关键文件的 SHA-256 与原包一致；后续 GUI 和集成实际使用该副本。永久[副本核对记录](assets/2026-11-15-dsh-desktop-integration/mac-package-final/relocated-app.json)和[最终输入与清理记录](assets/2026-11-15-dsh-desktop-integration/final-validation.json)保留证明。App 二进制属于可清理的构建产物，验收截图、结果及 hash 留在本报告 assets 中。

### 截图

以下来自最终打包 App 的真实 Electron 窗口，调用真实 DSH 和 Swift MCP，模型为合成服务。它们证明交互与显示，不证明付费模型质量或完整旧数据迁移。

浅色工具过程显示本轮目录查询的实际输入与完成结果。

![浅色 DSH 工具过程](assets/2026-11-15-dsh-desktop-integration/gui-verified/dsh-tool-trace-light.png)

深色会话显示确认停止后的后续回复。

![深色停止后继续](assets/2026-11-15-dsh-desktop-integration/gui-verified/dsh-chat-dark.png)

连接创建、模型选择和认证错误另有[浅色连接](assets/2026-11-15-dsh-desktop-integration/gui-verified/dsh-connection-light.png)、[深色连接](assets/2026-11-15-dsh-desktop-integration/gui-verified/dsh-connection-dark.png)、[模型菜单](assets/2026-11-15-dsh-desktop-integration/gui-verified/dsh-model-selection.png)、[两轮聊天](assets/2026-11-15-dsh-desktop-integration/gui-verified/dsh-chat-light.png)、[停止确认](assets/2026-11-15-dsh-desktop-integration/gui-verified/dsh-stop-confirmed.png)和[401 错误](assets/2026-11-15-dsh-desktop-integration/gui-verified/dsh-auth-error.png)截图。

## 6. 怎么自己复核

前置条件是 Mac arm64、已配置的 Xcode 开发工具、Node.js ≥ 24.9.0、Python 3.12，以及仓库和桌面端已安装的固定依赖。以下命令复核现有产物，使用独立 fixture 和公开测试密钥，不需要模型账号；证据目录每次新建。首次从源码构建 DSH 的依赖入口见 [runtime README](../../apps/runtime-host/dsh/README.md)。

```sh
cd /Users/dragonfly/codeproject/Dravion
dsh_review_dir="$(mktemp -d "${TMPDIR:-/tmp}/dravion-dsh-review.XXXXXX")"
dsh_review_app="/Users/dragonfly/codeproject/Dravion/apps/desktop-client/release/mac-arm64/Dravion.app"

npm run runtime:verify -- --evidence-dir "$dsh_review_dir/runtime"
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer \
  node apps/desktop-client/scripts/build-native.mjs --debug --tests
python3 scripts/verify-dsh-desktop.py --suite all \
  --evidence-dir "$dsh_review_dir/desktop" \
  --dsh-package "$dsh_review_app/Contents/Resources/dravion/sidecars/dsh" \
  --native-binary-dir "$dsh_review_app/Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS"

cd apps/desktop-client
DRAVION_SMOKE_BINARY="$dsh_review_app/Contents/MacOS/Dravion" \
DRAVION_SMOKE_OUTPUT="$dsh_review_dir/gui" \
  node scripts/smoke-electron.mjs --local-dsh
```

如需重新生成 App，在 `apps/desktop-client` 执行 `npm run package:mac`。实际连接入口是“Dravion 功能 > 模型与连接 > 添加本地 DSH”；服务地址、精确模型和凭据必须来自你准备使用的兼容服务。保存后在输入框选择连接、模型并点击“应用选择”。

## 7. 参考

本报告对应的完整原始证据与剩余退出条件写入阶段完成记录。源码来源沿用固定提交，未修改上游原始源码。

- [DSH 阶段与 2026-11-15 完成记录](../milestones/DSH-local-first.md)
- [R96 需求](../requirements.md)与[ADR-070](../decisions.md)
- [源码来源登记](../source-provenance.md)与[运行接口说明](../../apps/runtime-host/dsh/README.md)
- [首批独立运行底座报告](2026-11-14-dsh-local-first-start.md)

工作留在已有分支 `desktop/scheduler-visuals`，未提交或推送。本批生成验收 App，没有替换已安装 App；日常数据与凭据没有用于验收。
