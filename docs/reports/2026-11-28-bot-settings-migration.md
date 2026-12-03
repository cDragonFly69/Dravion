# OT 员工设置迁入 Bot 报告

日期：2026-11-28  
范围：R97 的员工设置迁移，按用户确认保留现有审批与执行规则。

## 1. 一句话结论

新版 Bot 已具备这次确认迁移的设置入口，模型选择、工作时间、暂停和资料库导航已在隐藏完整应用中验证。审批及执行规则保持现状。源码构建通过，但整仓检查仍有其他模块的失败，安装版尚未更新。

## 2. 做完了什么

**按员工设置组织页面。** Bot 头像与名称下方提供“详情、资料库、电脑”三个页签。详情直接展示智能体、API 提供商、模型和思考等级，头像及分享按钮采用更易点击的尺寸；子页返回保留页签和焦点。

**集中展示工作状态。** 工作卡显示运行、等待、暂停或非工作时间等状态，并提供暂停／恢复、设置时间、立即巡查和值班设置。排班支持时区、星期、多段及跨午夜，沿用原编辑器和保存入口；状态在 Bot 所属主机计算，读取失败明确显示重试。

**复用原有资料与电脑能力。** 资料库集中提供 SOUL、Memory、技能、工具、连接器和 Bot 文件入口；电脑页显示原有主机、账号及目录信息。文件继续在原文件浏览器打开，没有新增资料存储或另一套权限管理。

**修复模型点选。** 完整应用验证发现，模型列表收到鼠标按下后，搜索框聚焦导致页面滚动，目标选项在松开前下移 45 像素，点击落到空处。现在聚焦时禁止自动滚动；真实鼠标操作已保存来源、模型和思考等级，新空会话读取同一绑定。

## 3. 没做完什么

本轮按用户选择只迁设置及已有操作。“值班与倡议”复用现有巡视配置，“立即巡查”调用原 lookNow；没有迁入旧自主派发、审批豁免、KPI 或工作队列提前执行能力。旧已发布页面／应用、浏览器登录和虚拟机设置也不属于当前资料库／电脑页的已交付能力。

整仓增量检查未全部通过。40 类中有 9 类失败，涉及其他任务的证据格式、同步 I/O／SQLite／阻塞调用、ImageStudio 定时器、本地化及 React 编译兼容。失败文件不在本轮 17 个产品文件中；本轮没有修改这些模块或放宽检查规则。原始日志保留，后续须由对应模块修复才能宣布整仓通过，不需要用户重新授权本次设置迁移。

当前交付为源码和生产构建，未生成新的签名安装包、未替换系统安装版。因此正在运行的旧 App 不会自动出现本轮设置。本轮没有发送真实模型消息，也未完成远程主机、移动端及 Windows／Linux 实机验证；这些能力不能由合成来源和本机界面检查推定可用。

## 4. 证据

最终检查使用相同的 17 个产品文件，源码指纹与真实 index 均保持一致。以下结果分别证明代码检查、完整应用操作和组件呈现，不互相替代。

| 验证               | 最终结果                            | 证据                                                                                                         |
| ------------------ | ----------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Electron 生产构建  | 通过，18.625 秒                     | [原始命令及退出码](assets/2026-11-28-bot-settings-migration/verification/production-build-final.result.json) |
| 隐藏完整应用       | 11 组通过，零页面异常，7.470 秒     | [操作和清理结果](assets/2026-11-28-bot-settings-migration/ui-result.json)                                    |
| 深浅色组件         | 14 场景通过，8.459 秒               | [逐场景结果](assets/2026-11-28-bot-settings-migration/rendered-verified.json)                                |
| 增量门禁           | 31／40 类通过，9 类失败             | [完整日志](assets/2026-11-28-bot-settings-migration/verification/changed-gate-final.txt)                     |
| 最终源码和文档核对 | 产品摘要、index、报告链接与清理状态 | [交付检查](assets/2026-11-28-bot-settings-migration/delivery-check.json)                                     |

完整应用操作覆盖模型路由保存与空会话绑定、暂停／恢复、值班开关、页签与返回焦点、时区／多段／跨午夜保存、取消不写入、重载恢复及 Bot 文件入口。合成配置提供 18 个 Claude 和 14 个 Codex 来源，实际点选验证使用两个 Codex 来源；这不是全部渠道的模型调用验收。

实际窗口截图中的“Fixture Employee”和“Fixture API”均为合成资料。窗口保持隐藏，默认视口为 1440×900；工作时间额外使用实际 380×800 视口验证边界。Electron 退出后临时 HOME 已删除，组件浏览器和本机服务也已关闭。

![完整应用中的模型、思考等级与工作状态](assets/2026-11-28-bot-settings-migration/bot-model-dark.png)

![完整应用中的多段与跨午夜工作时间](assets/2026-11-28-bot-settings-migration/bot-hours-light.png)

详情窄栏截图来自真实组件和合成状态，用于检查换行与按钮布局；保存行为由上面的完整应用操作证明。

![260 像素窄栏下的 Bot 详情](assets/2026-11-28-bot-settings-migration/screenshots-verified/bots__settings-view__BotSettingsView--rootNarrow.dark.png)

修复前的鼠标事件、原始失败和最终差异均保留，可追溯模型选择为何失效及修复范围：[位移事件](assets/2026-11-28-bot-settings-migration/ui-before-model-focus-fix.json)、[产品差异](assets/2026-11-28-bot-settings-migration/source-changes.diff)、[源码指纹](assets/2026-11-28-bot-settings-migration/source-changes.json)。

## 6. 怎么自己复核

在本机仓库中使用 Node 24、pnpm 12.18.0，预先安装项目依赖、Electron 和 Chrome。记录器使用本仓已有工具链目录。隐藏验证需要允许本机测试端口，使用临时 HOME 和合成配置，不需要真实模型密钥。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-28-bot-settings-migration/run-check.py --name review-build --timeout 300 -- pnpm build:electron-vite
python3 docs/reports/assets/2026-11-28-bot-settings-migration/run-check.py --name review-ui --timeout 180 -- pnpm exec tsx docs/reports/assets/2026-11-28-bot-settings-migration/verify-ui.ts .
python3 docs/reports/assets/2026-11-28-bot-settings-migration/run-check.py --name review-fixtures --timeout 180 -- node docs/reports/assets/2026-11-28-bot-settings-migration/verify-rendered.mjs review
```

人工检查可在包含本轮源码的开发应用中进入“设置 → Bots → 选择 Bot”，切换三个页签，修改模型和工作时间后重新打开。已有会话模型是否随切换变化仍遵循原会话规则，不能以保存 Bot 设置替代历史会话的来源切换确认。

此次 gate 使用独立 Git 元数据隔离大规模迁移工作区，原始 base 和命令保存在证据目录；其临时元数据不能作为长期复跑依赖。在未来已整理的源码提交中应按项目规则执行正常的 pnpm check:changed，不能把当前失败结果写成通过。

## 7. 参考

实现继续使用原 Bot 设置、主机 RPC 和模型菜单，需求、来源及阶段记录相互关联。

- [R97 设置迁移范围](../requirements.md#r97-bot-settings-migration-20261128)、[ADR-078](../decisions.md#adr-078)、[OT 完成记录](../milestones/OT-desktop.md#bot-settings-migration-20261128)。
- [源码复用登记](../source-provenance.md#bot-settings-migration-20261128)、[Bot 设置](../../src/renderer/src/components/bots/settings-view/BotSettingsRoot.tsx)、[工作状态](../../src/renderer/src/components/bots/settings-view/BotWorkStatus.tsx)。
- [主机状态 RPC](../../src/main/runtime/rpc/methods/bots-work.ts)、[模型列表聚焦修复](../../src/renderer/src/components/native-chat/session/options/controls/NativeChatModelCombobox.tsx)。

本轮保留 desktop/scheduler-visuals 分支和其他会话的改动，没有提交或推送代码。
