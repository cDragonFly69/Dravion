# 发送和翻译开关交互优化

日期：2026-11-25。范围：统一桌面客户端，R29／R78／R82／R96。

## 一句话结论

发送和翻译切换的停顿已修复，已随预览工作区新版安装，并通过已安装应用的隔离窗口验收。原聊天和配置数据保持一致。

## 做完了什么

普通消息直接进入聊天，不再短暂停在输入框上方的“等待执行名额”条。原先宿主把执行准备也当作容量排队展示；现在只显示调度器确认的阻塞原因。真正排队的消息继续保留取消、编辑等操作，模型时段和并发限制保持有效。

消息回执沿用原气泡，不再重新挂载并重复播放入场动画。私聊和群聊共用这个原则，保留已有的轻微位移和淡入效果。

翻译开关点击后立即移动，可以在保存过程中反向切换；请求按顺序处理，最终状态与最后一次点击一致。保存失败时恢复已确认状态并显示原因。紧接着发送时会等设置确认再决定是否翻译，失败、改写草稿和切换会话均不会误发。

## 证据

下表来自同一台机器的隔离 Electron 窗口。翻译保存统一加入 500 毫秒延迟，用来区分动画是否依赖保存完成；采样不调用在线模型。

| 检查 | 原安装包 | 最终安装包 |
| --- | --- | --- |
| 普通发送出现排队条 | 8～13 帧 | 0 帧 |
| 回执到达时重新创建气泡 | 两种发送均出现 | 两种发送均未出现 |
| 翻译滑块开始移动 | 542～546 毫秒 | 31～39 毫秒 |
| 翻译时输入框高度变化 | 无 | 无 |

[原始基线](assets/2026-11-25-composer-motion/baseline/composer-motion.json)与[安装包采样](assets/2026-11-25-composer-motion/window-packaged/composer-motion.json)包含逐帧数据。回车与按钮发送分别在 22.2／20.1 毫秒出现气泡；四次采样的帧间隔 P95 为 8.7～8.9 毫秒，未记录到超过 50 毫秒的主线程长任务。这只能说明已验证交互的表现，不代表所有会话规模或模型响应速度。

翻译界面 55 项、会话宿主 335 项通过；接入预览后会话界面 689 项通过，类型检查、构建和整仓验证通过。本轮整仓结果为 1,961 项通过、1 项跳过；预览任务在合并源码上的最终整仓结果为 1,952 项通过、10 项跳过，口径分别保留。验证进程组硬超时均为 60 秒。

| 验证内容 | 可复核记录 |
| --- | --- |
| 翻译保存、切换、发送及错误恢复 | [翻译专项](assets/2026-11-25-composer-motion/translation-delivery/verification.json) |
| 气泡身份、宿主状态和调度投影 | [合并后会话专项](assets/2026-11-25-composer-motion/conversations-integrated/verification.json) |
| 类型与构建 | [合并构建](assets/2026-11-25-composer-motion/build-integrated/verification.json) |
| 边界、许可、架构和整仓测试 | [本轮整仓](assets/2026-11-25-composer-motion/repository-final/verification.json)、[预览合并整仓](assets/2026-11-25-content-workspace/repository-verified.json) |
| 实际安装包、失败回退、模型时段、重载 | [14 项窗口验收](assets/2026-11-25-composer-motion/window-packaged/result.json) |
| 原侧栏、翻译样式与草稿 | [同一签名包侧栏验收](assets/2026-11-25-content-workspace/packaged-right-panel/result.json) |
| 总助手和员工的真实队列顺序 | [六次隔离调用](assets/2026-11-25-composer-motion/queue/queue-checks.json) |

开发窗口和浏览器均使用临时工作区，结束时已关闭并删除临时数据。早期测试失败来自测试模拟未重置、群聊选择器和显式调度调用遗漏，已修正后复验；首次整仓检查发现架构清单过期，按现有脚本重新生成后通过，没有放宽断言或超时。

以下是已安装应用的隔离窗口截图；输入框命中检查通过，没有被会话侧栏遮挡。浅色、深色、125% 缩放及减少动态效果均已检查。

![浅色输入框](assets/2026-11-25-composer-motion/window-packaged/composer-light-1200-1.png)

![深色 125% 缩放](assets/2026-11-25-composer-motion/window-packaged/composer-dark-1200-1.25.png)

## 安装状态

第一次打包遇到工作区预览模块缺失 preview-workspace.css，构建停止，未替换当前安装包。[失败日志](assets/2026-11-25-composer-motion/package/package.log)保留。文件补齐后，[合并构建](assets/2026-11-25-composer-motion/build-integrated/verification.json)通过类型检查和构建。

第二次打包期间预览任务继续修改源码，前后指纹检查拒绝交付该包。来源记录保留在[构建前](assets/2026-11-25-composer-motion/package-final/source-before-build.json)和[构建后](assets/2026-11-25-composer-motion/package-final/source-after-build.json)。按用户要求等待预览任务完成后，复用其已验证的签名包，未重复替换应用。

最终版本为 `0.1.0 / 20261125223705`，已安装于 `/Applications/Dravion.app`。本轮 14 个实现与验证文件的摘要均匹配该包的构建输入，安装后的严格签名检查及两种二进制摘要核对通过，见[本轮交付核验](assets/2026-11-25-composer-motion/delivery.json)。

[安装记录](assets/2026-11-25-content-workspace/installation.json)确认 390 条消息、175 项分工，以及配置、知识库、附件摘要一致，数据库检查为 ok。签名包的窗口验收没有调用在线模型，临时工作区和测试进程组均已清理。

构建期间源码变化而被拒绝交付的候选包已按身份核对后删除，[清理记录](assets/2026-11-25-composer-motion/cleanup.json)保留；源码、截图、测量和失败日志仍可复核。

## 怎么自己复核

进入空闲会话，用回车和发送按钮各发一条消息，观察消息直接出现在正文；执行中的额外消息仍可进入真实队列。反复开启、关闭翻译，滑块应立即响应，保存失败应回退并显示原因。

本机依赖已安装时，可以重跑下列隔离窗口验证。它会自行退出测试窗口并删除临时数据，不操作日常会话。

```sh
cd /Users/dragonfly/codeproject/Dravion
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' \
DRAVION_SMOKE_OUTPUT='/tmp/dravion-composer-motion-review' \
node apps/desktop-client/scripts/smoke-window-lifecycle.mjs --composer-motion
```

## 参考

本轮复用已有发送、翻译、调度状态和窗口脚本，没有引入动画库。原思考等级控件保持，工作区原有改动保留，未提交或推送。

- [需求](../requirements.md#composer-motion-20261125)与[阶段记录](../milestones/U-universal-desktop.md#composer-motion-20261125)
- [翻译组件](../../apps/desktop-client/renderer/translation.tsx)
- [排队投影](../../apps/desktop-client/host/workspace-projection.ts)
- [可复用窗口验收](../../apps/desktop-client/scripts/smoke-composer-motion.mjs)
