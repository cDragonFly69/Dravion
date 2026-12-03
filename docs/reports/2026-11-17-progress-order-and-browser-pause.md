# 公开执行过程顺序与浏览器误撤权修复

日期：2026-11-17。范围：U 阶段，R27／R53／R59／R71／R82／R91。

## 1. 一句话结论

已修复过程文字和工具记录乱序，以及分享链接读取被临时弹层误撤权的问题，签名包的隔离验收通过。新事件按发生顺序向下追加，完成折叠和历史重载保持一致。当前正式安装尚未替换，原视频网站的访问限制尚未复测。

## 2. 做完了什么

**过程顺序。** 早期文字缺少阶段标记，或被适配器标为最终回答时，旧投影会把它放到工具之后；工具折叠又会把整轮成功步骤提前合并。现在保留公开事件原始顺序，只折叠连续成功工具，不跨越进度、失败或其他轮次。

实时同步另有两处缺口：群聊没有应用宿主确认的父链顺序，重新出现的回复 ID 会被当作重复消息忽略。现在群聊与私聊都能正确更新，保留未确认发送，并避免旧正文或重复行。修复对象是公开进度和工具记录，私有 analysis 阶段仍不展示。

**页面暂停。** 用户本轮分享链接的定向只读权限，遇界面弹层时保持有效，取帧暂停；关闭后同一次调用继续。遮挡超过 8 秒会明确报错，权限仍有效。普通操作授权遇遮挡、真正接管、换页、关页和媒体来源变化继续撤权，旧调用不会复活。

改动位于宿主投影、Electron 浏览器和已复用的消息状态／工具折叠逻辑，没有另建聊天存储或执行状态机。实现位置见第 7 节。

## 3. 没做完什么

**原网站限制未验证。** 截图中的 E_MEDIA_ACCESS 表示网站要求登录、验证码或拒绝媒体下载，与误撤权是不同问题。此次没有原视频链接，使用本地视频验证真实取帧；若需复测该站点，仍需原链接和可访问的页面。未改写原会话，也未把 missingSeconds 未覆盖的学习记为完成。

**全仓检查未通过。** npm run verify 在架构清单过期处停止，尚未进入后续全仓检查。共享工作区有本轮之外的宿主与运行时改动，未重写其架构基线；本次桌面类型检查、专项回归和签名包验收分别通过。

**发布范围。** 新 macOS 签名包已生成但未安装到 /Applications；此报告不代表当前正式 App 已更新，也不代表 Windows 已实机验证。

## 4. 证据

测试和界面验收均使用隔离数据，未向用户真实聊天发送消息，也未调用在线模型。结果摘要保存在[验证记录](assets/2026-11-17-progress-order-and-browser-pause/verification.txt)。

| 验证 | 结果与范围 |
| --- | --- |
| 桌面单元测试 | 453 项通过、9 项跳过，15.76 秒；包含投影顺序、最终回答去重等回归 |
| 渲染器与原状态回归 | 351 项通过，3.19 秒；包括逐阶段流式与历史对照、群聊、乐观发送和会话切换 |
| 浏览器 Electron 夹具 | [26 项通过](assets/2026-11-17-progress-order-and-browser-pause/browser-checks.json)，25.87 秒；真实视频、暂停恢复、8 秒超时与撤权边界 |
| 签名包过程验收 | [9 项通过](assets/2026-11-17-progress-order-and-browser-pause/execution-verified/result.json)；私聊／群聊、重载、失败呈现、浅深色与窄窗口 |
| 签名包弹层验收 | [6 项通过](assets/2026-11-17-progress-order-and-browser-pause/overlays/result.json)；两种主题、嵌套弹层、恢复与关闭 |
| 类型、边界与许可 | 通过；全仓 verify 的停止原因保留在验证记录 |

本地视频在 0.5、2.5、4.5 秒发起取帧，返回三张实际解码图像；[视频记录](assets/2026-11-17-progress-order-and-browser-pause/video-checks.json)保留解码时间、尺寸、字节数及摘要。这证明取材路径可用，不证明原网站可访问或模型已理解视频。

签名包版本为 0.1.0／20261117105755，严格深度验签通过；未进行公证。[构建记录](assets/2026-11-17-progress-order-and-browser-pause/build.json)保存产物路径、ASAR／宿主及修改源码摘要。包内 Electron 主程序与当前构建逐字节一致。[清理记录](assets/2026-11-17-progress-order-and-browser-pause/cleanup.json)确认各次调试端口关闭；最终两次验收均确认正常退出与隔离数据清理。

以下截图来自实际签名 App 的隔离执行器回放。命令真实读取本地夹具文件，重连事件为测试输入；截图不作为真实模型网络质量证明。DOM 检查同时验证每条记录只显示一次及其相对顺序，身份记录见[界面断言](assets/2026-11-17-progress-order-and-browser-pause/execution-verified/execution-checks.json)。

![浅色私聊：最初说明、命令、后续说明和重连依次显示](assets/2026-11-17-progress-order-and-browser-pause/execution-verified/execution-complete-light.png)

![深色私聊：同一事件顺序与可读文字](assets/2026-11-17-progress-order-and-browser-pause/execution-verified/execution-complete-dark.png)

![群聊：宿主通知之后，说明和命令按顺序显示](assets/2026-11-17-progress-order-and-browser-pause/execution-verified/execution-group-light.png)

## 6. 怎么自己复核

前置条件为本仓依赖已安装，Node 满足 package.json 的要求；Electron 实机检查需要 macOS 桌面环境。以下命令从仓库根运行，浏览器和签名包脚本各有 60 秒上限并清理自己的测试进程。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm test -w @dravion/desktop-client -- test/projection.test.ts
npm run test:notices -w @dravion/desktop-client
npm run typecheck -w @dravion/desktop-client
DRAVION_BROWSER_FIXTURE_SUITE=page DRAVION_BROWSER_EVIDENCE=/tmp/dravion-order-recheck node apps/desktop-client/test/browser-electron.run.mjs
```

重新验证当前签名包时使用下面的命令；若产物已被清理，先运行 npm run package:mac -w @dravion/desktop-client。整个过程使用隔离数据，不要求替换正式安装。

```sh
DRAVION_SMOKE_OUTPUT=/tmp/dravion-order-ui-recheck \
DRAVION_SMOKE_BINARY=/Users/dragonfly/codeproject/Dravion/apps/desktop-client/release/mac-arm64/Dravion.app/Contents/MacOS/Dravion \
node apps/desktop-client/scripts/smoke-electron.mjs --execution-notices
```

## 7. 参考

完整证据记录在 [U 阶段完成记录](../milestones/U-universal-desktop.md#progress-order-browser-pause-20261117)。需求见 [2026-11-17 细化](../requirements.md)，来源与定向适配见[来源登记](../source-provenance.md)和 [OpenMausBot 修改说明](../../third_party/openmausbot-ui/DRAVION-PATCHES.md)。

主要源码为 [projection.ts](../../apps/desktop-client/host/projection.ts)、[browser.ts](../../apps/desktop-client/electron/browser.ts)、[activity-runs.ts](../../third_party/openmausbot-ui/src/lib/activity-runs.ts)和 [store.tsx](../../third_party/openmausbot-ui/src/state/store.tsx)。已有 ADR-061 与页面权限边界继续适用。

代码保留在 desktop/scheduler-visuals 分支，未提交或推送。工作区原有改动均保留；长构建日志与中间失败诊断留在 /tmp/dravion-order-*，会随临时目录清理，关键结论与最终证据已保存到本报告资产目录。
