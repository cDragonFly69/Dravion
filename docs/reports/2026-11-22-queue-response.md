# U 手动聊天队列响应修复报告

日期：2026-11-22
续接交付：2026-11-23
范围：R29／R78／R82／R96；macOS 通用桌面工作区。

## 1. 一句话结论

手动聊天卡在员工排班的问题已修复并安装，确需等待时会显示具体原因。原排队消息已收到回复，模型目录也已完成安装版验收。

## 2. 做完了什么

原消息被员工“周一至周五 09:00–18:00”的排班挡住，尚未发送至模型；队列控件没有显示宿主已有的等待原因。因此用户只看到正文条，看不到为什么等待。

宿主现在明确标记手动聊天来源，连续发送、回答和重试立即申请执行。后台任务、工作流、自动接单和协作派生调用继续按排班工作；模型时段、员工状态、权限、项目、账号与并发仍由同一入口检查。

队列直接显示现有宿主的等待原因，保留原删除、编辑及停止后继续的控制。新来源也接回原记忆、学习、项目协作和会话范围，沿用冻结授权与未确认调用保护。

续接还修复了两处边界问题：本地代理在连接提前关闭时明确结束等待；原生模型目录、刷新及连接探测只解码所需的连接配置，避免工作区时段记录与旧业务状态结构不兼容而阻断目录读取。

原 DeepSeek 排队工作由用户点击“立即工作”继续，用户随后确认“已点击，收到回复”。只读核对确认同一工作成功结束，保留一条用户消息和一条有内容的员工回复；执行者没有取消或重发原消息。

## 4. 证据

固定在周日的隔离环境复现了修复前的发送阻塞，三个发送测试和两个等待原因显示测试明确失败；修复后通过。测试全部使用隔离数据与合成消息，不将测试回执当作真实模型回复。

| 验证 | 结果 | 证据 |
| --- | --- | --- |
| 手动发送及原控件 | 27 项通过，4.473 秒 | [回执](assets/2026-11-22-queue-response/targeted/runtime/result.json) |
| 业务内核来源与调用保护 | 14 项通过，1.071 秒 | [回执](assets/2026-11-22-queue-response/targeted/engine/result.json) |
| 队列控件 | 20 项通过，1.165 秒 | [回执](assets/2026-11-22-queue-response/targeted/queue-ui/result.json) |
| 记忆、学习与翻译 | 95 项通过，6.244 秒 | [回执](assets/2026-11-22-queue-response/compatibility/memory-learning-translation/result.json) |
| 聊天前端回归 | 403 项通过，3.574 秒 | [回执](assets/2026-11-22-queue-response/compatibility/chat-ui/result.json) |
| 原生连接配置边界 | 10 项通过，34.175 秒 | [回执](assets/2026-11-22-queue-response/native-configuration-regression/result.json) |
| 代理提前关闭 | 7 项通过，0.858 秒 | [回执](assets/2026-11-22-queue-response/proxy-close-regression/result.json) |

任务、协作、历史与原生系统管线另行通过，各进程组硬上限 60 秒，见 [工作区回执](assets/2026-11-22-queue-response/workspace-runs/verification.json)。类型检查通过；初次失败记录保存在 [发送](assets/2026-11-22-queue-response/initial/runtime/result.json)及 [队列控件](assets/2026-11-22-queue-response/initial/queue-ui/result.json)。

### 安装版与原消息

正式应用为 0.1.0／20261123111209，严格深度签名及归档、原生宿主摘要核对通过，见 [当前包身份](assets/2026-11-22-queue-response/delivery/installed-package.json)。共同安装前后 360 条消息、160 项分工，以及配置、知识库和附件摘要一致，见 [安装回执](assets/2026-11-22-queue-response/delivery/installation-shared.json)。[原工作完成记录](assets/2026-11-22-queue-response/original-queued-work-completed.json)只保留状态、计数和标识摘要，没有复制聊天正文。

同一签名构建的队列窗口验收共 10 项通过，覆盖排班外连续发送、模型时段门控、具体等待原因、重载保留及原请求继续，使用合成回复，没有真实推理调用。已有记录原样归档，未重复运行，见 [窗口结果](assets/2026-11-22-queue-response/delivery/queue-response/result.json)、[请求记录](assets/2026-11-22-queue-response/delivery/queue-response/queue-response-requests.json)和 [复用依据](assets/2026-11-22-queue-response/delivery/queue-evidence-reuse.json)。

![安装包浅色窗口显示具体等待原因](assets/2026-11-22-queue-response/delivery/queue-response/queue-reason-light.png)

本轮直接对已安装应用完成 18 项模型菜单验收，用时 16.718 秒。统一菜单支持原生六档及默认等级、显式应用、重载保存、分页接口和未预填模型的供应商；包含工作区时段记录时仍能刷新。浅深色、760×640 及 900×640 窗口通过，页面、控制台和 API 异常均为零，见 [结果](assets/2026-11-22-queue-response/delivery/model-picker/result.json)、[几何测量](assets/2026-11-22-queue-response/delivery/model-picker/model-picker-geometry.json)和 [接口请求](assets/2026-11-22-queue-response/delivery/model-picker/supplier-api-requests.json)。

验收脚本此前仍寻找已移除的独立等级控件，本轮改为验证现有统一菜单。两次续接失败分别来自错误的 Max 文案断言和旧的 280px 列表阈值，原始回执保留。当前按完整模型行验证可用空间：大窗口至少四行、小窗口至少两行，并保留末项滚动、选中项可见、按钮可点及无溢出的检查，见 [首次断言](assets/2026-11-22-queue-response/delivery/model-picker-initial.json)和 [布局断言](assets/2026-11-22-queue-response/delivery/model-picker-layout-initial.json)。

最终整库 `npm run verify` 通过，127 个测试文件通过、3 个跳过，1,663 项测试通过、10 项跳过，34.472 秒；边界、类型及其余必需检查均通过，进程组硬超时 60 秒，见 [整库回执](assets/2026-11-22-queue-response/delivery/repository-final.json)。签名构建后仅更改不入包的验收脚本，其他 4,115 个输入不变，无需重复安装，见 [源码保留核对](assets/2026-11-22-queue-response/delivery/source-preservation.json)。

本轮验收的隔离应用均正常退出，夹具目录已删除，调试端口已关闭，见 [清理核对](assets/2026-11-22-queue-response/delivery/cleanup-final.json)。本轮源码与文档变更见 [续接差异](assets/2026-11-22-queue-response/delivery/continuation-changes.diff)，不混入仓库原有的其他未提交工作。

## 6. 怎么自己复核

需要本仓库的 Node、Xcode、已解析依赖及上述安装版。窗口验收只使用隔离数据；两个输出目录应当尚不存在，不会向真实聊天发消息。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 scripts/verify-dsh-desktop.py --suite workspace-runs --evidence-dir .build/queue-response-check
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion DRAVION_SMOKE_OUTPUT="$PWD/.build/queue-window-check" node apps/desktop-client/scripts/smoke-electron.mjs --queue-response
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion DRAVION_WORKSPACE_FIXTURE=1 DRAVION_SMOKE_OUTPUT="$PWD/.build/model-menu-check" node apps/desktop-client/scripts/smoke-electron.mjs --model-picker
npm run verify
```

## 7. 参考

需求见 [手动聊天及时响应](../requirements.md#manual-chat-response-20261122)，决策见 [ADR-074](../decisions.md)，完成记录见 [U 阶段](../milestones/U-universal-desktop.md#manual-chat-response-20261122)。模型目录修复见 [同日报告](2026-11-22-provider-model-catalog.md)。
