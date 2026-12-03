# 翻译开关状态可辨认

日期：2026-11-23。范围：R29／R78／R82／R96、U 通用桌面。

## 一句话结论

翻译入口已改成常显开关状态，并随统一版本安装、重新打开，现在可以直接使用。

## 做完了什么

原来只有一个“译”字，开启仅改变文字灰度。现在常显“翻译已开／翻译已关”，配合开关圆点左右位置和开启底色区分，继续使用黑白主题。

点击后显示“保存中…”并防止重复点击。界面只按桌面快照确认开启或关闭；失败显示“翻译开关操作未确认”与具体原因，继续展示最近确认的状态。保存可能成功但读取失败，后续快照仍可纠正状态。执行翻译或输入锁定时，按钮保留已确认状态，正在翻译仍有独立提示。

现有中文发送前译为英文、英文回复译为中文、原文保护及配置入口继续使用原实现。开关仅表示启用设置，不代表 API 连通或本条内容已翻译。

## 验证范围

统一包包含翻译状态、消息导航定位、三列模型选择与品牌色、原生聊天状态及七类设置迁移，已全部完成包内验收与安装。本轮翻译只改状态反馈，不调用真实翻译服务验证质量或延迟。

## 证据

版本 0.1.0／20261123220807 已于 2026-11-23 22:33（Asia/Shanghai）安装到 `/Applications/Dravion.app` 并重新打开。严格签名、主进程和原生宿主检查通过，无调试参数；362 条消息、161 项分工及配置、知识库、附件摘要与安装前一致。旧应用留在废纸篓，候选副本已清理，见[安装回执](assets/2026-11-23-translation-toggle-state/installation.json)。

4,186 个源码输入构建前后一致，构建用时 152.205 秒。正式包六套 Electron 共 90 项通过，包含模型 26 项、翻译与右栏 12 项、额度 15 项、设置 15 项、聊天状态 13 项、Inspector 9 项；另有包内导航 11 组与品牌色 6 组浏览器检查通过。测试进程、端口与隔离数据均清理。见[构建回执](assets/2026-11-23-translation-toggle-state/package/build.json)与[包内验收](assets/2026-11-23-translation-toggle-state/package/package-validation.json)。

最终整库检查 1,772 项通过、10 项既有跳过，用时 28.758 秒。首次运行的插件进程测试在读取 PID 文件时读到空内容而失败；未改生产或测试代码，单独复跑及整库复跑均通过。见[最终整库回执](assets/2026-11-23-translation-toggle-state/package/verify-final-unified-recheck.json)与[失败和复跑记录](assets/2026-11-23-translation-toggle-state/package/verification-history.json)。

翻译、配置与草稿三文件 47 项测试通过，用时 0.446 秒，包含等待保存、失败、后到快照变更和禁用时保留状态。类型检查通过，桌面构建通过，用时 17.684 秒。见[专项回执](assets/2026-11-23-translation-toggle-state/targeted.json)及[构建回执](assets/2026-11-23-translation-toggle-state/build.json)。

真实 Electron 隔离窗口 12 项检查通过，包含浅深色的开／关、保存中、明确拒绝的失败、键盘、760px 窄窗与原侧栏流程。人工拒绝请求仅在测试窗口中拦截，未请求真实模型。所有测试进程、PTY 和隔离数据均清理，见[窗口回执](assets/2026-11-23-translation-toggle-state/window/result.json)、[几何和状态](assets/2026-11-23-translation-toggle-state/window/right-panel-geometry.json)与[清理回执](assets/2026-11-23-translation-toggle-state/window/fixture-cleanup.json)。

以下为最终候选包中的实际开关与窄窗口截图。

![浅色开启状态](assets/2026-11-23-translation-toggle-state/package/right-panel/translation-text-light-enabled.png)

![深色关闭状态](assets/2026-11-23-translation-toggle-state/package/right-panel/translation-text-dark-disabled.png)

![窄窗口](assets/2026-11-23-translation-toggle-state/package/right-panel/composer-phone-dark.png)

首次类型检查及构建撞上并行消息导航修改的中间状态，缺少 message-position 模块与 align 类型；模块与类型补齐后重跑通过，未回退其他聊天改动。评审还发现错误措辞不能断言未写入，以及可访问名称需包含可见状态，均已修正并补回归。失败与早期结果见[历史](assets/2026-11-23-translation-toggle-state/verification-history.json)，最终输入见[源码摘要](assets/2026-11-23-translation-toggle-state/source-review.json)。

## 用户怎么自己复核

打开已安装的 Dravion，查看输入框工作目录旁的翻译入口，点击切换，检查文字与圆点一起变化。键盘 Tab 聚焦、空格切换；翻译进行时有独立“翻译中…”提示。

已有仓库依赖时执行：

```sh
npx vitest run --config apps/desktop-client/renderer/translation.vitest.config.ts
npm run typecheck -w @dravion/desktop-client
npm run build -w @dravion/desktop-client
DRAVION_WORKSPACE_FIXTURE=1 node apps/desktop-client/scripts/smoke-electron.mjs --right-panel
```

## 参考

需求见 [requirements](../requirements.md#translation-toggle-state-20261123)，来源见 [source-provenance](../source-provenance.md)，完成记录见 [U 阶段](../milestones/U-universal-desktop.md#translation-toggle-state-20261123)。源码集中于 translation.tsx、translation.css，窗口验证沿用 smoke-right-panel.mjs；两个既有翻译验收入口同步可访问名称。未提交或推送。
