# 多员工工作树协作、失败诊断与纸飞机修复

日期：2026-11-07。范围：R25、R29、R38、R57，以及 E5 本地工作树和本次前端入口。

## 1. 一句话结论

新版已安装，可以让员工在独立工作树中并发执行，由主理人审核后集成、测试，再合回原分支。纸飞机已在真实窗口中播放；账号权限错误会明确提示并停止无效重试，服务商的限制仍需使用有权限的连接解决。

## 2. 做完了什么

**多人协作。** 新建任务选择“工作树协作”，选择主理人、执行员工和项目即可派发。独立子任务分别使用本地分支；有依赖的任务等前置工作完成后才开始。员工完成后由应用提交代码，主理人每批读取固定提交的差异并审查，通过后才合入集成树。

集成树运行项目配置的真实测试，成功后才快进合回原分支。审查或测试后的提交发生变化会被拒绝；原分支后来有新改动、出现冲突或测试失败时保留现场，不强制覆盖。成功后只回收归属可核验的干净工作树，本地分支仍保留，不推送远端。核心实现是 `platforms/desktop/Sources/RelayCore/ParallelWorkspace.swift` 与 `Scheduler.swift`。

**为什么以前慢。** 原入口先让聊天员工转述派发，再进行规划与执行，增加了模型轮次；原并行写入同一目录，没有分支隔离。同一连接默认只有一个并发名额，多个员工共用它时仍会排队。部分配置错误还会被当作普通失败反复续接、换会话。

本次“单人直接执行”跳过聊天转述与规划；工作树协作每批集中审核，只带当前工作和直接依赖的有界摘要。已完成员工的输出与提交会持久化，一个员工失败不会把完成的同事也重新跑一遍。这些减少了可确认的额外调用；本次没有真实账号的速度或 token A/B 基准，不能给出节省百分比。

独立任务默认最多同时执行 2 项，仍遵守连接容量、Claude 文档／执行各一个席位、模型工作时段和预算。连接默认容量为 1；WorkBuddy App 的界面自动化全局一次一个调用。因此选中多人不代表每个账号都能同时运行。设置中的并发容量必须与实际连接能力一致。

**截图中的报错。** 已有记录显示两类上游拒绝：账户只允许 Codex 官方客户端，以及所选模型不属于账户可用分组。模型目录只是名称列表，不证明当前账户有调用权限；此前官方 CLI 对照成功，也不代表 Dravion 自有客户端身份被允许。

现在 Bot 显示中文原因、处理建议和可展开的原始详情，提供“检查连接”“配置后重试”“换个回答员工”。调度器将这两类错误归为配置问题，停止自动重试、换会话和自动换人；修正配置后从原步骤继续。实现位于 `platforms/desktop/Sources/RelayCore/ModelPolicy.swift` 和 `Sources/Relay/RelayAssistantView.swift`。

**纸飞机。** 任务会话右侧轨迹顶部新增“纸飞机”入口，可点“播放预览”，不产生任务或模型调用。真实移交仍会从原员工飞向接手员工；普通 Bot 聊天没有任务移交，因此不会自动飞。

实机发现两个阻断原因：AppKit 宿主的 `scenePhase` 一直被当作非活动状态，父容器的布局偏好值又覆盖了头像位置。现已复用统一的窗口活动状态，并累加锚点；刚发生的移交可以短暂等待头像布局。历史、离屏、非活动窗口及开启减少动态效果时不补播。

**安装与空间。** 正式版已替换到 `/Applications/Dravion.app`，版本 1.1.0，构建号 20261107024218。安装后已启动并检查工作树表单、轨迹入口和空闲状态。已清除旧包、重复发行包、QA 与可重建缓存，删除前合计约 3.80 GiB（按 `du` 口径）；用户数据、源码和真实任务工作树保留。

## 3. 没做完什么

真实供应商的多人并发和 token 节省比例尚未验收。当前记录中存在客户端及模型授权拒绝，重复发送不能解决；需要在连接设置选择服务商允许的接入方式和已获授权的模型，再运行真实任务。本次没有更改凭据、模型策略或伪装官方客户端身份。

自动处理 Git 冲突、远端 PR／CI 反馈、每个工作树的开发服务器管理不在本次本地提交与合并实现中，E5 仍为部分完成。冲突当前明确失败并保留工作树；如需继续该次运行，应先在保留的现场解决冲突。现有页面预览能力不等同于已管理每个工作树的开发服务器。

## 4. 证据

自动测试使用真实 Git 仓库和实际 shell 测试进程，模型调用使用可控制的替身。它证明调度、隔离、审查顺序和失败保护，不证明真实模型的代码质量或供应商并发能力。

| 验证 | 结果与范围 |
| --- | --- |
| [原生测试摘要](assets/2026-11-07-parallel-worktrees/native-test-results.txt) | 486 项通过：22 WorkBuddyBridge、49 RelaySession、413 RelayCore、2 RelayBrowser；测试进程组硬上限 60 秒 |
| [根仓库验证](assets/2026-11-07-parallel-worktrees/root-verify-results.txt) | 边界、来源许可、类型检查及 231 项测试通过 |
| 工作树调度用例 | A／B 同时执行峰值 2，C 等待依赖；两批审查，共 6 次模型替身调用；单人幂等派发只需 1 次执行调用 |
| 失败用例 | 冲突、脏基线、敏感路径、伪造归属、审查后改动、测试后改动、原分支变化、失败恢复不重跑已完成同事 |
| [安装清单](assets/2026-11-07-parallel-worktrees/build-manifest.json) | 正式 App 与 Widget 严格签名验证通过，包含版本、可执行文件哈希及源码指纹 |
| [界面验收记录](assets/2026-11-07-parallel-worktrees/validation.md) | 浅深色原生窗口、实际播放及正式安装后入口检查 |
| [清理记录](assets/2026-11-07-parallel-worktrees/cleanup.json) | 删除范围、删除前占用及清理后检查 |

本次可执行文件 SHA-256 为 `098e34bba59cc15f8dc0ceb71ea91786e0dfbc3e460262d41afaabcfbea5387b`。Xcode 曾输出模拟器版本不匹配警告；macOS 应用和 Widget 构建成功，签名验证通过。

以下截图来自实际运行的隔离 QA 应用，消息明确标识为夹具，执行器不调用真实模型。纸飞机截图捕获的是点击预览后的真实动画帧；自动移交触发、去重与布局等待由回归测试补充证明。

![浅色工作树协作表单](assets/2026-11-07-parallel-worktrees/light-worktree-composer.png)

![深色工作树协作表单](assets/2026-11-07-parallel-worktrees/dark-worktree-composer.png)

![深色真实纸飞机播放帧](assets/2026-11-07-parallel-worktrees/dark-plane-flight.png)

另有 [浅色播放帧](assets/2026-11-07-parallel-worktrees/light-plane-flight.png)、[浅色错误提示](assets/2026-11-07-parallel-worktrees/light-bot-access.png)、[深色错误提示](assets/2026-11-07-parallel-worktrees/dark-bot-access.png) 和 [滚动到表单底部](assets/2026-11-07-parallel-worktrees/light-composer-bottom.png)。正式账号的消息和数据文件未复制到证据目录。

## 6. 怎么自己复核

打开已安装的 Dravion，在“新建任务”中选择“工作树协作”。前置条件是已配置可调用的员工、干净且已有提交的 Git 根目录，以及项目的实际测试命令；派发成功后，在任务“过程”中展开工作树信息，可以查看分支、提交、审核、合并和测试提交。

进入任一任务会话，展开右侧“纸飞机”，点击“播放预览”可直接检查动效。应用需处于活动状态，系统减少动态效果需关闭。该操作不消耗模型 token。

源码验证需本机 Xcode／Swift、系统 Git、项目 Node 依赖和已准备的桌面 sidecar。已删除的编译缓存会在执行时重新生成；若缺少依赖，先按仓库安装说明恢复依赖，再执行以下命令。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py
```

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
codesign --verify --deep --strict /Applications/Dravion.app
shasum -a 256 /Applications/Dravion.app/Contents/MacOS/Relay
```

## 7. 参考

需求、实现约定和阶段记录已同步，未将本地工作树实现标成 E5 全部完成。

- [需求 R25／R29](../requirements.md)、[ADR-046](../decisions.md)、[源码来源](../source-provenance.md)。
- [数字员工阶段完成记录](../milestones/E-digital-workforce.md)、[前端完成记录](../milestones/E-frontend-integration.md)。
- [桌面实现约定](../../platforms/desktop/IMPLEMENTATION.md)、[工作树服务](../../platforms/desktop/Sources/RelayCore/ParallelWorkspace.swift)、[并发回归用例](../../platforms/desktop/Tests/RelayCoreTests/ParallelWorkspaceTests.swift)。
- [上一轮官方 CLI／Dravion 接入对照](2026-11-06-handoff-plane-and-merge.md)。

代码保留在原分支 `desktop/scheduler-visuals`，没有为本次开发切分支、提交或推送。打包包含工作区已有改动；本次没有覆盖或清理用户源码。
