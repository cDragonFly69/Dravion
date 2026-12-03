# R92 项目群协作专项验收

macOS 新工作区已能从普通聊天邀请两位同事，收齐回执后由负责人完成一次只读汇总。群里能看到同事的回执和负责人的署名汇总，负责人的私人过程和文件快照留在原会话。

## 用户能看到的变化

负责人可以通过本轮 MCP 工具或明确提供的建群声明安排同事。重发原消息、重复提交同一提案、重启后重收回执，都只产生原来的一组分工和一次汇总。没有绑定项目时，聊天会提示先选项目。

真实本地 DSH 的负责人安排、两位协作者和负责人汇总共占四次托管调用。合成模型收到五次请求，其中安排阶段有两次，只有这两次提供建群工具。DSH 把文件权限固定在原生会话配置中，因此可写的初轮和只读的汇总使用不同原生会话，两个结果仍属于原聊天。

群内可以提及私人 Bot，也可以停止归属于该群的调用。协作者在快照捕获期间失去只读权限时，宿主关闭快照并阻止启动执行器。用户确认一项状态未知的调用已经停止后，已用调用次数仍保留。

## 验证范围

macOS 使用仓库构建的 Release 宿主和真实本地 DSH，模型响应来自回环服务。Windows 以 `win32` 平台参数验证能力隐藏和命令拒绝，未在 Windows 实机运行。真人账号和远端模型均未参加本次验收。

## 证据

以下测试均使用隔离工作区。每组设置了 60 秒进程组硬超时，耗时包含 npm 启动。

| 验证 | 结果 | 原始记录 |
| --- | --- | --- |
| 正常聊天、建群、停止、重复回执、归属与平台边界 | 15 项通过，4.58 秒 | [项目群专项](assets/2026-11-18-three-tasks-continuation/r92/final-project-teams.txt) |
| 共用 MCP 客户端夹具的工具和员工技能 | 15 项通过，4.62 秒 | [工具和技能](assets/2026-11-18-three-tasks-continuation/r92/tools-skills.txt) |
| 真实 Swift 宿主、本地 DSH、原生能力及旧工作区迁移续聊 | 8 项通过，22.67 秒 | [macOS 系统集成](assets/2026-11-18-three-tasks-continuation/r92/native-dsh-fixed.txt) |
| 桌面 TypeScript 类型检查 | 通过，1.71 秒 | [命令与退出码](assets/2026-11-18-three-tasks-continuation/r92/final-desktop-typecheck.result.json) |

最初的 Debug 宿主早于工具名单修复，运行时拒绝了新增的建群租约。在包含修复的 Release 宿主上，旧工作区迁移续聊独立通过。第一次 Release 运行又发现 DSH 不能将可写会话改成只读，测试保留了两位协作者成功、汇总失败的记录。[当时的宿主指纹](assets/2026-11-18-three-tasks-continuation/r92/native-host-identity.json) · [旧数据续聊](assets/2026-11-18-three-tasks-continuation/r92/native-migration-release.txt) · [修复前的汇总回执](assets/2026-11-18-three-tasks-continuation/r92/native-dsh-release.txt)

## 如何复核

在装好工作区依赖、Xcode 和本地 DSH 组件的 Mac 上，从仓库根目录执行以下命令。构建脚本会记录本次生成的宿主目录。多个构建共用同一目录时，也可以用 `DRAVION_DSH_DESKTOP_NATIVE_DIR` 选择已构建的宿主。

```sh
npm run build:native -w @dravion/desktop-client
npm test -w @dravion/desktop-client -- test/workspace-project-teams.test.ts
npm test -w @dravion/desktop-client -- test/workspace-tools.integration.test.ts test/workspace-skills.test.ts
DRAVION_DSH_DESKTOP_INTEGRATION=1 npm test -w @dravion/desktop-client -- test/workspace-system.integration.test.ts
npm run typecheck -w @dravion/desktop-client
```

归档的执行命令、宿主目录和硬超时可在[系统测试回执](assets/2026-11-18-three-tasks-continuation/r92/native-dsh-fixed.result.json)中核对。结果对应[需求 R92](../requirements.md#2026-11-12-圆形-bot-入口与受控项目群协作r92)和[协作决策 ADR-067](../decisions.md#adr-067私人-bot-与员工共用受控项目群入口2026-11-12accepted)。[项目群宿主](../../apps/desktop-client/host/workspace-project-teams.ts) · [原生集成用例](../../apps/desktop-client/test/workspace-system.integration.test.ts)
