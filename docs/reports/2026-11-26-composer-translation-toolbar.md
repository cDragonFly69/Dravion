# 输入框底部翻译工具栏

日期：2026-11-26。范围：R18／R28／R29／R67／R88／R96。

## 1. 当前结论

翻译开关已移到底部权限按钮旁，输入编辑区域已加高。正式应用已更新，安装版的布局、翻译及发送交互复验通过。

## 2. 做完了什么

翻译紧接“完全访问”等权限按钮，各模型共用同一布局。移除原先只为 Claude 启用底部翻译的位置参数；紧凑窗口把翻译放在文字编辑区下方。按钮沿用无边框样式及原开关动画。

编辑区域最低高度为 128px，至少能容纳五行文字。普通桌面输入框实测高 196px，Claude 保留紧凑内边距后为 176px，均比各自旧版加高。原 896px 默认宽度及宽版、全宽偏好继续使用，外层模型入口仍显示模型和思考等级。

正式版本为 `20261126163320`，复用预览任务的统一安装。安装前后 398 条消息、179 项分配及配置、知识、附件摘要全部一致；旧版保留在废纸篓备份目录，见[安装回执](assets/2026-11-26-composer-translation-toolbar/installation.json)。

## 4. 证据

翻译组件 55 项、聊天组件 838 项通过，检查草稿、发送、翻译保存和错误反馈。两组执行分别用时 1.253 秒、3.825 秒，进程硬超时均为 60 秒，见[组件回执](assets/2026-11-26-composer-translation-toolbar/unit/result.json)。

桌面类型检查和生产构建通过，分别用时 2.584 秒、19.759 秒，见[构建回执](assets/2026-11-26-composer-translation-toolbar/build/verification.json)。

整仓测试 2,089 项通过、1 项既有跳过，两个进程分别执行 21.125 秒、36.751 秒；边界、许可、类型与其他仓规检查通过。架构源清单首次检查提示需刷新，使用现有生成命令更新后复验通过，原失败保留于[整仓记录](assets/2026-11-26-composer-translation-toolbar/repository/verification.json)，补充结果见[架构复验](assets/2026-11-26-composer-translation-toolbar/repository/architecture-recheck.json)。

真实 Electron 隔离窗口确认权限与翻译紧邻且垂直居中、至少五行文字空间、浅深色、760px 窄窗、540px 矮窗、宽度设置及草稿保留。详情见[窗口回执](assets/2026-11-26-composer-translation-toolbar/window-verified/welcome/result.json)和[几何测量](assets/2026-11-26-composer-translation-toolbar/window-verified/welcome/welcome-geometry.json)。首次验收在调整窗口后过早测量，加入字体就绪和两个渲染帧等待后原断言通过，未放宽布局要求，原记录保存在 `window/welcome/`。

发送、翻译的 500 毫秒保存延迟、快速反向切换、失败回滚、125% 缩放和减少动态效果通过[交互回归](assets/2026-11-26-composer-translation-toolbar/window-verified/motion/result.json)。所有窗口使用临时工作区及合成执行器，真实模型调用为零；进程和临时目录已清理。

下图来自实际隔离窗口，展示翻译位于“完全访问”旁边、加高后的编辑区。

![浅色输入区](assets/2026-11-26-composer-translation-toolbar/installed/welcome/welcome-bot-light.png)

![深色输入区](assets/2026-11-26-composer-translation-toolbar/installed/welcome/welcome-bot-dark.png)

首份候选构建期间，并行预览任务更新四项源文件，被构建一致性守卫拒绝；该包未安装。[拒绝记录](assets/2026-11-26-composer-translation-toolbar/package/rejected.json)及前后源码摘要保留，临时包已经按构建号和摘要[清理](assets/2026-11-26-composer-translation-toolbar/rejected-candidate-cleanup.json)。

预览任务最终界面测试 842 项通过，包含共享聊天组件；统一候选的构建输入已核对包含本轮五项通过验证的代码及窗口脚本，见[合并输入核对](assets/2026-11-26-composer-translation-toolbar/combined-package-inputs.json)。统一签名包 4,398 项源码在构建前后保持一致，构建用时 178.305 秒，严格签名通过，见[安装包身份](assets/2026-11-26-composer-translation-toolbar/installed-build.json)。

安装版直接启动的隔离布局及交互两组验收分别用时 12.875 秒、26.206 秒，均在 60 秒硬上限内完成，退出码 0，测试前后应用摘要相同，见[安装版核验](assets/2026-11-26-composer-translation-toolbar/installed/bundle-verification.json)。全部 4,398 项当前源码仍与该安装包一致，见[最终源码摘要](assets/2026-11-26-composer-translation-toolbar/source-final.json)；本轮测试进程、临时数据及端口清理见[交付复核](assets/2026-11-26-composer-translation-toolbar/delivery-review.json)。

## 6. 自己复核

在仓库依赖已安装、桌面已构建的 macOS 环境下，运行隔离窗口验收。测试使用临时工作区和合成执行器，结束后清理窗口及进程。

```sh
cd /Users/dragonfly/codeproject/Dravion
DRAVION_SMOKE_OUTPUT=/tmp/dravion-translation-toolbar-check node apps/desktop-client/scripts/smoke-electron.mjs --conversation-welcome
DRAVION_SMOKE_OUTPUT=/tmp/dravion-translation-motion-check node apps/desktop-client/scripts/smoke-window-lifecycle.mjs --composer-motion
```

## 7. 参考

需求见[欢迎输入区追加要求](../requirements.md#conversation-welcome-20261126)，实现位于 `third_party/openmausbot-ui/src/components/Composer.tsx`、`ChatView.tsx` 与 `apps/desktop-client/renderer/composer.css`、`claude-chat.css`。本轮修改见[限定范围差异](assets/2026-11-26-composer-translation-toolbar/task-diff.patch)，复用来源见[来源登记](../source-provenance.md)，原始验证汇总见[阶段记录](../milestones/U-universal-desktop.md#composer-translation-toolbar-20261126)。

保留共享工作区其他改动，未提交或推送。
