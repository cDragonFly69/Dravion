# 会话侧栏与双向翻译入口

日期：2026-11-21。范围：U 阶段，细化 R29／R82／R96。

## 1. 一句话结论

右侧统一侧栏、网络页和一键中英翻译已完成并安装，Dravion 已重新打开。翻译无需另行配置，沿用当前对话模型，中文输入译成英文发送，英文回复自动显示中文。

## 2. 做完了什么

**收起时一个入口，展开后直接切页。** 右上角保留一个侧栏图标，工作资料、浏览器、网络、终端和会话工具在面板顶部切换；当前会话有轨迹、参考文档或文件变更时显示对应入口。终端移入侧栏，切换页面仍保留真实 shell 与输出。

开合参考本机 Muyu 的 240ms 曲线，内部内容保持展开宽度，收起完成后才卸载。复用原有宽度拖动与记忆，默认宽度仍为 400px；窄窗口改为覆盖式面板。顶部选中标记、键盘左右切换、Esc 与焦点返回均已接入。实现集中在 `apps/desktop-client/renderer/right-panel.tsx`。

**网络页显示实际记录。** 可以查看目标地址、端口、来源、开始时间、耗时和完成或失败状态，并筛选、展开详情。数据每次读取完成后间隔 1500ms 更新，离开页面停止刷新；最多保留 500 条窗口内存记录，不保存请求路径、查询参数、正文或凭据。采集器位于 `apps/desktop-client/electron/network-monitor.ts`。

**“完全访问”旁新增翻译气泡。** 使用现有 Languages 图标加气泡轮廓，点击即开启，再次点击关闭，无需配置。开启后使用当前对话模型，将中文输入译成英文再发送，英文回复自动显示中文。原文切换和失败保留草稿复用原有流程，位于 `apps/desktop-client/renderer/translation.tsx`。

浏览器切页只暂停显示，返回仍是原标签；改变聊天继续撤销旧会话页面。操作授权在隐藏时撤销，既有只读任务保持原来的有界等待。侧栏处于设置弹窗之下，各内容页共用 Esc 处理，避免一次按键同时关闭两层界面。

## 3. 未覆盖的范围

网络页当前覆盖 Dravion 应用窗口和内嵌浏览器请求。Muyu 的代理连接、外部执行器进程、路由与字节流量没有接入本次采集器，界面明确显示“未采集”，不能把此页当作全系统或模型调用的完整流量监视器。

本次翻译验证使用隔离账号和合成回复，没有调用真实账号或收费模型，因此不证明模型翻译质量。实际使用时沿用当前对话模型及账号；本机 Codex 的项目和员工提示不进入翻译请求，原登录配置中的全局指令仍会加载。本机验收为 macOS；Windows 和 Linux 未做实机验收。

## 4. 证据

验证使用隔离业务目录，测试结束关闭应用、浏览器、终端及回环服务。截图来自实际 Electron 窗口；翻译流程使用真实前端、HTTP 与 Workspace 存储，模型结果为明确的合成夹具。

| 验证 | 结果与覆盖 | 证据 |
| --- | --- | --- |
| 免配置翻译专项 | 155 项宿主、36 项界面／草稿通过，含当前对话模型、首次点击、旧配置与旧草稿兼容 | [共同验证](assets/2026-11-21-one-click-translation/final-regression/verification.json) |
| 本机 Codex 翻译 | 使用最终包宿主和真实客户端连接合成接口，未提供工具、未带项目或员工工作指令，模型保持 | [包内协议回执](assets/2026-11-21-one-click-translation/final-packaged-native/protocol/native-cli.json) |
| 网络采集回归 | 3 项通过，成功/失败状态、脱敏、上限、会话隔离与监听清理 | [整库原始输出](assets/2026-11-21-one-click-translation/repository/repository-tests-4.txt) |
| 预览键盘回归 | 28 项通过，原预览与文件变更的关闭行为 | [结果](assets/2026-11-21-right-panel-translation/panel-keyboard.json) |
| 原生浏览器 | 27 组通过，标签和表单保留、遮挡、操作撤权、只读任务恢复 | [结果](assets/2026-11-21-right-panel-translation/browser-final.json) |
| 双向翻译全流程 | 4 组通过；首次点击、重复发送、刷新及关闭重开保留译文、回复译回与失败保留；4 次合成模型调用 | [最终包结果](assets/2026-11-21-one-click-translation/final-packaged-ui/ui-smoke.json) |
| 整库校验 | 同一 verify 检查链分四片执行，1,584 项通过、1 项既有跳过，边界、许可、架构与类型通过；每组硬上限 60 秒 | [共同整库结果](assets/2026-11-21-one-click-translation/repository-final/verification.json) |
| 侧栏与一键翻译组合 | 真实 Electron 窗口8组检查通过，含浅深色、窄窗口、动画、浏览器、PTY和进程清理 | [开发构建结果](assets/2026-11-21-right-panel-translation/desktop-one-click/result.json) |
| 侧栏签名包 | 同一8组检查通过，含真实浏览器、PTY、设置层级及首次一键启用 | [最终包结果](assets/2026-11-21-right-panel-translation/packaged-final/result.json) |

初次高并发整库运行有一项既有 Codex 账号用例等待超时，单独重跑和降低并发后的完整检查通过，未改其断言。[首次输出](assets/2026-11-21-right-panel-translation/repository-final/verification.json)与[单项复核](assets/2026-11-21-right-panel-translation/account-recheck.json)保留。

第一份签名候选在真实设置窗口中发现侧栏层级遮挡，未安装。修正层级及共享 Esc 后重新构建，[拒绝记录](assets/2026-11-21-right-panel-translation/package/rejection.json)保留；失败候选副本已删除。

第二份候选构建期间，共享翻译模块正在改为无需配置，构建前后源码摘要不一致，打包守卫拒绝该候选。候选未安装且已删除，[源码变化与清理记录](assets/2026-11-21-right-panel-translation/package-final/rejection.json)保留。旧翻译配置的测试与截图仅作历史记录，当前验收采用上表中的免配置流程。

最终共同构建 `20261121191010` 已安装到 `/Applications/Dravion.app` 并重新打开，包含本机连接与翻译重新开启修正。4,094个输入构建前后及交付时完全一致，严格签名通过；本轮27份侧栏与接线文件保持已验收摘要。复用共同包与安装，没有重复打包或再次安装；[独立交付复核](assets/2026-11-21-right-panel-translation/shared-delivery.json)记录完整来源与截图摘要。

安装前后320条消息、139项分工及配置、知识库和附件摘要一致，数据库检查正常，正式进程没有调试参数，见[安装回执](assets/2026-11-21-one-click-translation/installation-final.json)。测试应用、终端、临时数据与调试端口已回收，[最终夹具清理](assets/2026-11-21-right-panel-translation/packaged-final/fixture-cleanup.json)与[本轮历史清理](assets/2026-11-21-right-panel-translation/cleanup-review.json)保留。

### 截图

浅色收起状态只保留一个侧栏入口，翻译气泡位于权限控件右侧。下图使用隔离示例，草稿不包含真实聊天。

![收起状态与翻译入口](assets/2026-11-21-right-panel-translation/packaged-final/collapsed-light.png)

深色网络页沿用应用主题，顶部图标直接切换内容。此图中的回环地址来自测试服务，不代表真实模型请求。

![展开后的网络页](assets/2026-11-21-right-panel-translation/packaged-final/network-dark.png)

点击翻译气泡后高亮，直接进入中英双向翻译状态，无需打开设置或选择员工。

![一键开启翻译](assets/2026-11-21-right-panel-translation/packaged-final/translation-enabled.png)

## 6. 怎么自己复核

打开 Dravion，点击右上角侧栏按钮，在顶部切换工作资料、浏览器、网络和终端。网络行可展开；终端输入后切页再返回，内容应保持。打开应用设置后，设置按钮应能点击，Esc 返回时侧栏仍展开。

点击“完全访问”右侧的翻译气泡即可开启，不会弹出配置窗口。发送一段中文后可查看英文发送译文，英文回复完成后自动显示中文，并可切回原文；再次点击图标关闭翻译。

自动复核需要 macOS、本仓依赖和已安装的新版 Dravion。下面命令仅启动隔离夹具，不读取真实业务数据，也不调用收费模型。

```sh
cd /Users/dragonfly/codeproject/Dravion
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion \
DRAVION_SMOKE_OUTPUT="$PWD/apps/desktop-client/.build/right-panel-recheck" \
node apps/desktop-client/scripts/smoke-electron.mjs --right-panel
```

## 7. 参考

需求、行为参考和实现来源均有独立记录，Muyu 只作为静态行为参考，没有导入私有源码或读取其用户数据。

- [需求细化](../requirements.md#right-panel-translation-20261121)
- [U 阶段完成记录](../milestones/U-universal-desktop.md#right-panel-translation-20261121)
- [REA 与 Craft Anything 调查](assets/2026-11-21-right-panel-translation/reference-analysis.json)
- [来源登记](../source-provenance.md)
- [上游修改说明](../../third_party/openmausbot-ui/DRAVION-PATCHES.md)

保留 `desktop/scheduler-visuals` 分支及既有改动，本轮没有提交或推送。
