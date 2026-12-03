# U 项目创建与工作空间选择报告

日期：2026-11-20。范围：R29／R66／R82／R92／R96，U 阶段项目会话。

## 1. 一句话结论

项目创建和输入框底部的工作空间选择已经可用，并已安装到日常使用的 Dravion。进入项目后可以选择本地文件夹，普通员工、私人 Bot 与独立群聊不显示这个入口。

## 2. 做完了什么

**创建项目。** 在侧栏切换到“项目群聊”，点击“新建项目”，填写名称、选择文件夹和执行员工。保存后直接进入该项目的首个会话；侧栏加号菜单也可打开同一表单。项目与首会话在原事务中一并创建，失败保留草稿，重试不重复建项。

**选择工作空间。** 进入项目后，输入框底部显示文件夹名称，点击即可选择该项目的目录。取消不保存，路径无效时显示错误并保留原目录；长名称省略，悬停可看完整路径。切换项目或会话后，迟到的目录选择结果不会写入原项目。

**延续项目会话。** 项目可从侧栏新建独立会话，会沿用当前项目目录。切回原会话保留未发送草稿，不同项目各自保存目录；重开页面后重新进入项目，目录仍然存在。原历史任务显示创建时冻结的目录。

**保护正在进行的工作。** 有排队、运行、未确认、待验收或未结束任务时，宿主拒绝改变项目目录。发送时从真实项目读取执行目录，目录变更后使用新的会话作用域，避免沿用旧目录的模型会话。

实现复用 NativeProject、Channel、WorkspaceConversations、原宿主命令和 Electron 目录选择。新增组件位于 `apps/desktop-client/renderer/project-workspace.tsx`，侧栏和输入框仅增加接线；删除已无入口引用的旧 ProjectsPage、ProjectEditor、TaskForm 和 RunCard，保留仍被长任务控件使用的状态定义。

## 3. 没做完什么

本次本机 Mac 功能已完成，没有等待用户处理的阻塞。此次验收使用 WorkspaceRuntime；Windows、Linux 和旧 Native／Portable 权威路径未作实机验证。

目录选择通过真实 preload／IPC 调用，但系统对话框的返回值由隔离夹具提供，因此不把结果称为人工完成的系统弹窗验收。测试使用合成项目与员工，没有调用真实模型，也没有往日常业务数据添加测试项目。

## 4. 证据

### 自动验证

宿主专项验证项目与会话的原子创建、幂等重试、HTTP 创建和切换、越项目访问拒绝、实际执行目录、重开持久化、新会话作用域、活动工作保护及历史目录。界面专项验证入口、创建、取消、错误显示、切换时的异步结果和目录控件。

| 检查 | 结果 | 永久记录 |
| --- | --- | --- |
| 宿主专项，5 个文件 | 164 项通过，命令耗时 2.723 秒 | [命令](assets/2026-11-20-project-workspace/host-tests.json)、[日志](assets/2026-11-20-project-workspace/host-tests.log) |
| 界面专项，3 个文件 | 58 项通过，命令耗时 1.685 秒 | [命令](assets/2026-11-20-project-workspace/renderer-tests.json)、[日志](assets/2026-11-20-project-workspace/renderer-tests.log) |
| 桌面类型检查 | 通过，1.935 秒 | [记录](assets/2026-11-20-project-workspace/desktop-types-final.json) |
| npm run verify | 边界、来源、架构、类型和测试通过；1,554 项通过、10 项条件跳过，24.535 秒 | [命令](assets/2026-11-20-project-workspace/verify-final.json)、[日志](assets/2026-11-20-project-workspace/verify-final.log) |

上述测试命令均施加 60 秒进程组硬上限。最终两份验收脚本通过 Node 语法检查，代码差异通过空白检查；完整改动保存在[本轮源码差异](assets/2026-11-20-project-workspace/source-changes.diff)与[逐文件摘要](assets/2026-11-20-project-workspace/source-changes.json)。

### 最终安装包与实际窗口

最终签名包通过项目专项的 5 组流程和渲染异常检查，覆盖新建、目录取消与错误、保存、项目隔离、新会话与草稿、页面重开，以及浅深色和 900×640 窗口。详见[包内验收结果](assets/2026-11-20-project-workspace/packaged-workspace/result.json)及[目录选择检查](assets/2026-11-20-project-workspace/packaged-workspace/project-workspace-checks.json)。

同一包还通过原有 Workspace 基础验收的 12 项检查，包含真实原生宿主进程、合成消息发送、历史重载、取消和持久化，见[基础验收](assets/2026-11-20-project-workspace/package-base-smoke/result.json)。这些结果证明界面和宿主链路在夹具中可用，不代表真实模型输出质量。

下面截图来自最终包的隔离 Electron 窗口，内容均为合成数据。浅色图展示进入项目后的底部目录控件，深色与窄窗口图用于复核布局。

![项目会话中的工作空间入口](assets/2026-11-20-project-workspace/packaged-workspace/project-light.png)

![新建项目时填写名称并选择工作空间和员工](assets/2026-11-20-project-workspace/packaged-workspace/create-project.png)

[深色窗口](assets/2026-11-20-project-workspace/packaged-workspace/project-dark.png)、[900×640 窗口](assets/2026-11-20-project-workspace/packaged-workspace/project-narrow.png)与[员工聊天隐藏目录入口](assets/2026-11-20-project-workspace/packaged-workspace/employee-without-workspace.png)一并保留。

### 构建、安装与清理

完整 Mac ARM64 构建版本为 0.1.0／20261120212244，耗时 132.229 秒，4,076 个源码输入在构建前后保持一致，严格深度签名校验通过。ASAR SHA-256 为 `9df9769b24649bb16bca78abe2505c38d527181ff96c484705f6390ad7326291`，具体命令、宿主摘要及输入清单见[构建回执](assets/2026-11-20-project-workspace/package/build.json)和[源码清单](assets/2026-11-20-project-workspace/package/source-after-build.json)。

首次打包版验收因调试器过早连接而停在窗口初始化，属于验收工具问题。后续复用既有 window-lifecycle 脚本的延后连接流程，最终专项通过；保留[最初错误](assets/2026-11-20-project-workspace/packaged-electron/result.json)与[诊断记录](assets/2026-11-20-project-workspace/packaged-electron-diagnostic/result.json)。

构建后仅两份验收脚本调整，产品 renderer／host 源码未变化。[构建后变化记录](assets/2026-11-20-project-workspace/accepted-post-build-changes.json)精确列出两文件的构建时与当前哈希，由原安装器逐项核对；这些变化没有进入产品包。早期开发夹具与快照模拟的修正另见[过程记录](assets/2026-11-20-project-workspace/runner-corrections.json)。

已替换 `/Applications/Dravion.app` 并重开，安装包身份与验收包一致。安装前后 314 条消息、136 项任务和消息、配置、知识、产物指纹一致，数据库检查通过；主进程和原生宿主运行，无调试参数。见[安装回执](assets/2026-11-20-project-workspace/installation.json)。

隔离 Electron、测试目录与临时数据均退出并清理，已检查本轮调试端口关闭，候选 App 副本已移除。旧 App 留在废纸篓供恢复，没有清空废纸篓或删除共享构建缓存；见[安装后复核](assets/2026-11-20-project-workspace/installed-verification.json)与[临时目录清理](assets/2026-11-20-project-workspace/packaged-workspace/directory-cleanup.json)。永久证据均保存在本报告资产目录，临时构建记录随构建目录清理。

## 6. 怎么自己复核

在已重开的 Dravion 中切到“项目群聊”，点击“新建项目”，填写名称、文件夹及执行员工。创建后点击底部文件夹可重新选择；切到普通员工聊天，目录入口应消失。项目有未完成工作时，修改目录会显示具体原因。

自动复核需要本机 macOS、已安装的上述 Dravion、仓库 Node 依赖及 Playwright。以下命令另开隔离应用，自动结束并清理；不会在日常数据中创建项目，也不会发送真实模型调用。输出使用新的构建目录，不覆盖本次永久证据。

```sh
cd /Users/dragonfly/codeproject/Dravion
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion \
DRAVION_SMOKE_OUTPUT=apps/desktop-client/.build/project-workspace-recheck \
node apps/desktop-client/scripts/smoke-window-lifecycle.mjs --project-workspace
```

## 7. 参考

需求见[项目工作空间需求](../requirements.md#project-workspace-requirements-20261120)，阶段交付见[U 阶段完成记录](../milestones/U-universal-desktop.md#project-workspace-20261120)，复用来源见[源码来源登记](../source-provenance.md)。本轮没有引入第三方依赖，OpenMausBot 接线补丁已更新原 manifest。

源码主要位于 `apps/desktop-client/renderer/project-workspace.tsx`、`apps/desktop-client/host/workspace-conversations.ts`、`apps/desktop-client/host/workspace-runtime.ts`、`apps/desktop-client/host/server.ts` 和 `apps/desktop-client/host/projection.ts`。工作保留在已有分支 desktop/scheduler-visuals，未提交或推送，已有工作区改动保留。
