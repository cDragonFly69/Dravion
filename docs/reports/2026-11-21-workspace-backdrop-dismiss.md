# 工作空间弹窗点击遮罩关闭

日期：2026-11-21。范围：R29／R82，U 阶段。

## 当前结果

工作空间弹窗现在可以点击外侧遮罩关闭，返回原界面。新版已安装并重开。

## 做完了什么

共享工作空间弹窗启用原生 `closedby="any"` 关闭策略，继续使用既有取消事件和页面状态。点击外侧遮罩关闭，内部空白、控件操作以及从内部向外拖动保持弹窗。

实际窗口验证了 X、Esc 和遮罩关闭。遮罩关闭后聊天草稿保留，焦点回到账号入口。本轮产品源码只修改弹窗入口的一处属性，见[源码差异](assets/2026-11-21-workspace-backdrop-dismiss/source-changes.diff)。

## 验证范围

界面检查使用 macOS 签名 App、隔离工作区与合成资料，没有发送消息或调用真实模型。Windows／Linux 未在本轮实机验证。

## 证据

类型检查、整仓检查和实际窗口操作均通过。原生界面证据由 CUA 的真实输入、无障碍状态与截图取得，未使用模拟弹窗事件证明遮罩行为。

| 检查 | 结果与记录 |
| --- | --- |
| 桌面类型检查 | [通过](assets/2026-11-21-workspace-backdrop-dismiss/typecheck.json) |
| npm run verify | [1,571 项通过、1 项既有跳过](assets/2026-11-21-workspace-backdrop-dismiss/repository/verification.json)，26.997 秒，保留 60 秒测试硬上限 |
| 实际弹窗操作 | [检查通过](assets/2026-11-21-workspace-backdrop-dismiss/ui-verification.json)，覆盖内部点击、拖动、X、Esc、遮罩、草稿及焦点 |
| 构建与签名 | [构建回执](assets/2026-11-21-workspace-backdrop-dismiss/package/build.json)，4,083 个输入构建前后一致，严格签名通过 |
| 安装与数据 | [安装回执](assets/2026-11-21-workspace-backdrop-dismiss/installation.json)，受测包已安装并重开 |

安装位置为 `/Applications/Dravion.app`，版本 0.1.0，构建 `20261121161859`。320 条消息、139 条分工记录以及配置、知识库和附件摘要均保持，主应用及原生宿主正常运行，没有调试参数。

本轮隔离进程正常退出，临时工作区已删除；最终候选副本由安装器移除，旧安装版保留在废纸篓。见[夹具清理](assets/2026-11-21-workspace-backdrop-dismiss/fixture-cleanup.json)。

下面两张图展示实际操作前后。点击弹窗左侧遮罩后，回到原会话，输入框里的草稿仍在。

![关闭前的工作空间弹窗](assets/2026-11-21-workspace-backdrop-dismiss/modal-open-dark.png)

![点击遮罩后的原界面](assets/2026-11-21-workspace-backdrop-dismiss/modal-closed-dark.png)

## 自行复核

在账号菜单打开“外观与主题”，点击弹窗外侧的遮罩，应返回先前界面。重开后点击内部空白或操作控件，弹窗应保持；X 和 Esc 仍可关闭。

聊天有草稿时，再打开并通过遮罩关闭弹窗，草稿应仍在输入框中。复跑代码检查需要已安装仓库依赖，并使用尚不存在的证据目录。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run typecheck -w @dravion/desktop-client
python3 scripts/verify-dsh-desktop.py --suite repository --evidence-dir apps/desktop-client/.build/backdrop-recheck
```

## 参考

需求与完整完成记录分别见[需求记录](../requirements.md#workspace-backdrop-dismiss-20261121)和[U 阶段](../milestones/U-universal-desktop.md#workspace-backdrop-dismiss-20261121)。实现位于[工作空间弹窗入口](../../apps/desktop-client/renderer/DravionExtension.tsx)，复用原生 HTML dialog，无新增依赖或业务状态。原分支与已有工作区改动保留，未提交或推送。
