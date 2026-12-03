# Orca 上游修复、新版安装与旧构建清理

日期：2026-11-29（Asia/Shanghai）。范围：R97、OT 桌面阶段。

## 1. 当前结论

新版本已经构建、验证并安装，日常运行还没有切换到新版。上游采用选择性修复，保留现有 Dravion 功能。大部分旧构建已删除；另一套旧版仍拒绝正常退出，切换运行版本和剩余清理等待确认未保存内容。

## 2. 做完了什么

**上游更新。** 官方 main 固定到 `6dfc048549b70319ce10c1006764557e9d44085e`，提交时间为 11 月 29 日 03:56:59；04:10:36 核验时正式版为 v1.4.281。审阅相对完整基线的 940 个提交、6,115 条路径变更，选入 13 个修复；本包不宣称完成整个 v1.4.281 的迁移。

修复包括终端粘贴与按键顺序、Codex 日志行内存上限、Claude 切账号与额度状态、会话解析缓存、远程中文文件名、消息缩进与 emoji、Bot MCP 请求头，以及 macOS GPU 渲染。保留 Dravion 的受管代理规则，没有导入可能绕开选定代理的 fallback。[补丁及适配清单](../../config/dravion-upstream-patches.json)记录完整来源和未采用原因。

**接续账号修复。** 另一会话因服务端 429 停止，本轮保留其 13 个文件的修改，并完成新包里的添加、取消、失败重登、成功重登和重载检查。登录过程使用合成 CLI 身份，真实 OAuth 和模型请求均为 0。[账号修复报告](2026-11-29-codex-account-add.md)说明能力及验证边界。

**安装和清理。** 新版位于 `/Applications/Dravion.app`，版本为 `1.4.214-local.20261129.orca-refresh`，ARM64、本机 ad hoc 签名。旧 0.1.0 系统安装版正常退出后已删除；新包由构建目录移动到安装目录，没有另留一份新包。

已删除 50 个旧构建／缓存目录、旧系统安装包，以及本轮临时上游克隆和隔离 Git 目录，按 du 分配量合计约 26.68 GiB。磁盘可用空间从约 280.02 GiB 增至 305.03 GiB，净增约 25.01 GiB；APFS 克隆、共享页及同期写入会影响实际差额，因此不把 du 合计当作精确释放量。

账号、聊天、Code profile、扩展、源码、工作树和报告证据均保留。当前依赖链接到 `/private/tmp/dravion-orca-pnpm-store`，该 store、Node 工具链和 Code 运行时也保留，避免破坏开发环境或下次全部重新下载。

## 3. 没做完什么

**旧进程仍未退出。** `1.4.214-local.20261128.free-model-routing` 收到两次 macOS 正常退出请求后仍在运行。此前的同进程诊断已发现 Code 桥接未激活、未保存状态未知，本轮没有绕过保护或强杀。该进程还持有其他 6 个旧包的只读归档句柄，因此一共保留 7 个旧构建目录，约 9.36 GiB。需要用户确认没有未保存编辑／正在运行的任务后，才能安全结束旧进程并删除这些目录。

**整体验证门禁未全部通过。** 本次增量门禁 45 类中 37 类通过，类型、lint、格式、关联测试和导入边界通过；8 类失败涉及同步文件／SQLite 调用、阻塞 helper、固定定时器、翻译覆盖／目录／提取及 React 编译兼容。原输出保留，没有放宽 baseline。

失败不能全部归为历史问题：接续账号修复增加了受管目录 marker 的同步读取，并把 3 个既有阻塞调用搬到新的登录文件，使 helper 基线超限。功能验证通过，但这项静态性能债尚未消除；本轮未把同步镜像整体改成异步，以免扩大账号配置和启动行为的变更范围。

本包未公证或公开发布；Windows、Linux、远程主机和真实供应商授权没有在本轮复验。上游的大规模移动端、国际化及 lazy-load 重构没有全量合入。

## 4. 证据

全部关键回执和截图位于仓库报告资产目录。构建目录会清理，下面的证据链接不会依赖已删除的 App。

| 检查                  | 结果                                           | 原始证据                                                                                                                                                                 |
| --------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 定向回归              | 19 文件／55 项通过                             | [结果](assets/2026-11-29-orca-refresh-release/verification/target-tests.txt)                                                                                             |
| 增量门禁              | 37／45 类通过，8 类失败保留；47.885 秒         | [完整输出](assets/2026-11-29-orca-refresh-release/verification/gate.txt)                                                                                                 |
| 桌面、Web 构建        | 19.368 秒、2.216 秒，退出 0                    | [桌面](assets/2026-11-29-orca-refresh-release/verification/build-electron.result.json)、[Web](assets/2026-11-29-orca-refresh-release/verification/build-web.result.json) |
| 标准打包              | 38.970 秒；真实 PTY 自检及签名通过             | [回执](assets/2026-11-29-orca-refresh-release/verification/package-approved.txt)                                                                                         |
| 包内容                | 1,339 renderer、468 main、1 preload 与构建一致 | [检查](assets/2026-11-29-orca-refresh-release/package-result.json)                                                                                                       |
| Codex 账号            | 5 个流程通过，12.678 秒；无真实登录和模型请求  | [包内结果](assets/2026-11-29-codex-account-add/packaged-app-result.json)                                                                                                 |
| Code 会话、草稿、主题 | 10 项通过，20.103 秒；无页面异常               | [结果](assets/2026-11-29-orca-refresh-release/packaged-code-session/code-themes-electron-result.json)                                                                    |
| Code 退出             | Restricted Mode 下正常退出，7.972 秒           | [结果](assets/2026-11-29-orca-refresh-release/packaged-code-exit/result.json)                                                                                            |
| 安装、清理            | 新安装验证通过；保留占用项                     | [安装](assets/2026-11-29-orca-refresh-release/installation.json)、[删除回执](assets/2026-11-29-orca-refresh-release/cleanup-result.json)                                 |

包 `app.asar` SHA256 为 `a5a5c4fa0a503c47793dde93aa7727c32b8ad27325fdc746ace3022bceee7a0e`。安装前后严格签名与指纹一致。隐藏 Electron 实测 GPU 合成、WebGL 为 enabled，Skia Graphite 为 enabled_on，旧禁用开关不再存在。

以下是 1440×960 隐藏窗口的真实渲染，右侧第二次合成回复进入原会话，草稿保留。它证明包内界面和持久化链路，不证明线上模型质量。

![Code 与原会话同步](assets/2026-11-29-orca-refresh-release/packaged-code-session/03-right-dock-scripted-reply.png)

首次打包因沙箱禁止临时 socket 失败，已有授权下重试通过。清理首次自动审批超时，重试获准后执行；未将超时视作不安全或绕过占用检查。[首次打包](assets/2026-11-29-orca-refresh-release/verification/package.txt)、[正常退出尝试](assets/2026-11-29-orca-refresh-release/quit-old-apps.json)、[第二次尝试](assets/2026-11-29-orca-refresh-release/quit-old-apps-retry.json)均保留。

## 5. 需要确认的问题

剩余工作只涉及仍运行的旧版及其占用文件。请确认旧版没有需要保留的未保存编辑和正在执行的任务；如果还有，就保留旧版，先在其中保存后正常退出。确认前不会强制终止。

## 6. 自己复核

在本机终端可直接检查安装版本、签名和归档指纹。这些命令不会启动应用或访问账号。

```sh
/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' /Applications/Dravion.app/Contents/Info.plist
codesign --verify --deep --strict /Applications/Dravion.app
shasum -a 256 /Applications/Dravion.app/Contents/Resources/app.asar
```

查看删除清单与未删除原因可打开 [cleanup-result.json](assets/2026-11-29-orca-refresh-release/cleanup-result.json)。新版已经安装，但没有启动日常 profile 或抢占前台；先结束仍运行的旧版，再从应用目录打开，避免单实例机制继续复用旧进程。

## 7. 参考

需求与完成记录分别在 [R97](../requirements.md#r97-orca-refresh-release-20261129)和 [OT](../milestones/OT-desktop.md#orca-refresh-release-20261129)。[来源登记](../source-provenance.md)、[官方核验](assets/2026-11-29-orca-refresh-release/upstream.json)、[源码差异](assets/2026-11-29-orca-refresh-release/source-changes.diff)提供追溯依据。

保留原分支 `desktop/scheduler-visuals` 及所有已有迁移改动，未提交、推送、创建分支或 worktree。真实 Git index 指纹保持不变；生产源码与门禁时的指纹一致。[最终检查](assets/2026-11-29-orca-refresh-release/final-inspection.json)和[最终清点](assets/2026-11-29-orca-refresh-release/inventory-after.json)已保存。本轮临时 Git 副本已清除，原门禁快照的临时 ref 不再可直接重跑；源码差异与原命令输出永久保留。
