# 消息定位描边收紧

日期：2026-11-25。范围：U 统一桌面客户端，R29／R82／R96。

## 一句话结论

消息定位已改为贴着气泡边缘的淡色细描边，不再包住整行空白。当前安装的应用已包含修复，浅深色、窄窗口及群聊验证通过。

## 做完了什么

原先导航把定位样式加在整行容器上，包含左侧空白及下方消息操作区。现在滚动仍使用原位置计算，视觉提示改加到真实消息气泡；使用 1px、25% 不透明度的中性色描边，保留气泡本来的圆角、底色与阴影。

定位提示仍在 1.8 秒后消失，连续跳转先清掉上一条。搜索文字命中、引用跳转、历史分页和群聊继续使用同一套定位入口，没有新增状态或运行依赖。

## 证据

55 项针对性测试通过，覆盖消息窗口提交后的定位、搜索命中、历史加载、导航与连续定位清理。桌面类型检查、构建及整仓验证通过；整仓为 1,950 项通过、10 项跳过，不与专项测试数量相加。

| 检查 | 耗时 | 回执 |
| --- | --- | --- |
| 消息定位专项 | 1.468 秒 | [测试](assets/2026-11-25-message-focus-outline/focus-tests.json) |
| 桌面类型检查 | 2.365 秒 | [类型](assets/2026-11-25-message-focus-outline/desktop-typecheck.json) |
| 桌面构建 | 25.918 秒 | [构建](assets/2026-11-25-message-focus-outline/desktop-build.json) |
| 整仓验证 | 32.855 秒 | [验证](assets/2026-11-25-message-focus-outline/repository-verify-permitted.json) |
| 消息导航完整流程 | 24.834 秒 | [导航](assets/2026-11-25-message-focus-outline/navigation/checks.json) |
| Claude 真实 Electron 窗口 | 12.583 秒 | [窗口](assets/2026-11-25-message-focus-outline/window-verified/result.json) |
| 签名候选聊天窗口 | 12.464 秒 | [候选包](assets/2026-11-25-message-focus-outline/packaged-verified.json) |
| 当前安装包聊天窗口 | 12.100 秒 | [安装版](assets/2026-11-25-message-focus-outline/installed.json) |
| 当前安装包长任务 | 20.517 秒 | [长任务](assets/2026-11-25-message-focus-outline/installed-long-task.json) |

导航验证使用隔离浏览器及工作区，127 次回复全部来自本地夹具，没有调用在线模型。深色样例的整行宽 704px、高 64px，定位描边实际附着于宽 175.80px、高 36px 的气泡，行容器没有描边或阴影；见[几何测量](assets/2026-11-25-message-focus-outline/navigation/focus-dark-1280.json)。浅深色、800px 窄窗口和群聊均通过，搜索范围由专项测试验证。

以下为当前安装包的真实 Electron 隔离窗口，展示 Claude 消息的细描边。气泡圆角保持 18px，包住 489.09×45px 的消息，未覆盖 726×73px 的整行；[测量](assets/2026-11-25-message-focus-outline/installed/focus-dark-wide.json)可复核。

![深色消息定位](assets/2026-11-25-message-focus-outline/installed/focus-dark-wide.png)

![浅色消息定位](assets/2026-11-25-message-focus-outline/installed/focus-light-wide.png)

首轮整仓验证被沙箱禁止读取 `ps`，使用允许进程检查的环境重跑通过；没有改产品或测试绕过检查。首轮窗口误把气泡原有的圆角类当作本次新增，随后改为核验实际计算圆角，复跑通过。失败日志保留在[整仓首轮](assets/2026-11-25-message-focus-outline/repository-verify.log)和[窗口首轮](assets/2026-11-25-message-focus-outline/window.log)。

调试浏览器、窗口和隔离数据已清理，见[导航清理](assets/2026-11-25-message-focus-outline/navigation/cleanup.json)与[窗口清理](assets/2026-11-25-message-focus-outline/window-verified/fixture-cleanup.json)。

本轮候选构建 20261125212418 在 163.947 秒完成，严格签名通过，4,281 项输入前后一致。期间并行任务已安装较新的 20261125212540，两者源码指纹及前端 ASAR 完全一致，因此保留新版；对新版精确原生宿主再次运行聊天和长任务验收，均通过。安装回执确认 388 条消息、174 项分工及配置、知识与文件摘要保持一致；见[构建](assets/2026-11-25-message-focus-outline/package/build.json)、[安装回执副本](assets/2026-11-25-message-focus-outline/installation.json)。

补充交付检查中，候选工作区 17.732 秒、输入区 17.522 秒通过。候选首轮聊天遇到主题弹层点击超时，原脚本原包重跑通过；候选长任务一次在短窗口测量出现溢出断言，当前安装包原脚本复跑通过。没有为这些失败修改产品或放宽断言，保留[聊天首轮日志](assets/2026-11-25-message-focus-outline/packaged.log)及[长任务首轮日志](assets/2026-11-25-message-focus-outline/long-task.log)，不把首轮记为通过。

所有本轮调试进程、端口与临时数据均已清理，重复候选副本已删除，保留当前安装版及并行安装流程保存的旧版本；见[最终复核](assets/2026-11-25-message-focus-outline/delivery-review.json)和[构建清理](assets/2026-11-25-message-focus-outline/build-cleanup.json)。

## 怎么自己复核

打开一段已有聊天，点击右侧消息刻度：淡色细线应沿对应气泡边缘出现，左侧及下方空白不被包围。快速切换两个刻度，上一条提示应消失，最后一条也会自动消失。

已安装依赖的本机仓库可运行以下专项；全部使用隔离数据。

```sh
cd /Users/dragonfly/codeproject/Dravion
npx vitest run --config apps/desktop-client/renderer/chat-notices.vitest.config.ts focus-message message-position message-navigation
DRAVION_SMOKE_OUTPUT=/tmp/dravion-focus-review node --import tsx apps/desktop-client/scripts/smoke-message-navigation.ts
```

## 参考

本轮在已有 `desktop/scheduler-visuals` 工作区完成，保留已有修改，未提交或推送。原上游来源摘要和许可保持，当前补丁摘要按项目脚本更新。

- [需求](../requirements.md#message-focus-outline-20261125)与[阶段记录](../milestones/U-universal-desktop.md#message-focus-outline-20261125)
- [定位逻辑](../../third_party/openmausbot-ui/src/lib/focus-message.ts)与[描边样式](../../third_party/openmausbot-ui/src/styles.css)
- [上游补丁说明](../../third_party/openmausbot-ui/DRAVION-PATCHES.md)
