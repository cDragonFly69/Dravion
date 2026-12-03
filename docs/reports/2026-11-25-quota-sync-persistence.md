# 自动同步开关持久化修复

日期：2026-11-25。范围：U 阶段，细化 R53／R65／R82／R89。

## 一句话结论

自动同步开关已改为持久保存到工作区，页面刷新和客户端重启不会再因为本机端口变化而丢失选择。修复版已更新到本机客户端，并重新打开确认正常运行。

## 做完了什么

此前开关只写入当前页面的 localStorage，而客户端启动时随机选择本机端口；新端口对应新的浏览器存储，因此重启后会读成默认关闭。现在复用已有 `ui.set` 命令和工作区 SQLite 偏好，从宿主快照显示同一份选择。

开启和主动关闭都会保存。页面隐藏或离开仍暂停读取，重新进入恢复原选择；额度读取失败只显示错误，不改动开关。保存期间显示进度并禁止重复提交，保存失败明确报错，不显示虚假的成功状态。

当前页面还能读到的旧“开启”偏好会迁入工作区；已有工作区选择优先，旧浏览器记录不能覆盖主动关闭。首次使用仍默认关闭，轮询间隔仍为 30 秒。

## 证据

界面回归 48 项通过，宿主额度回归 5 项通过，桌面类型检查通过。整仓 `npm run verify` 用时 35.241 秒，1,898 项测试通过、10 项跳过。见[专项结果](assets/2026-11-25-quota-sync-persistence/targeted.json)、[宿主复测日志](assets/2026-11-25-quota-sync-persistence/workspace-quota-unrestricted.log)和[整仓日志](assets/2026-11-25-quota-sync-persistence/repository-verify.log)。专项首轮宿主测试受本机端口权限限制，升级权限后通过，原失败日志保留。

使用临时工作区执行两次宿主重启，三个 HTTP 端口分别为 56373、56377、56383。开启与关闭分别恢复为 true、false；此项实际使用工作区 SQLite 和认证 HTTP。见[重启记录](assets/2026-11-25-quota-sync-persistence/http-restart.json)与[清理记录](assets/2026-11-25-quota-sync-persistence/http-restart-cleanup.json)。

真实签名包的 Electron 专项验证了页面切换、删除旧浏览器偏好后重载，以及关闭后的再次重载。下面截图显示清除旧偏好并重载后，开关仍开启；账号及额度为隔离样例，没有调用真实模型。

![重载后自动同步仍开启](assets/2026-11-25-quota-sync-persistence/final-account-quota/automatic-sync-restored.png)

见[包内专项结果](assets/2026-11-25-quota-sync-persistence/final-account-quota/result.json)与[最终门禁回执](assets/2026-11-25-quota-sync-persistence/final-package-gates.json)。早期验收脚本有请求认证问题，随后原侧栏悬停断言受到原生鼠标位置影响；改用实际键盘焦点触发同一提示后，保留可见性和 60 毫秒时序断言并通过。

签名包版本为 `0.1.0 / 20261125165231`，4,250 个构建输入前后一致，严格签名通过，见[构建回执](assets/2026-11-25-quota-sync-persistence/package/build.json)。最后的键盘焦点修订只涉及外部验收脚本，应用包与生产源码未变；[构建后脚本差异](assets/2026-11-25-quota-sync-persistence/post-build-test-change.json)记录了唯一文件的新旧摘要。

## 安装与清理

`/Applications/Dravion.app` 已从 `20261125163033` 更新到 `20261125165231`，安装回执为 `passed / verified`。安装前后 386 条消息、173 项分工，以及配置、知识和附件摘要一致；主程序与原生宿主正常运行，无调试参数。见[安装回执](assets/2026-11-25-quota-sync-persistence/installation.json)。

旧版保存在 `.Trash/Dravion-replaced-20261125-quota-sync/`，候选额外副本已移除。八组隔离窗口的进程、调试端口与临时工作区，以及重启检查使用的本机服务均已清理；见[独立清理核对](assets/2026-11-25-quota-sync-persistence/cleanup-verification.json)与[交付复核](assets/2026-11-25-quota-sync-persistence/delivery-review.json)。正式窗口已只读确认，没有切换用户的真实自动同步设置，也没有保存真实聊天截图。

最后一次进程核对时应用已退出，退出原因未确认；[当时记录](assets/2026-11-25-quota-sync-persistence/delivery-review-before-relaunch.json)保留。通过 CUA 重新打开正式应用后，工作区、原会话和侧栏正常加载，主程序与原生宿主复核均在运行，最终交付检查通过。

## 怎么自己复核

在客户端打开“账号与用量”，开启自动同步，等保存结束后离开页面，再重新进入；开关应保持开启。退出并重新打开客户端后再次检查；主动关闭也应在重启后保持关闭。

开发环境安装仓库依赖后，可复核界面回归与真实工作区重启检查。后者只使用临时目录及本机端口，结束自动清理。

```sh
cd /Users/dragonfly/codeproject/Dravion
npx vitest run --config apps/desktop-client/renderer/account-quota.vitest.config.ts
node --import tsx docs/reports/assets/2026-11-25-quota-sync-persistence/verify-preference-restart.ts
```

## 参考

根因与轮询实现见[同步 Hook](../../apps/desktop-client/renderer/use-quota-sync.ts)，控件状态见[账号额度页](../../apps/desktop-client/renderer/AccountQuotaPage.tsx)。本轮复用既有工作区偏好存储；[源码范围](assets/2026-11-25-quota-sync-persistence/source-review.json)和[阶段完成记录](../milestones/U-universal-desktop.md#quota-sync-persistence-20261125)可追溯。保留其他未提交工作，没有提交或推送。
