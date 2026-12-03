# 发送译文的显示调整

已按参考图修复并安装。译文直接显示在原文气泡下方，浅深色、长文本和群聊均已通过窗口验证。

## 做完了什么

原文保留独立气泡，译文以小翻译图标和灰色文字显示在下面，与气泡右边缘对齐。去掉“已发送译文 · 查看”折叠行；私聊和群聊使用同一呈现。长译文保留换行并允许连续字符折行。

消息操作仍在译文下方，原悬停行为和复制原文保留。翻译开关、发送前翻译与收到回复的译文切换沿用原逻辑。

## 没做完什么

本次请求没有未完成项。此次只调整发送译文的显示，在线翻译服务没有重新调用；原有翻译流程由既有测试覆盖。

## 证据

目标与原样式来自用户截图；窗口图使用本地合成对话与持久化译文样例，不调用在线模型，不读取用户真实聊天。

[目标深色](assets/2026-11-25-sent-translation/reference/target-dark.png)、[第二张目标](assets/2026-11-25-sent-translation/reference/target-light.png)、[调整前](assets/2026-11-25-sent-translation/reference/before.png)。

已有翻译界面测试 55 项通过，[记录](assets/2026-11-25-sent-translation/translation-tests.json)；桌面类型检查通过，[记录](assets/2026-11-25-sent-translation/typecheck.json)。这些验证保护原发送、开关和回复翻译行为，外观以真实窗口截图为准。

开发构建通过，[记录](assets/2026-11-25-sent-translation/build.json)。整仓验证 1,958 项通过、10 项跳过，[记录](assets/2026-11-25-sent-translation/repository.json)。

真实窗口已验证浅深色、私聊、群聊、长译文、窄窗和刷新；短原文气泡宽 60px，译文与气泡间距 4px，右边缘一致。复制实测得到原文，系统剪贴板随后恢复。[窗口回执](assets/2026-11-25-sent-translation/window-stable/result.json)与[布局数据](assets/2026-11-25-sent-translation/window-stable/translation-geometry.json)可核对。

![安装版深色短消息](assets/2026-11-25-sent-translation/installed/translation-dark-hover.png)

[安装版浅色窗口](assets/2026-11-25-sent-translation/installed/translation-light.png)、[窄窗长译文](assets/2026-11-25-sent-translation/installed/translation-long-light-narrow.png)、[群聊](assets/2026-11-25-sent-translation/installed/translation-group-dark.png)。

2026 年 11 月 26 日完成签名与本机安装，版本为 `0.1.0 / 20261126001339`。包内验收 25.724 秒、安装版验收 21.885 秒通过；构建输入保持一致，安装前后消息、配置、分工、知识和附件摘要一致，数据库检查正常。

[签名包](assets/2026-11-25-sent-translation/package/build.json)、[包内验收](assets/2026-11-25-sent-translation/packaged/result.json)、[安装回执](assets/2026-11-25-sent-translation/installation.json)、[安装版验收](assets/2026-11-25-sent-translation/installed/result.json)、[交付复核](assets/2026-11-25-sent-translation/delivery-review.json)记录版本、数据保持与隔离资源清理。

早期测试环境与测量时机失败均保留在[阶段记录](../milestones/U-universal-desktop.md#sent-translation-20261125)。窗口证据验证保存译文的显示和操作，不代表调用了在线翻译服务；本次没有改变翻译业务。

## 用户怎么自己复核

在应用中开启翻译后发送中文，原文应保留小气泡，译文直接显示在下面。悬停该消息，复制得到原文；浅深色与项目群聊采用相同布局。

开发复核需要本机已安装仓库依赖与编译好的原生宿主。在仓库根目录运行：

```sh
cd /Users/dragonfly/codeproject/Dravion
npx vitest run --config apps/desktop-client/renderer/translation.vitest.config.ts
npm run typecheck -w @dravion/desktop-client
npm run build -w @dravion/desktop-client
python3 docs/reports/assets/2026-11-25-conversation-management/verify-window.py --root /Users/dragonfly/codeproject/Dravion --native /Users/dragonfly/codeproject/Dravion/platforms/desktop/.build/out/Products/Release/DravionDesktopHost --suite sent-translation --output /tmp/dravion-sent-translation-review
```

输出目录须不存在；窗口脚本限时 60 秒并清理隔离数据及进程。

## 参考

需求见[发送译文展示](../requirements.md#sent-translation-20261125)，阶段见[U 完成记录](../milestones/U-universal-desktop.md#sent-translation-20261125)，复用记录见[源码登记](../source-provenance.md)。

实现位于 [translation.tsx](../../apps/desktop-client/renderer/translation.tsx)、[translation.css](../../apps/desktop-client/renderer/translation.css)、[ChatView](../../third_party/openmausbot-ui/src/components/ChatView.tsx) 和 [GroupView](../../third_party/openmausbot-ui/src/components/GroupView.tsx)。
