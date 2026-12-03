# 新版 Bots 模型配置、工作时间与 WorkBuddy 研究报告

日期：2026-11-28。范围：R97 的 Bots 增量需求及 ADR-078。

## 1. 一句话结论

新版 Bots 已支持独立选择兼容的智能体、模型来源和工作时间，并通过源码构建及隐藏窗口验证。WorkBuddy 的额度查询逻辑可以复用，但额度查询凭证不能直接用于模型推理，本轮没有把 WorkBuddy 接成可执行来源。改动已在新源码中，尚未打包替换系统安装版。

## 2. 做完了什么

**每个 Bot 有自己的模型配置。** 本机 Claude、Codex 复用现有三列选择器，可保存 CC Switch 来源、模型和推理强度；其他智能体继续使用原生模型选项。保存的是来源标识与选项，不是 API 密钥。新会话在第一条消息前保存完整路由，切换来源后不会误用旧的空会话。

模型能力仍受所选智能体和接口约束，例如 Codex API 来源需要兼容 Responses 协议。显式配置失效时会报错，不会偷偷改用默认模型。主要实现见 `src/shared/bots/bot-launch.ts`、`src/renderer/src/components/bots/BotApiModelPicker.tsx` 和 `src/main/bots/bot-chat-session.ts`。

**Bot 可以按工作时间运行。** 设置中可以选择时区、星期、一天多个时段及跨午夜时段，例如周一 22:00 到周二 02:00；也可以保持全天可用。后台巡检、记忆整理、邮件、群聊和自动化共用同一时段判断。手动聊天及 Run now 豁免工作时段，暂停和配置异常仍会阻止执行。

下班期间的后台任务保持待执行，上班后沿用原任务与 operationId 恢复。任务没有实际交接前，不会提前记录已开始，也不会重复发布群消息。实现复用现有分钟调度，没有新增轮询器，核心位于 `src/shared/bots/bot-work-hours.ts` 和 `src/main/automations/bot-automation-work-hours.ts`。

**损坏配置可见、可修复。** 读取到无法解析的模型或工作时间时，保留 Bot 身份、暂停执行并显示问题。修复对应配置后可以重新启用；重启不会抹掉错误标记，也不会自动恢复运行。见 `src/shared/bots/bot-configuration.ts`。

**来源读取不阻塞主线程。** Bot 创建会话时的 CC Switch 路由绑定复用已有 SQLite worker 和请求队列，支持超时、队列上限及空闲退出。失败会终止创建，不回退到主线程同步读取。见 `src/main/cc-switch/cc-switch-route-worker-client.ts`。

**WorkBuddy 的接入边界已查清。** CC Switch 通过本地 WBIPC 查询计费信息，旧 Dravion 已有 Node 协议实现和测试，可作为迁移来源。它返回的握手 ticket 不是推理 API Key；官方文档也区分 WorkBuddy 登录、内置模型权益和独立 API 套餐。完整源码版本与依据见[研究记录](../research/2026-11-28-workbuddy-bots-integration.md)。

## 3. 没做完什么

本轮明确区分源码交付、真实服务验收和已安装产品，以下项目没有被计作完成。

**WorkBuddy 额度显示和模型执行尚未迁入。** 本轮完成的是可行性研究。本机 WorkBuddy 5.11.3 自带 CLI 为 lite 发行，普通 ACP 分支指向缺失文件；旧适配器还依赖产品引导与私有绑定，不能只修改 CLI 路径。接入推理还需验证可用启动方式、认证、模型选择、权限、取消和回复归属。目前无需用户提供密钥或做额外操作。

**没有真实模型调用验收，也没有安装新包。** 隐藏窗口使用合成来源和临时数据，实际模型消息数为零；这证明配置和会话路由正确，不证明远端模型质量、订阅额度或真实账户可用。当前任务交付新源码，没有替换系统安装版，也没有自动导入旧员工数据。

**工作区全部门禁仍未通过。** 最终增量检查剩余五类既有失败：同步文件读取、阻塞 SQLite／helper、图片页定时器及其他组件的 React 编译兼容性。失败涉及的 28 个文件中，27 个与本轮基线字节相同；另一个来源解析文件只新增 worker 测试所需路径参数，原有三个同步调用点保持不变。没有放宽基线；无需用户批准本轮功能，存量问题未纳入此次修改。

## 4. 证据

所有关键回执和截图已保存在仓库。源码清单覆盖 64 个源码文件及迁移登记文件；[源码哈希](assets/2026-11-28-bots-workbuddy/source-manifest.json)、[本轮补丁](assets/2026-11-28-bots-workbuddy/changes.patch)和[验证摘要](assets/2026-11-28-bots-workbuddy/verification-summary.json)可直接核对。

### 测试与检查

专项测试覆盖模型配置落盘、损坏恢复、时区和跨午夜、自动／手动入口、延期重启去重、群聊归属与空会话复用。下列批次有重叠，不相加成总测试数。

| 检查 | 结果与证据 |
| --- | --- |
| 工作时间与自动化 | 7 文件、20 项通过；后续相关改动另有定向复验，见[记录](assets/2026-11-28-bots-workbuddy/verification/agent-verification.json) |
| 模型保存与损坏恢复 | 2 文件、4 项通过，命令耗时 6.614 秒，见[回执](assets/2026-11-28-bots-workbuddy/verification/model-route-recovery-tests.txt) |
| 重启后原任务投递 | 最后一次定向测试通过，命令耗时 6.909 秒；等待真实投递循环停车并断言交接落盘，见[回执](assets/2026-11-28-bots-workbuddy/verification/native-admission-delivery-sync-final.test.txt) |
| worker 路由绑定 | 真实 worker 测试通过，709 毫秒，检查线程退出和合成数据库不变，见[记录](assets/2026-11-28-bots-workbuddy/verification/async-binding-verification.json) |
| 最终增量检查 | 43 项中 38 项通过，54.298 秒；格式、lint、四组类型、相关单元测试、翻译与导入边界通过，见[完整输出](assets/2026-11-28-bots-workbuddy/verification/changed-gate-final.txt) |

要求的 `npm run verify` 已执行，选择 226 个测试文件。原运行的四批受到 socket／回环监听和进程环境限制，其中一批达到 60 秒硬超时。随后全部 11 个失败或未完成文件在隔离环境提权复验，69 项通过，命令耗时 16.534 秒。原失败记录保留，不能将其改写成一次全量成功运行。

[原运行记录](assets/2026-11-28-bots-workbuddy/verification/migration/result.json)、[失败审计](assets/2026-11-28-bots-workbuddy/verification/migration/failure-audit.json)及[全部受限文件复验](assets/2026-11-28-bots-workbuddy/verification/migration-environment-retest.txt)保留了命令、批次和超时信息。后端测试进程采用 60 秒硬超时。

### 构建与真实窗口

生产源码构建通过，耗时 19.336 秒；监测的 525 个文件在构建期间没有变化，最终核对仅有测试文件随后修改，产品源码仍匹配。产物位于 `.dravion/bots-workbuddy/out`，随构建目录清理；永久证据为[构建回执](assets/2026-11-28-bots-workbuddy/verification/production-build-current.result.json)。没有生成安装包或签名验收结论。

隐藏 Electron 验证耗时 6.006 秒，使用临时 HOME、profile 和合成 CC Switch 数据库。确认来源／模型／推理强度保存、首个空会话路由、切换来源创建新会话、时段保存／取消、重载恢复，以及工作时间弹窗在实际 380×800 视口内可滚动。页面异常为空、数据库字节未变，进程退出且 profile 删除，见[窗口回执](assets/2026-11-28-bots-workbuddy/ui-result.json)。

下图来自隐藏 Electron 的真实渲染，不是设计稿。窄视口结果只证明工作时间弹窗，没有承诺整个桌面设置页适配手机宽度；另外十二张明暗组件截图保留在同目录的 `ui/` 中。

![Bot 选择模型和来源](assets/2026-11-28-bots-workbuddy/bot-model-dark.png)

![Bot 工作时间设置](assets/2026-11-28-bots-workbuddy/bot-hours-light.png)

[浅色来源选择](assets/2026-11-28-bots-workbuddy/bot-provider-light.png)和[380×800 工作时间弹窗](assets/2026-11-28-bots-workbuddy/bot-hours-light-narrow.png)可单独查看。早期验证失败回执保留，最终成功回执以 `electron-ui-final` 为准。

### 范围与工作区保护

增量检查使用独立 Git 元数据，将本轮修改前备份作为比较基线；全树检查仍能读取其他源码，没有隐藏存量失败。最终监测的 65 个文件在检查期间及交付取证时保持一致，真实 Git HEAD 和 index 哈希未变。基线范围及哈希见[记录](assets/2026-11-28-bots-workbuddy/verification/gate-baseline.json)。

旧回执若没有监测任何源文件，不能证明源码未变；最终检查已经逐个监测本轮范围。额度研究没有读取真实登录文件、凭据或额度，测试没有消费真实模型用量。

## 6. 怎么自己复核

前置条件是当前源码、已准备的本地 Node 工具链和项目依赖。下面复用本轮 runner，不执行依赖安装；runner 会记录命令、结果并清理临时 HOME。专项测试和 UI 都使用夹具，不调用真实模型。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-28-bots-workbuddy/verify-command.py \
  --name review-bot-tests --timeout 60 --isolate -- \
  npm test -- \
  src/shared/bots/bot-work-hours.test.ts \
  src/shared/bots/bot-launch-route.test.ts \
  src/main/automations/bot-automation-work-hours.test.ts \
  src/main/automations/bot-automation-native-admission.test.ts \
  src/main/bots/bot-empty-chat-launch.test.ts \
  src/main/bots/bot-group-automation-work-hours.test.ts \
  src/main/cc-switch/cc-switch-route-worker-client.test.ts \
  src/main/runtime/agent-session/records/agent-session-founding-route.test.ts \
  --maxWorkers=2
```

需要重现窗口时，先构建，再执行隐藏验证。系统需允许启动隔离 Electron；脚本结束会关闭本次进程。指定单独证据目录，可保留本轮原截图。

```sh
python3 docs/reports/assets/2026-11-28-bots-workbuddy/verify-command.py \
  --name review-build --timeout 60 -- \
  node_modules/.bin/electron-vite build --outDir .dravion/bots-workbuddy/out

python3 docs/reports/assets/2026-11-28-bots-workbuddy/verify-command.py \
  --name review-ui --timeout 90 -- \
  .dravion/orca-toolchain/node_modules/.bin/node --import tsx \
  docs/reports/assets/2026-11-28-bots-workbuddy/verify-ui.ts \
  .dravion/bots-workbuddy /private/tmp/dravion-bots-review-evidence
```

若人工复核，进入 Bot 设置，保存一个模型来源和两段工作时间，再重载页面查看。跨午夜时段归属于开始的星期；保存失败保留草稿，取消不改已保存值。执行真实任务会使用所选账户，不能用它替代上述零模型调用验证。

## 7. 参考

需求、决策和来源均已登记，可以从完成记录追溯本轮实现。

- [R97 补充需求](../requirements.md#bots-workbuddy-20261128)
- [OT 完成记录](../milestones/OT-desktop.md#bots-workbuddy-20261128)
- [ADR-078](../decisions.md#adr-078)
- [源码复用登记](../source-provenance.md#bots-workbuddy-20261128)
- [WorkBuddy 研究与官方资料](../research/2026-11-28-workbuddy-bots-integration.md)

改动保留在现有 `desktop/scheduler-visuals` 工作区，未提交或推送；没有恢复已移除的旧源码目录。
