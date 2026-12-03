# U 项目群聊与圆形 Bot 入口

日期：2026-11-12。范围：R92、ADR-067，延续 R89 的界面调整，并修订 R90 的私人 Bot 协作边界。

## 1. 一句话结论

私人 Bot 是主要入口，其他员工也能为当前任务主动组织受控项目群协作。首页保留 Bot 头像和名字，悬浮背景改为圆形；员工与项目群聊通过二级导航切换。Mac 签名包已经通过隔离验收，尚未替换正在使用的安装版，也没有调用真实模型。

## 2. 做完了什么

### 首页更圆润，分类更明确

Bot 固定在分类页签上方，外层磁贴不再绘制方形背景，悬浮和选中层贴合头像圆形。员工行使用 16px 圆角，保留已有工作状态、头像反馈和键盘焦点。

二级导航是“员工／项目群聊”，不是部门。切页签只筛选左侧列表，不切走正在看的会话、不清除草稿；原有群、项目、任务和深链继续打开原实体。员工设置中的旧分组仍保留，显示文字改为“员工分组”。此前的项目图标和知识库工作台不重复重做。

实机验收发现，私人 Bot 没有上游的 chief/defaultBot 标签时会落入普通置顶列表。现在按 Dravion 的真实私人身份确定顶部入口，不伪造员工职责，也不因旧分组偏好丢失其他员工；组件测试覆盖了这个问题。

### 私人 Bot 和员工都能发起协作

收到本轮用户任务后，私人 Bot 或普通员工可以提出群名、项目目标和具体分工。支持工具的连接使用 project_team；其他连接使用本轮明确提供的输出协议，两者共用同一宿主校验，不在失败后偷偷换通道。

群、成员和分工在原数据库事务中保存，分工仍进入原 assignment 队列。协作者结束后只唤醒负责人一次汇总；私人 Bot 的初轮完整聊天背景不会复制到群，也不会把其他待回复消息混入协作汇总。私人身份仍不进入普通员工名单，旧 route／route_work 没有重新开放。

### 控制和开销都能看见

协作只使用已经选择的工作项目，未绑定时要求先选择，不让模型自行创建目录。成员继承发起人的权限边界，原模型、思考等级、工作时间、暂停、席位和项目锁保持不变。

每条用户任务最多邀请两人，最多四次托管执行调用，包含安排、执行与一次汇总。子分工不再拉人，不广播唤醒全员，不用额外模型轮询维持聊天。调用次数不等于模型内部 API 次数，也不是精确 token 硬限；没有上报的用量会单列，不当作零。

“Dravion 功能”的“调度设置”统一管理协作开关、邀请人数和允许名单。群顶部显示状态、分工、开销和“停止协作”；停止先保存门控，再取消实际归属的调用。外部执行尚未确认结束时保留保护，不自动重发或伪装已停。

## 3. 没做完什么

主动协作的宿主实现目前在 Mac，Windows 尚未接入；不支持的宿主不会显示可用的协作控件。Windows 需要单独实现与实机验收，本轮没有用 Mac fixture 冒充 Windows 通过。

本轮不调用真实模型、不读取真实用户会话，因此没有验证模型在实际项目中的选人质量，也没有声称具体 token 节省比例。真实复核需使用你已授权的项目与模型配置；本轮没有替换正在使用的安装版。

## 4. 证据

测试日志保存在仓库内，不依赖临时目录。原生测试覆盖私人 Bot 与普通员工、唯一汇总、权限和名单、幂等、预算、递归拒绝、停止、未确认调用、无广播以及 MCP 租约撤销。

| 检查 | 结果与证据 |
| --- | --- |
| 根仓库 npm run verify | 50 个文件、567 项通过，15.27 秒；边界、许可、架构与类型检查通过。[日志](assets/2026-11-12-project-team-navigation/verify.txt) |
| 桌面客户端测试 | 21 个文件、319 项通过，0.867 秒。[日志](assets/2026-11-12-project-team-navigation/client-tests.txt) |
| 导航组件专项 | 26 项通过，2.67 秒，覆盖真实私人身份、分组兼容、工作反馈、深链、草稿、搜索与键盘操作。[日志](assets/2026-11-12-project-team-navigation/sidebar-tests.txt) |
| 原生专项 | 5 个 suite、74 项通过，9.907 秒；测试进程组硬上限 60 秒，不包含编译时间。[日志](assets/2026-11-12-project-team-navigation/native-tests.txt) |
| 桌面类型检查 | 退出码 0。[日志](assets/2026-11-12-project-team-navigation/typecheck.txt) |
| 签名包项目协作专项 | 9 组检查通过，覆盖建群、唯一汇总、停止、设置、浅深色、窄窗口与清理。[逐项结果](assets/2026-11-12-project-team-navigation/result.json) |
| 同一签名包旧页面回归 | 8 组检查通过，覆盖项目图标、员工分组、知识库总量与阅读、过程头像位置和清理。[逐项结果](assets/2026-11-12-project-team-navigation/ui-refinement/result.json) |

正常协作样例用了三次托管调用，生成一项分工和一次汇总。停止样例用了两次调用，正在运行的协作者确实取消，未再产生汇总。两组验收使用真实 Electron 窗口、真实 RelayCore 宿主和隔离执行器，不表示原生全部测试或真实模型已通过。

### 签名包与清理

构建号为 20261112155434，开发签名和原生宿主、小组件校验通过；未公证。包位于 `apps/desktop-client/.build/project-team-package/mac-arm64/Dravion.app`，属于可清理的构建产物；可长期查阅的 [构建摘要](assets/2026-11-12-project-team-navigation/package-build.txt)、[签名结果](assets/2026-11-12-project-team-navigation/signature.txt) 和 [哈希及运行记录](assets/2026-11-12-project-team-navigation/validation.json) 已保存在仓库。

打包曾两次因并行会话改变原生构建记录而明确停止。原生 Release 构建已完成后，在空闲时从桥接组件开始续跑原有打包脚本；没有手改构建记录或跳过校验。两次最终 smoke 均正常退出并删除临时业务数据，调试端口 60776、61455 已确认不再监听。

### 界面截图

下面是同一签名包的浅色首页和深色协作群，截图前让有限过渡完成，避免把切换主题的中间帧当成最终外观。圆形背景、员工行圆角及减少动态效果另外经过自动断言。

![浅色首页的圆形 Bot 与二级导航](assets/2026-11-12-project-team-navigation/home-rounded-light.png)

![深色项目群的协作状态与分工](assets/2026-11-12-project-team-navigation/project-team-dark.png)

其他截图包括 [浅色协作群](assets/2026-11-12-project-team-navigation/project-team-light.png)、[980px 窄窗口](assets/2026-11-12-project-team-navigation/project-team-narrow-dark.png)、[协作设置](assets/2026-11-12-project-team-navigation/project-team-settings.png) 和 [知识库工作台](assets/2026-11-12-project-team-navigation/ui-refinement/knowledge-workspace-light.png)。这些是隔离样例，不是你的真实项目或聊天内容。

## 6. 怎么自己复核

前置条件是 Apple Silicon Mac、已安装仓库锁定的 npm 依赖、Xcode 和可用的开发签名证书。下面的 smoke 使用临时 fixture、真实宿主与本地执行器，不调用模型；结束后关闭本次窗口和调试端口，并清理临时数据。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
npm run test:sidebar --workspace @dravion/desktop-client
npm test --workspace @dravion/desktop-client
python3 platforms/desktop/Scripts/test.py --locked \
  --filter 'ProjectTeamTests|ConversationRoutingTests|PersonalAssistantTests|AssistantInboxTests|CapabilityDiscoveryTests' \
  --log /tmp/dravion-project-team-recheck.txt

cd apps/desktop-client
npm run package:mac -- --config.directories.output=.build/project-team-package
DRAVION_SMOKE_BINARY="$PWD/.build/project-team-package/mac-arm64/Dravion.app/Contents/MacOS/Dravion" \
DRAVION_SMOKE_OUTPUT="$PWD/../../docs/reports/assets/2026-11-12-project-team-navigation/recheck" \
node scripts/smoke-electron.mjs --project-team
```

构建前应让其他会话的原生构建结束，避免争用共享 SwiftPM 目录。构建记录发生变化时脚本会明确失败，应在空闲后重跑，不能删除校验或修改记录假装成功。

要在真实项目里使用，需先自行退出旧版 Dravion，再打开新的签名包。点击私人 Bot 头像，选择“工作项目”，回到聊天发送任务；已有员工使用自己配置的默认项目。项目群会出现在“项目群聊”页签中。

## 7. 参考

本轮沿用原宿主和已导入的前端组件，不增加第二套调度器或用量账本。完整完成记录见 [U 阶段](../milestones/U-universal-desktop.md)的“圆形 Bot 与受控项目群协作完成记录”，需求与边界见 [R92](../requirements.md) 和 [ADR-067](../decisions.md)。

核心实现在 `platforms/desktop/Sources/RelayCore/Workforce/ProjectTeam.swift`，界面胶水在 `apps/desktop-client/renderer/ProjectTeamControls.tsx` 与 `SidebarWorkspaceTabs.tsx`。来源与补丁摘要见 [源码登记](../source-provenance.md) 和 `third_party/openmausbot-ui/patch-manifest.json`。

保留 `desktop/scheduler-visuals` 分支及其他会话已有改动；没有提交、创建分支、创建 worktree 或推送。
