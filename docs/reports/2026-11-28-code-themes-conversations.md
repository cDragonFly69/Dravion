# OT　Code 主题与会话同步

日期：2026-11-28  
范围：R97 的 Code 主题、同一会话及文件同步增量。

## 一句话结论

Code 主题选择、下载安装与右侧共用原会话已实现，生产构建的完整隐藏应用验证通过。One Dark Pro 已实际安装并选用；新 App 的终端自检和整体签名受运行权限阻塞，当前安装版尚未更新。

## 做完了什么

**选择和安装主题。** Code 顶部增加“主题”，可打开原生颜色主题选择器，也可进入扩展页浏览并安装主题。沿用 Code 自己的项目配置保存选择，重新连接与 Dravion 深浅模式变化不再覆盖用户主题；已存在的用户配置不会被初始化改写。

**在右侧继续原会话。** Code 右侧使用原项目、原主机的会话和执行器。历史、草稿、模型选择、运行状态以及新会话入口来自同一工作台，面板可拖动调宽、收起和重新展开。切回 Dravion 继续操作同一会话。

同 ID 工作区跨主机时，校验每个可见分屏会话的实际归属。冲突时可以恢复已有同主机会话，或者返回 Dravion 选择；原标签、历史和执行器归属均保留。

**保持工作连续。** 稳定容器保留聊天树和编辑器实例；收起时暂停输入监听和快捷键，避免输入到隐藏草稿或关闭隐藏会话。新项目默认收起 Code 自带的次侧栏，给编辑器和 Dravion 会话留出空间。项目切换失败会恢复可操作界面。

**查看文件更新。** 文件内容沿用已有文件观察和 Code 文件服务，Agent 在同一目录写入代码后由编辑器读取。没有新增第二份会话库或文件镜像。

## 没做完什么

新 App 尚未交付，系统安装版没有替换。最初打包因下载 Electron 时 `getaddrinfo ENOTFOUND github.com` 失败；改用本机已安装的 Electron 45.4.1 后，资源打包完成，但原终端宿主 PTY 自检因沙箱禁止临时 Unix socket 报 `listen EPERM`。外层 App 签名和实际包的界面验证尚未执行，没有跳过这些检查。

用户此前已授权隐藏验证及新包检查；两次原始申请和两次离线打包申请均因自动审批超时未启动，超时不代表操作被判定为不安全。继续需要环境允许这条本机打包命令执行，不需要重复确认产品方案；允许后执行下方命令，再对新包检查签名、内容和隐藏界面。[阻塞回执](assets/2026-11-28-code-themes-conversations/verification/packaging-blocker.json)

本轮真实模型调用数为零。会话验证使用合成 Codex CLI，证明界面、原生 RPC 与会话持久化连接；真实供应商的认证、额度和回答质量不由这份证据证明。远程主机、移动端及其他桌面平台没有新增实机验收。

## 证据

验证在 1440×960 的真实隐藏 Electron 中执行，使用临时 HOME、合成会话和独立 Code profile。每次结束关闭本次应用及观察到的子进程，删除临时数据；失败记录同样保留。

完整应用验证在 31.781 秒内通过 10 组操作：同一会话停靠、隐藏输入保护、拖动与模式切换、原会话第二轮发送、新建空会话、文件更新、内置主题保留、原生主题市场入口、离线 VSIX 重载，以及 One Dark Pro 在线安装。两次发送来自合成 CLI；进程回收、临时 profile 删除、页面错误及诊断均通过。[完整回执](assets/2026-11-28-code-themes-conversations/electron-online-10/code-themes-electron-result.json) · [在线安装](assets/2026-11-28-code-themes-conversations/electron-online-10/online-theme-result.json)

下图是 Code 左侧已安装并选择 One Dark Pro，右侧仍为原 Codex 会话及未发送草稿。第三方主题只装在测试 profile，随测试清理，未预装进用户配置。

![One Dark Pro 与原会话](assets/2026-11-28-code-themes-conversations/electron-online-10/10-online-theme-selected.png)

运行状态截图来自同一原生会话的第二轮合成任务。文件更新检查使用外部测试进程写入文件，证明现有编辑器监听路径；不把它描述为真实模型修改了代码。

![Code 中继续执行任务](assets/2026-11-28-code-themes-conversations/electron-online-10/03a-docked-running.png)

四个桌面类型项目、导入边界、本地化和本轮源码 lint 通过。最新增量门禁为 42 类中 34 类通过；单测 9 文件／50 项中 47 项通过、3 项进程测试受沙箱回环限制失败。同一未修改的进程实现已在此前放行复验中全部通过，耗时 14.843 秒。其余 7 类失败来自并发 WorkBuddy／Doubao 报告和脚本、既有同步文件／阻塞 API／定时器／React 编译规则，没有放宽基线，不宣称全仓门禁通过。[门禁摘要](assets/2026-11-28-code-themes-conversations/verification/gate-summary.json) · [进程复验](assets/2026-11-28-code-themes-conversations/verification/code-process-authorized.txt)

最新生产构建 26.528 秒完成，sandbox preload 仅导入 electron，renderer 为 440 chunks。[构建记录](assets/2026-11-28-code-themes-conversations/verification/production-build-owner.txt)。主机隔离的真实状态回归通过，包含未聚焦的分屏、恢复匹配标签、无匹配标签和旧组初始化窗口。[归属回归](assets/2026-11-28-code-themes-conversations/verification/conversation-ownership-unit.txt)

未完成包的 469 个 main／preload 文件、1,733 个 renderer 文件与 2 个桥接扩展文件逐字节匹配上述构建，24 个源码指纹也保持一致。这个比对只证明打入了正确内容，不能替代终端自检、整体签名或包运行验收。未完成目录已加说明，未启动或覆盖用户 App。[静态比对](assets/2026-11-28-code-themes-conversations/package-content-incomplete.json) · [打包失败原文](assets/2026-11-28-code-themes-conversations/verification/package-code-themes-offline.txt)

24 个源码及测试文件的前后指纹、完整快照差异与本轮补丁分开保存。中英文目录中的并发 WorkBuddy／Doubao 标签不纳入本轮补丁；真实 Git 索引未改动。[源码指纹](assets/2026-11-28-code-themes-conversations/source-changes.json) · [本轮补丁](assets/2026-11-28-code-themes-conversations/task-changes.diff)

之前的失败轮次保留在同一目录，均没有冒充通过。夹具修正覆盖原生聊天旧配置迁移、Tiptap 隐藏／发送后的实例与 DOM 差别、目录选择器初始化，以及 VS Code EditContext／扩展搜索与主编辑器的定位；没有为验收增加产品特殊分支。

## 怎么自己复核

使用包含本轮修改的应用，打开已有 Codex 会话并留下一段未发送草稿，再切到 Code。右侧应显示原历史与草稿，可继续发送；收起再展开、切回 Dravion 后仍应保持。让 Agent 修改当前项目文件，检查已打开文件的内容更新。

在 Code 顶部选择“主题”，先选择一个内置主题，再进入“浏览并安装主题”搜索 One Dark Pro。选择完成后切换模式或重新打开项目，检查主题仍保留。

自动复核需要 macOS ARM64、仓库指定的 Node 24／pnpm 12.18.0、已安装的固定 Code runtime、当前生产构建，以及本机回环端口和隐藏 Electron 启动权限。证据目录必须使用新名称。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-28-code-themes-conversations/run-check.py \
  --name electron-recheck --timeout 600 -- \
  node_modules/.bin/tsx \
  docs/reports/assets/2026-11-28-code-themes-conversations/verify-code-themes-electron.ts \
  out /private/tmp/dravion-code-theme-recheck-new --online-theme
```

恢复打包需要同一环境允许终端宿主的临时 Unix socket 自检。下面命令使用本机 Electron、保留原检查、输出到新的目录，不自动替换系统安装版；输出目录和回执名称均须尚不存在。该命令此前因自动审批超时没有开始。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-28-code-themes-conversations/run-check.py \
  --name package-code-themes-final --timeout 900 -- \
  node docs/reports/assets/2026-11-28-code-themes-conversations/package-app.mjs \
  dist/Dravion-20261128-code-themes-final app-package-final.json
```

只有打包回执为通过后，才运行默认的签名包内容比对，并把上述隐藏验证命令的 `out` 参数换成生成的 `.app` 完整路径。未完成包的位置为 `dist/Dravion-20261128-code-themes-offline/mac-arm64/Dravion.app`，随构建目录清理，不作为永久证据。

## 参考

需求、设计与来源记录可从以下入口追溯。源码沿用 Orca 原生工作台、ResizeHandle、会话和 Code 扩展桥。

- [R97 追加要求](../requirements.md#r97-code-themes-conversations-20261128)
- [OT 完成记录](../milestones/OT-desktop.md#code-themes-conversations-20261128)
- [ADR-077](../decisions.md#adr-077)
- [来源登记](../source-provenance.md#code-themes-conversations-20261128)
- [Code 工作台宿主](../../src/renderer/src/components/code-mode/CodeModeHost.tsx)
- [会话容器](../../src/renderer/src/components/terminal/workbench/TerminalWorkbenchContainer.tsx)

保留原分支 desktop/scheduler-visuals，未提交或推送，未覆盖其他任务的修改。
