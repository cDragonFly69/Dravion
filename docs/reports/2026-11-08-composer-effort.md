# 对话输入框思考等级

日期：2026-11-08。范围：R67，Bot、员工私聊、常驻群和项目任务输入区。

本文记录首轮交付；统一中文六档已由同日 [原生等级修订](2026-11-08-native-effort.md) 替代。当前选项按客户端与模型提供，并增加调用参数一致性验证。

## 1. 一句话结论

输入框现在可以直接选择思考等级，并同步到对应员工的默认配置。当前正式应用已经包含这个入口；群聊可按员工分别设置，已经开始的调用继续使用原等级。

## 2. 做完了什么

**输入框直接选择。** 菜单显示“思考 高”“思考 超高”等当前值，选项与员工设置统一为客户端默认、低、中、高、超高、最高。单个员工点开即可选择；多人群聊先选员工。Bot 未选回答员工时，等级菜单不可用。

**按实际收件人同步。** 私聊和常驻群输入 @ 后，菜单跟随点名员工；未点名时显示当前私聊员工或群成员。输入框更新只写员工的等级字段，保留模型、启用状态、职责和其他配置。员工设置保存等级后，普通会话和 Bot 同步显示，重启后保留。

**项目任务采用实际调用配置。** 活跃任务使用已有角色快照，输入框修改会同时更新本任务与员工默认；其他正在进行的任务保留各自配置。回答任务提问时，菜单对应提问员工。已结束任务继续聊天时使用员工当前等级，不改写历史任务快照。

本轮复用仓库内的胶囊菜单、输入框外壳、员工持久化与调度器重配置命令，没有新增第三方依赖。等级的原始值及客户端传参保持既有约定，具体模型支持范围没有扩大。

## 3. 验证边界

本轮没有调用真实模型比较推理效果。自动测试通过记录执行请求的等级验证传参；原生交互使用隔离数据，连接显式指定 CLI 和 `/usr/bin/false`。这两类证据不能证明某个服务商会接受全部六档。

原生实点覆盖 Bot、私聊、常驻群、待回答任务群及过程输入框。已结束任务聊天、第二席位和异步校验期间任务结束由自动测试覆盖，没有把它们写成全部经过原生点击验收。

## 4. 证据

**自动验证。** 本轮新增六项测试，覆盖持久化、只更新等级、私聊连续调用、Bot、常驻群、任务快照、第二席位以及校验期间任务结束。相关套件与既有超时回归共 24 项通过，耗时 4.420 秒。

原生全量登记 555 项，其中 553 项通过、2 项因真实服务端／专用夹具条件跳过。独立日志的全测试进程用时 38.706 秒，60 秒硬上限未触发。仓库 `npm run verify` 退出 0，边界、许可、类型检查和 231 项测试通过。见 [原生全量结果](assets/2026-11-08-composer-effort/native-independent.json)、[关键测试原文](assets/2026-11-08-composer-effort/test-results.txt) 和 [早期及仓库验证摘要](assets/2026-11-08-composer-effort/early-verification.json)。

首轮原生全量中，既有 `gracefulTimeoutKeepsItsTimeoutReason` 未及时观测到 `turn/interrupt`；单独复测和后续全量均通过，未改该测试。最初编译发现一个预览调用漏传员工参数，已补齐；最初新增 Bot 用例遗漏隔离知识库初始化，已按既有测试模式修正。共享测试日志一度被并行工作截断，最终采用独立日志重新跑完，未将残缺日志作为全量证据。

**原生窗口。** 下面是 1020×700 点窗口的隔离实机截图。验证了无员工时禁用、中文等级选项、输入框与员工设置双向同步、跨页草稿保留、@ 切换目标、多员工菜单、任务群与过程同步，以及浅色退出后深色重启保留“超高”。

![浅色 Bot 等级菜单](assets/2026-11-08-composer-effort/light-bot-menu-final.jpg)

![私聊显示超高并保留草稿](assets/2026-11-08-composer-effort/light-direct-final.jpg)

![深色 Bot 保留超高](assets/2026-11-08-composer-effort/dark-bot-menu-final.jpg)

任务过程截图见 [任务输入框](assets/2026-11-08-composer-effort/light-task-process.jpg)。员工与任务状态读取结果见 [隔离持久化核对](assets/2026-11-08-composer-effort/ui-persistence.json)：员工和活跃任务的工程师均为 `xhigh`，已结束任务快照仍是 `high`。员工设置同步与反向保存见 [员工设置 AX](assets/2026-11-08-composer-effort/employee-synced-ax.txt)、[返回会话 AX](assets/2026-11-08-composer-effort/employee-to-composer-ax.txt)。

**交付版本。** 本轮打包并严格验签的版本为 1.1.0／20261108143316，主程序 SHA-256 为 `1d4d31de6952e46ec0fd357e21beff65c43cfdf98387bb9bd033c64c228e3395`。隔离 QA 从该包复制并重新签名，三份主程序的机器代码段一致，见 [构建记录](assets/2026-11-08-composer-effort/build-result-final.json)、[QA 版本](assets/2026-11-08-composer-effort/qa-apps.json) 和 [代码段比对](assets/2026-11-08-composer-effort/qa-code-comparison.json)。

检查安装时，另一轮工作已经安装了较新的 1.1.0／20261108145011。本轮保留该版本，严格签名及运行路径核对通过，并在正式 Bot 中实际展开了六档思考菜单；没有用早期包覆盖新版，也没有更改真实员工等级。正式主程序 SHA-256 为 `fd2ed5c519f53a2b70e6fb25e26567f98d1996c2b0fc420bde180419392a4588`，见 [正式版本记录](assets/2026-11-08-composer-effort/installed-version.json) 和 [正式菜单 AX 摘要](assets/2026-11-08-composer-effort/installed-menu-ax.txt)。

本轮六份中间和验证应用已退出并移入废纸篓，见 [可恢复清理清单](assets/2026-11-08-composer-effort/cleanup.json)。正式应用、其他会话正在使用的包和用户数据保留。未启动调试浏览器。完整本轮构建与测试日志保留在 `platforms/desktop/.build/composer-effort-20261108/`，会随构建目录清理；上面的关键证据已经复制到报告目录。

## 5. 自己复核

打开 Bot 并选择回答员工，在输入框下方选择“思考 超高”；进入该员工设置，可看到“思考等级”为“超高”。反向修改员工等级需点击“保存设置”，再返回普通会话查看。群聊中输入完整 @ 员工名称后，菜单会只显示对应员工的等级。

在本仓库根目录、已安装 Xcode 与项目依赖的环境中运行以下命令，可重复自动验证。原生测试脚本在编译后施加 60 秒硬超时；执行时避免其他会话同时使用默认测试日志。

```sh
python3 platforms/desktop/Scripts/test.py
npm run verify
codesign --verify --deep --strict /Applications/Dravion.app
```

## 6. 参考

需求为 [R67](../requirements.md)，完整记录见 [前端阶段文档](../milestones/E-frontend-integration.md)。共享菜单位于 `platforms/desktop/Sources/Relay/RelayComposerEffort.swift`，统一等级定义和写入位于 `RelayCore/Models.swift`、`RelayCore/Persistence.swift` 与 `RelayCore/Scheduler.swift`；测试位于 `ReasoningEffortTests.swift` 和 `TaskChatTests.swift`。

本轮保留 `desktop/scheduler-visuals` 分支全部既有改动，未提交或推送。并行会话另有导航、提问卡等改动，未归入本轮功能；[源码基线](assets/2026-11-08-composer-effort/build-source-manifest.json) 为首轮打包前快照，[收尾文件摘要](assets/2026-11-08-composer-effort/changed-source-manifest.json) 为当前涉及文件，不将二者宣称为整个工作区与某个发布包逐字一致。
