# 聊天消息刻度导航与书签

2026 年 11 月 23 日，依据用户截图中的聊天左侧导航补充 Dravion，关联 R29／R82／R96。

## 1. 当前结论

消息刻度、悬停预览、点击定位及会话书签已加入并安装到本机 Dravion。包内页面操作验收通过，新 D 字母图标也已随统一版本安装，原有工作区数据保留。

## 2. 做完了什么

左侧每个短刻度代表一条已保存的用户提问，当前阅读轮次会突出显示。悬停或键盘聚焦可查看提问及该轮第一条文字回复，点击跳回原消息。预览过滤内部系统通知，并沿用聊天原有的附件与引用文本处理。

预览右上角可以添加或取消书签，顶部书签按钮可筛选当前会话收藏。书签保存到工作区原有的会话 UI 偏好，刷新后可恢复，员工私聊和群聊分别保存。每个会话采用 200 项上限，这是本轮为持久化边界选择的实现参数。

较早的书签沿现有历史分页加载，再通过原虚拟列表定位。加载更多使用原聊天滚动锚点逻辑，草稿与当前会话继续由原状态管理。分页重复游标和消息不可用会明确报错。

上下方向键、Home 和 End 可选择刻度，右方向键进入预览，Esc 关闭预览并恢复刻度焦点。预览跟随主题，支持减少动态，切换会话时关闭，窗口失焦或缩放时收起。

本轮按截图左侧的导航和书签交互实施。截图保存在仓库中，便于核对范围。[用户参考图](assets/2026-11-23-message-navigation/user-reference.png)

## 3. 验收范围

用户已授权协调统一构建和安装。向另外三个聊天发送协调消息时，工具返回 `MCP tool call requires approval, but approval policy is never`。本任务通过只读状态确认后，复用了账号页任务生成、模型控件任务安装的同一签名包，再独立核对导航源码、页面操作和安装文件。该审批错误没有取消用户授权。

书签状态、桌面类型检查、整库验证和浏览器验收均已通过。本轮只在 macOS 验收，Windows 已生成图标资源，实机显示与操作尚缺少对应环境。无需用户为本轮 macOS 交付额外操作。

消息导航操作使用正式包提取的页面、真实本地宿主、SQLite 和合成消息执行器。正式工作区仅检查安装身份与数据保留，未在用户历史聊天中创建验收书签。截图中的消息均为隔离数据。

## 4. 验证与证据

消息导航单元测试目前 12 项通过，覆盖消息轮次、系统通知过滤、历史分页顺序与重复游标、预览、书签、键盘、会话切换和不可用消息。复查补充了卸载时中止历史请求、取消书签后恢复键盘焦点两项修复及回归。命令、耗时和退出码保存在[单元测试回执](assets/2026-11-23-message-navigation/ui-final.json)。

最终浏览器完成 6 组检查，用时 11.599 秒，以 125 轮合成私聊和一轮群聊覆盖预览、持久化、刷新、取消、历史页外书签定位、草稿、会话隔离和键盘。1280 × 840 浅深色以及 800 × 640 深色窗口均验证预览在视口内且书签可点，页面异常为零，真实模型调用为零。[操作结果](assets/2026-11-23-message-navigation/browser/checks.json)和[浏览器清理](assets/2026-11-23-message-navigation/browser/cleanup.json)

后端专项 144 项、4.347 秒通过，包含真实隔离工作区落盘重启、历史页外书签校验、非法列表和跨会话消息拒绝，以及并发保存时保留置顶。聊天状态全套 419 项、3.266 秒通过，覆盖快速连续保存、晚到快照、失败恢复、切换群聊及旧数据缺少字段。[后端专项](assets/2026-11-23-message-navigation/bookmark-state-host.json)和[聊天状态回归](assets/2026-11-23-message-navigation/bookmark-state-ui.json)

根目录完整验证通过，132 个测试文件通过、3 个跳过，1,740 项通过、10 项跳过，用时 28.972 秒。边界、许可、架构、架构测试、集成设置、清理与类型检查全部完成。各后端测试进程组仍遵守 60 秒硬上限。[整库回执](assets/2026-11-23-message-navigation/repository-3.json)

下图来自真实浏览器中的隔离聊天数据，展示左侧刻度和悬停预览。

![正式包页面中的消息导航](assets/2026-11-23-message-navigation/packaged-browser/navigation-dark-1280.png)

统一构建为 0.1.0／20261123191629，4,160 个源码输入在构建前后保持一致，严格深度签名通过。安装包 ASAR SHA-256 为 `c2c5d9e61c4842d6f83db6bb05fd77eaf50a20edbd027b046b9eb163bb8adbe5`，正式图标摘要为 `80b0e4c3af2983f47f3a82b2beb90b3aa96bb3f53c19e39f5127c4e537b25166`。本任务逐项核对 17 份生产源码及资源，确认导航、书签、历史游标保护和会话归属校验都在包内。[构建回执](assets/2026-11-23-message-navigation/delivery/build.json)、[候选包核对](assets/2026-11-23-message-navigation/candidate-proof.json)和[安装版独立核对](assets/2026-11-23-message-navigation/installed-proof.json)

正式包页面再次完成全部 6 组导航操作，用时 10.109 秒，页面异常为零，126 次合成执行、真实模型调用零。实际 Electron 的模型与侧栏检查由同包安装任务完成，运行后清理隔离实例。[包内导航操作](assets/2026-11-23-message-navigation/packaged-browser/checks.json)、[页面验收回执](assets/2026-11-23-message-navigation/packaged-browser.json)、[清理记录](assets/2026-11-23-message-navigation/packaged-browser/cleanup.json)和[同包 Electron 验收](assets/2026-11-23-composer-model-controls/packaged-model/result.json)

2026 年 11 月 23 日 19 时 22 分（Asia/Shanghai）安装并重开正式应用。362 条消息、161 项分工及配置、知识库、附件摘要在安装前后相同，数据库检查为 ok，主进程及原生宿主正常运行，无调试参数。旧包保留在废纸篓回退目录。[安装与数据保留回执](assets/2026-11-23-message-navigation/delivery/installation.json)

最终桌面类型检查 2.308 秒通过，界面及宿主构建 18.986 秒通过。并行改动期间的失败回执继续保留。整库首轮因架构清单过期失败，第二轮因沙箱拒绝读取进程失败，获准在沙箱外执行后通过。群聊切换缺失书签字段时继承旧值的问题已在原合并边界修复，回归通过。[界面构建](assets/2026-11-23-message-navigation/ui-build-final.json)、[最终类型检查](assets/2026-11-23-message-navigation/bookmark-state-types.json)、[首次整库验证](assets/2026-11-23-message-navigation/repository-1.json)、[沙箱错误](assets/2026-11-23-message-navigation/repository-2.json)和[群聊问题的失败记录](assets/2026-11-23-message-navigation/ui-regression.json)

包签名首次在沙箱内返回 CSSMERR_TP_NOT_TRUSTED，同一命令获准在沙箱外运行后通过。正式安装版也独立完成严格签名核对。[沙箱签名错误记录](assets/2026-11-23-message-navigation/signature-sandbox-error.json)

## 5. 自行复核

在已安装仓库依赖的 macOS 环境中进入仓库根目录，先运行组件回归与桌面构建。浏览器专项需要本机 Chrome，并在结束时关闭本次浏览器、宿主和临时工作区。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-23-message-navigation/run-check.py --cwd . --label ui-final -- node node_modules/vitest/vitest.mjs run --config apps/desktop-client/renderer/chat-notices.vitest.config.ts apps/desktop-client/renderer/message-navigation.test.tsx
python3 docs/reports/assets/2026-11-23-message-navigation/run-check.py --cwd . --label ui-build-final --timeout 180 -- npm run build -w @dravion/desktop-client
python3 docs/reports/assets/2026-11-23-message-navigation/run-check.py --cwd . --label browser --timeout 180 -- node --import tsx apps/desktop-client/scripts/smoke-message-navigation.ts
```

## 6. 实现与来源

界面位于 `apps/desktop-client/renderer/message-navigation.tsx`，在 OpenMausBot 的 ChatView 与 GroupView 中共用。定位复用 `focus-message.ts`、`useTranscriptViewport` 和原消息分页，书签复用 `thread:<id>` UI 偏好。没有引入新的外部源码或依赖。

为容纳 200 个最长 512 字符的消息 ID，线程 UI 偏好容量调整为 1 MiB。首次验证很早的书签会按需逐页读取历史，耗时与历史长度有关。共享源码文件包含并行聊天的工作，受审阅文件摘要与主任务起始基线差异可核对。[源码摘要](assets/2026-11-23-message-navigation/source-review.json)和[本轮差异](assets/2026-11-23-message-navigation/task-changes.diff)

需求与完整记录可通过[需求条目](../requirements.md#message-navigation-20261123)、[U 阶段完成记录](../milestones/U-universal-desktop.md#message-navigation-20261123)和[来源登记](../source-provenance.md#message-navigation-20261123)追溯。图标续接另见[精修图标报告](2026-11-23-refined-app-icon.md)。

工作位于已有 `desktop/scheduler-visuals` 分支，包含用户原有和其他聊天的并行修改。本任务未创建分支或提交。
