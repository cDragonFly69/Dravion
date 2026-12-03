# 侧栏 Codex／Claude 额度悬浮卡

日期：2026-11-23。范围：R53／R65／R82／R89、U 通用桌面。

## 一句话结论

侧栏头像上方已加入 Codex 和 Claude 图标，悬停即可分别查看账号额度。统一包已验收、安装并重新打开，可以直接使用。

## 做完了什么

两个图标固定在圆形账号头像上方，采用现有黑白主题。浮层展示账号、套餐、额度窗口、剩余比例和重置时间；多个账号分别列出，较多时可在卡片内滚动。点击图标或卡片底部可进入原账号额度页。

鼠标可以从图标移入浮层；移开后关闭。键盘聚焦打开，右方向键或 Tab 进入卡片，Escape 关闭并返回图标。900×640 窗口和收起内容侧栏时，图标不重叠、浮层不越界。

浮层只读共享桌面快照，不新增额度同步或轮询。Codex 优先使用现有官方窗口，Claude 通过明确绑定的监控账号读取。无绑定、暂停、未登录和读取失败保留说明；过期读数标为“上次读数”，不显示有效进度。原账号页和浮层共用读数组件及到期重算。

## 没做完什么

本轮未调用真实服务商额度接口；窗口证据使用隔离合成账号，证明展示、隔离和交互，不证明真实账号当前额度。安装后的消息导航新错位反馈与翻译状态反馈分别继续处理，不属于本次已安装包。

## 证据

统一包版本 0.1.0、构建 `20261123200757` 已安装到 `/Applications/Dravion.app`。构建前后 4,175 个输入一致，严格签名通过。安装后应用与候选包身份相同，主进程和原生宿主正常，消息、配置、知识与附件摘要保持一致；旧应用保留在废纸篓，额外候选副本已删除。[构建回执](assets/2026-11-23-provider-quota-hover/package/build.json)与[安装回执](assets/2026-11-23-provider-quota-hover/installation.json)可复核。

包内额度 15 项、侧栏 5 项、模型与上下文 23 项、运行详情退出 9 项检查通过；消息导航由对应任务完成 8 组独立包内检查。见[额度](assets/2026-11-23-provider-quota-hover/package/quota/result.json)、[侧栏](assets/2026-11-23-provider-quota-hover/package/sidebar/result.json)、[模型](assets/2026-11-23-provider-quota-hover/package/model/result.json)、[运行详情](assets/2026-11-23-provider-quota-hover/package/inspector/result.json)与[导航](assets/2026-11-23-message-navigation-refinement/packaged-browser.json)。运行详情的既有事件接口 501 保留，本次只证明错误状态可退出。

包外额度检查最初将只读工作目录查询误判为业务写入，精确区分 `composer.workspace` 与活动心跳后重跑通过。仅此验收脚本在打包后变化，产品输入未变；安装器使用[逐文件摘要记录](assets/2026-11-23-provider-quota-hover/accepted-post-build-changes.json)核对，未跳过源码检查。

针对性验证包含 32 项界面测试和 49 项共享投影测试，桌面类型检查及构建通过。两处评审发现的边界问题已修复：持续打开跨过重置时间会撤去有效进度，另一个图标的焦点不再阻止当前浮层关闭。[测试回执](assets/2026-11-23-provider-quota-hover/verification.json)保留命令与结果。

实际 Electron 窗口完成 15 项检查，无渲染异常和未预期服务端错误；测试进程及隔离业务目录已清理。见[窗口结果](assets/2026-11-23-provider-quota-hover/window/result.json)、[布局与网络检查](assets/2026-11-23-provider-quota-hover/window/provider-quota-checks.json)和[清理记录](assets/2026-11-23-provider-quota-hover/window/fixture-cleanup.json)。

前三轮验收分别发现合成重置时间必须是整数、窗口活动心跳需与业务写入区分、合成错误字段与严格协议不符。修正夹具和断言后通过，未放宽产品校验；[历史记录](assets/2026-11-23-provider-quota-hover/verification-history.json)保留失败说明。整库首次停在新增源码的库存检查，刷新清单后 `npm run verify` 通过，1,763 项测试通过、10 项既有跳过，用时 26.296 秒。

以下为真实 Electron 窗口截图，账号和数值均为合成数据。

![浅色 Codex 多账号额度](assets/2026-11-23-provider-quota-hover/window/provider-quota-light-codex.png)

![深色 Claude 额度](assets/2026-11-23-provider-quota-hover/window/provider-quota-dark-claude.png)

![900×640 窗口](assets/2026-11-23-provider-quota-hover/window/provider-quota-narrow.png)

## 用户怎么自己复核

安装后将鼠标移到最左侧头像上方的 Codex 或 Claude 图标，检查账号名称和额度窗口。未绑定额度账号时会显示说明，可点击进入账号额度页管理。

开发验证需要仓库依赖及已构建的桌面资源。在仓库根目录执行以下命令：

```sh
npx vitest run --config apps/desktop-client/renderer/account-quota.vitest.config.ts
npx vitest run apps/desktop-client/test/account-usage.test.ts apps/desktop-client/test/employee-quota.test.ts apps/desktop-client/test/quota-account.test.ts
npm run typecheck -w @dravion/desktop-client
npm run build -w @dravion/desktop-client
node apps/desktop-client/scripts/smoke-electron.mjs --provider-quota
```

## 参考

需求见 [requirements](../requirements.md#provider-quota-hover-20261123)，完成记录见 [U 阶段](../milestones/U-universal-desktop.md#provider-quota-hover-20261123)，复用来源见 [source-provenance](../source-provenance.md)。

源码为 `apps/desktop-client/renderer/ProviderQuotaRail.tsx`、`AccountQuotaReading.tsx`、`use-quota-expiry.ts` 与 `apps/desktop-client/shared/account-usage.ts`。保持原分支和其他任务改动，本轮没有提交或推送。
