# 导航与应用更新入口实施

日期：2026-11-08。范围：R65、ADR-051，以及截图中的平台注册地址错误。

## 1. 一句话结论

新版已安装到 `/Applications/Dravion.app`，窄图标栏、独立“应用”入口和短文案已生效。跨页恢复草稿后的连续回车重复发送已修复，私聊、Bot、任务输入及纯附件的隔离实机回归通过；日常应用停留在“应用”页，方便查看版本与更新操作。此前失败记录继续保留。

## 2. 做完了什么

左侧改为固定窄图标栏和一份内容侧栏。会话、员工、后台工作、知识库和交付复用各自已有的选择列表；进入设置后，设置菜单占用同一列。底部保留设置与本机工作空间，自动化和业务模块可从“更多”进入。

按照用户追加要求，侧栏与正文去掉重复页面名、口号和二级标题，设置长解释改为控件悬停帮助。会话分类与新建入口合并为一行；右侧只保留成员／轨迹／事件切换和关闭入口，成员数放在标签内。操作名称、真实错误和确认信息仍保留。

输入区也去掉常驻的长操作说明：私聊显示“发送消息…”，群聊显示“发送群消息…”，Bot 显示“说说你的想法…”。任务输入按当前状态显示“补充要求…”“回答问题并继续…”等短提示，发送按钮的帮助仍说明具体动作。

“应用”常驻图标栏并显示文字，可按全部、有更新、未安装和应用内更新筛选。安装、修复、升级与打开原应用更新继续使用已有更新器；切换页面使用同一个版本状态。原调度设置里的重复更新组件已移除，未知版本不会被标成“已是最新”。

截图中的区域用于让 Dravion 平台向这台 Mac 派任务，是可选功能。本机 Bot、员工和会话不需要登录平台。原默认地址误用了模型网关的 3300 和工具网关的 8090，验证码因此请求到了工具网关；默认值已集中修正为 API 18070、管理后台 18080。用户显式保存的自定义地址保持原值，错误说明保留服务端原文。

会话页同期由另一个用户会话实施 R66 的“聊天／项目任务”分类及按需详情，本轮保留并接入该改动。R65 的侧栏容器仍复用同一个 WorkbenchModel，不另建会话、员工或知识数据源。

## 3. 验证范围

自动测试已覆盖导航入口唯一性、应用状态筛选、默认与自定义端点，以及验证码／登录和设备注册的请求分流。键盘单测覆盖 Enter、Shift+Enter、组合输入、附件与输入历史；它不能替代真实 SwiftUI 输入框跨页恢复后的按键回归。

实机初轮确认跨员工、设置后，两行草稿能够完整恢复，但连续 Return 产生了重复消息；只增加发送确认与原生清空后，中间构建仍出现重复。根因有两层：键盘提交可能读到旧视图草稿，且消息落库后的调度错误会被误判成发送失败。最终提交读取原生编辑器当下文字，以消息事务的接受结果决定是否同步清空同一个输入框；后续调度错误仍正常显示。

解锁后在最终包中用 Shift+Return 输入两行，依次切到员工、设置、会话，两行草稿完整恢复。连续 Return 两次只落库一条，输入框同步清空；另一次长按 Return 1200 毫秒也只有一条。`@` 候选状态下 Return 只选择员工。停用员工时输入、附件和发送禁用，草稿保留，头部和详情状态同步，重新启用后恢复。

纯附件跨页后仍保留，连续 Return 只落库一条并清空附件栏。Bot 未选回答员工时保留草稿，选择员工后只接受一次；项目任务待回答及过程页的输入也各只写入一份指令。应用筛选、知识库搜索跨页保持。深色 1020×700 真窗口中详情抽屉、成员和事件可用；点击交接事件后收起抽屉并定位对应过程记录。记录见 [本轮实机验收](assets/2026-11-08-navigation-implementation/live-input-verification.json)；安装会话另有 [独立发送回归](assets/2026-11-08-desktop-install-cleanup/return-regression.json)。

隔离验证执行器均为 `/usr/bin/false`，没有调用真实模型，执行失败正常显示。正式应用只读核对了六个客户端及更新操作、默认平台地址和验证码图片／刷新控件；原先的验证码 404 未再显示，没有登录、注册设备或升级第三方客户端。系统拼音候选窗未能通过本轮按键模拟打开，因此该项仍未实机验证；已通过的原生组合态单元测试不替代它。

## 4. 证据

针对性测试通过，见 [测试记录](assets/2026-11-08-navigation-implementation/targeted-tests.json)。完整原生测试四个目标分别报告 22、68、454、2 项，两个既有用例按配置跳过；测试进程保留 60 秒硬超时，见 [原生测试摘要](assets/2026-11-08-navigation-implementation/native-tests.json)。

发送结果补测报告 25 项，24 项通过、1 项原有夹具测试跳过，5.595 秒，执行硬超时 60 秒。新增用例证明事务回滚返回拒绝、消息落库后的调度写盘失败仍返回接受且保留错误、无路由结果的自动化命令能够接受；见 [摘要](assets/2026-11-08-navigation-implementation/send-acceptance-tests.json) 和 [完整测试输出](assets/2026-11-08-navigation-implementation/send-acceptance-tests.txt)。

失败证据如实保留：[初次重复消息](assets/2026-11-08-navigation-implementation/enter-duplicate-before.json)、[中间构建回归](assets/2026-11-08-navigation-implementation/enter-intermediate-regression.json)。构建 `20261108023213` 签名和源码一致性检查通过，但连续回车未通过，因此没有安装；见 [构建记录](assets/2026-11-08-navigation-implementation/release-build.json)。

候选包 `1.1.0 / 20261108031016` 完成发送接受结果修复，见 [候选包记录](assets/2026-11-08-navigation-implementation/candidate-build.json)。继续精简输入框文字后，最终包为 `1.1.0 / 20261108031946`，严格签名检查通过，545 份输入源码构建前后一致，构建耗时 143.646 秒。主程序 SHA-256 为 `6e900f9c71810b3d2b44a89938b4ebc47929b608913252c02969e28858cbf51e`，见 [精简版构建记录](assets/2026-11-08-navigation-implementation/lean-build.json)。

另一个已获用户授权的安装会话于 2026-11-08 13:42（Asia/Shanghai）将同一包安装到 `/Applications/Dravion.app`，见 [安装报告](2026-11-08-desktop-install-cleanup.md)。本线程独立核对实际应用、进程路径与主程序摘要，确认和验收包一致；13:55 再次核对 545 份源码无变化，本线程 QA 进程为空。当前交付状态见 [最终核对](assets/2026-11-08-navigation-implementation/final-verification.json)。

仓库边界、许可、类型检查和 28 个文件的 231 项测试通过，见 [仓库验证](assets/2026-11-08-navigation-implementation/repository-verification.json)。完整原生日志位于 `platforms/desktop/.build/native-tests.log`，完整构建日志位于 `platforms/desktop/.build/navigation-bundle.log`，这些临时日志随构建目录清理；摘要证据保存在本报告同名目录。

最新签名包已生成浅色、深色、常规窗口和最小窗口的真实 SwiftUI 组件渲染，见 [渲染清单](assets/2026-11-08-navigation-implementation/lean-render.json)。这些图使用隔离示例数据，证明布局和短文案，不证明鼠标或键盘操作。最小窗口的离屏图仍有已知缓存细线，实际窗口的判定边界见 [R66 验证记录](assets/2026-11-08-session-layout/validation.md)。

![精简后的聊天与固定应用入口](assets/2026-11-08-navigation-implementation/lean-light-session-layout-chat.png)

![深色详情标签与员工启停](assets/2026-11-08-navigation-implementation/lean-dark-session-layout-wide-details.png)

实机截图分别保留 [连续回车后输入已清空](assets/2026-11-08-navigation-implementation/live-return-cleared.png)、[停用时保留草稿](assets/2026-11-08-navigation-implementation/live-disabled-draft.png) 和 [深色最小窗口](assets/2026-11-08-navigation-implementation/live-dark-compact.png)，均为隔离夹具。下图是正式安装版的“应用”页，裁去了顶部账户额度区域，不含用户聊天正文。

![正式版的应用与更新入口](assets/2026-11-08-navigation-implementation/installed-applications.png)

原 `light-settings.png`、`light-sessions.png` 属于中间构建。此前锁屏暂停时停止了隔离诊断进程，保留日常旧版，历史情况见 [清理记录](assets/2026-11-08-navigation-implementation/qa-pause-cleanup.json) 与 [暂停状态](assets/2026-11-08-navigation-implementation/pause-state.json)。锁屏阻塞现已解除，两个 QA 应用验证后均正常退出；最终状态以 [最终核对](assets/2026-11-08-navigation-implementation/final-verification.json) 和 [安装记录](assets/2026-11-08-desktop-install-cleanup/installation.json) 为准。

## 5. 用户怎么自己复核

打开 Dravion，左侧应显示窄图标栏；点击带文字的“应用”，可以查看客户端版本与更新操作。进入设置后应只出现一份内容侧栏；点击页头的侧栏按钮可以收起或恢复它。

在会话中输入一段未发送文字，切到员工、设置，再回到会话，检查原会话和草稿。Shift+Enter 换行；普通 Enter 发送。中文组词时，应先确认候选，不应提前发送。

自动复核需要完整 Xcode、已有依赖与打包所需的签名身份。在仓库根运行 `npm run verify`；在 `platforms/desktop` 运行 `python3 Scripts/test.py` 和 `python3 Scripts/bundle.py`。

## 6. 参考

本轮按用户确认的 [导航方案](../design/2026-11-08-navigation-sidebar.md)、[R65](../requirements.md) 和 [ADR-051](../decisions.md) 实施。设计预览保存在 [原设计报告](2026-11-08-navigation-proposal.md)，不作为原生交互验收证据。

实现集中在 `platforms/desktop/Sources/Relay/RelayNavigation.swift`、`RelayRootView.swift`、`RelayApplicationsView.swift` 与各页面原有列表，更新能力沿用 `RelayClientUpdates.swift`。平台默认值与请求行为由 `platforms/desktop/Sources/DravionKit/DravionRunner.swift` 和 `platforms/desktop/Tests/RelayCoreTests/DravionRunnerTests.swift` 约束。

工作保留在 `desktop/scheduler-visuals`，未提交或推送，保留其他未提交改动。
