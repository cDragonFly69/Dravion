# 私人助手与工作流信息架构调整

一句话结论：本轮界面收敛已完成、新包已覆盖安装并通过验证；员工根据聊天自动创建项目和任务的能力尚未实现，因此现有项目与任务只保留查看和深链，不再提供手工管理入口。

## 做完了什么

私人助手现在就是顶部 Bot 会话。点击助手头像会打开右侧详情，可以直接修改助手名字、回答员工、工作项目，并处理已经排队的消息。原来的独立“私人助手”管理页已经退出 Dravion 功能。

主侧栏原来的个人收件箱快捷位改成了知识库。点击后会打开同一个知识页，搜索、记入、编辑、删除和右侧阅读仍使用原数据与命令。个人收件箱记录没有删除；需要人工处理的工作流审批、回执、交接和倡议放入工作流中心的“待处理”。

“Dravion 功能”现在只显示员工、知识库、工作流、模型与连接、调度设置、GitHub、额度与用量、桌面组件八个入口。项目和任务不再从这里手工创建，旧任务会话和 `task` 深链继续可用。

“后台工作”和“自动化”已经归并到“工作流”。工作流中心内部有三个视图：工作流定义与运行、已安装自动化工具、待处理事项。它们继续调用原工作流和自动化命令，没有新增运行引擎。

浏览器不再占 Dravion 功能导航。主聊天的“会话浏览器”按钮仍在，继续打开右侧可调整面板，关闭时会撤销页面授权。

安装包已经覆盖 `/Applications/Dravion.app`，构建号为 `20261111230116`。安装版和 release 包的 `app.asar` 哈希一致，外层应用、原生宿主和 Widget 均通过严格签名检查。

## 没做完什么

员工根据聊天自动创建项目和任务还没有实现。本轮完成的是管理入口退出和开发文档约束；当前旧导航落到私人助手时会明确提示“自动建项能力尚未接入”，不会假装创建成功。继续做这项工作需要补齐对话意图、目录确认、项目复用、任务创建回执和真实调度验收。

Windows 仍没有对应实机验收。共用前端会显示工作流和自动化的真实未接入提示，不能根据 macOS 的安装 smoke 推断 Windows 已可用。

## 证据

自动化验证如下：

- 根仓库 `npm run verify` 通过：边界检查、许可检查、TypeScript 和 47 个测试文件共 547 项测试全部通过。
- 桌面客户端单独执行 18 个测试文件、299 项测试，全部通过。
- Vite 渲染构建完成，共转换 5,358 个模块；只有既有的大 chunk 警告。
- `--workspace` 隔离窗口 smoke 通过，检查了知识快捷位、助手头像详情、八个管理入口、工作流三视图和浏览器关闭撤权，渲染器无异常且进程正常退出。
- 默认窗口 smoke 通过，覆盖两轮聊天、重载历史、头像保存、浅深色、员工头像和右栏浏览器。
- 旧缺陷回归 smoke 通过，覆盖员工工作状态、输入框全选、中文设置、连接页、额度自动读取和浏览器地址栏。
- Mac 功能 smoke 通过，覆盖真实 PTY、多标签、尺寸调整、会话浏览器作用域、用量、额度和刘海设置；所有本轮终端及前后台作业退出。
- 安装版 `--workspace` smoke 和默认聊天 smoke 都从 `/Applications/Dravion.app` 运行，结果为 `passed`。
- 安装版外层、原生宿主和 Widget 通过严格签名检查；release 与安装版 `app.asar` 哈希均为 `d132dcbdc740ee92b69e58e52af24aa60fd17d2057dd0163ed5c2e60dcfd37e7`。
- 真实数据启动后只有一个主窗口，数据库 `quick_check=ok`，活动、排队和未确认 assignment 为 0，日志没有 error 或 fault。

界面截图：

![私人助手头像详情](assets/2026-11-11-assistant-workspace/installed-workspace/assistant-details-light.png)

![工作流中心](assets/2026-11-11-assistant-workspace/installed-workspace/workflow-center-light.png)

![知识库快捷入口](assets/2026-11-11-assistant-workspace/installed-workspace/knowledge-entry-light.png)

![私人助手头像详情深色](assets/2026-11-11-assistant-workspace/installed-workspace/assistant-details-dark.png)

原始检查结果保存在 `docs/reports/assets/2026-11-11-assistant-workspace/workspace-checks.json`、`result.json`、`baseline-result.json`、`regression-result.json`、`mac-features-result.json`、`installed-validation.md` 和对应的 smoke 子目录。

## 需要用户决定的问题

无。本轮按用户要求直接实施，未删除底层项目、任务、收件箱或知识数据。

## 用户怎么自己复核

先准备 Debug 原生宿主。以下命令都在仓库根目录执行，每轮 smoke 自带 60 秒上限、隔离数据和进程清理。

```sh
npm run build:native:debug -w @dravion/desktop-client
DRAVION_SMOKE_OUTPUT=/tmp/dravion-workspace-check node apps/desktop-client/scripts/smoke-electron.mjs --dev --workspace
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion DRAVION_SMOKE_OUTPUT=/tmp/dravion-installed-check node apps/desktop-client/scripts/smoke-electron.mjs --workspace
npm run verify
```

打开窗口后可以依次检查：点击顶部 Bot 头像修改回答员工；点击侧栏“知识库”；打开 Dravion 功能确认旧入口已经消失；进入“工作流”切换三个分栏；点击“会话浏览器”打开并关闭右栏。

## 参考

需求 R83 见 `docs/requirements.md`。设计见 `docs/design/2026-11-11-assistant-workspace.md`，阶段记录见 `docs/milestones/R-assistant-workspace.md`，决策见 ADR-062。
