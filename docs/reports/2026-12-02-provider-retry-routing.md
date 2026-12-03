# 发送失败后切换提供方重试

提供方明确拒收后，可以切换提供方，在原消息上点「重试」。2026 年 12 月 2 日安装的 Tavro 已通过这条桌面流程。普通聊天和 Code 的模型按钮，以及 T3 Code 用量总览也在同一个安装包中。[按钮与用量报告](2026-12-02-model-button-t3-usage.md)

## 改了什么

上一版已经能切换路由，但有一种直接发送会把 403 写进会话日志，却没有给这条消息建重试卡。旧安装版复现时，提供方收到一次请求，桌面上的「重试」按钮数量为零。[修复前截图](assets/2026-12-02-provider-retry-routing/before-fix/01-no-retry-after-refusal.png) · [拒收记录](assets/2026-12-02-provider-retry-routing/before-fix/result.json)

现在，日志确认提供方未接收用户消息后，会为原消息保存一张手动重试卡。打开升级前的会话时，也会补回符合条件的卡片。已有接收证据、结果不确定或随后又发送过同样正文的历史记录会被排除。第二次拒收仍可在同一张卡上重试。[发送时的处理](../../src/main/native-chat/agent-session-journal/journal-domain-returned-send.ts) · [旧会话恢复](../../src/main/native-chat/agent-session-journal/journal-open-refused-sends.ts)

在会话空闲时切换来源，点击重试会使用当前提供方、型号和思考档位。普通排队消息使用入队时保存的选项。恢复 Codex 旧线程遇到提供方已被移除时，应用会核对续接线程实际采用的提供方后再发送。[来源切换](../../src/main/cc-switch/cc-switch-session-selection.ts) · [线程续接](../../src/main/codex/structured/threads/codex-structured-thread-open.ts)

## 验证范围

桌面验收使用本机两个 HTTP 测试提供方、脚本化 Codex CLI 及独立的用户资料。结果覆盖桌面输入、真实应用日志、切换和发送。真实账号的授权、网络和计费仍取决于各提供方。

仓库增量检查因当前分支与 `origin/main` 没有共同祖先而退出。单独执行 Node 类型检查时，更新器仍报三个已有错误，先前的整仓检查中也有相同诊断。[本次增量检查](assets/2026-12-02-provider-retry-routing/signed-ui/check-changed.txt) · [本次 Node 类型检查](assets/2026-12-02-provider-retry-routing/signed-ui/node-typecheck.txt) · [此前以 HEAD 为基线的完整检查](assets/2026-12-02-provider-retry-routing/check-changed-head.txt)

## 桌面实测和安装

提供方一以 `gpt-5.4 / low` 收到原文一次，返回 HTTP 403。切换到提供方二后，请求数保持不变。点击原卡的「重试」后，提供方二以 `gpt-5.5 / high` 收到一次，返回 HTTP 200。两次送出的完整文本哈希一致，聊天中只显示一条用户消息。两次尝试指向同一卡号。[失败时](assets/2026-12-02-provider-retry-routing/signed-ui/01-provider-one-refused.png) · [切换后](assets/2026-12-02-provider-retry-routing/signed-ui/02-provider-two-selected.png) · [请求次数、正文与卡号](assets/2026-12-02-provider-retry-routing/signed-ui/result.json)

![提供方二在原消息重试后返回回复](assets/2026-12-02-provider-retry-routing/signed-ui/03-provider-two-replied.png)

8 个相关文件共 46 项测试通过，含直接拒收、重复拒收、旧会话重开与来源切换。验证期间修正了恢复测试里仍指向旧 `orca:` 项目键的断言。7 个日志与会话文件的格式和 lint 检查通过。[测试结果](assets/2026-12-02-provider-retry-routing/signed-ui/targeted-tests.txt) · [格式与 lint](assets/2026-12-02-provider-retry-routing/signed-ui/journal-format-lint.txt)

macOS ARM64 本机开发签名版 `1.4.214-local.1796187067299.c276d0b22a8a` 已安装到 `/Applications/Tavro.app`。安装位置通过深度签名校验，ASAR 与接受桌面实测的包相同。旧版 `1.4.214-local.1796182280377.c276d0b22a8a` 已移至系统废纸篓，安装只操作应用包。[安装回执](assets/2026-12-02-provider-retry-routing/signed-ui/installation.json) · [包内文件核验](assets/2026-12-02-model-button-t3-usage/packaged/installed-content.json) · [构建与签名摘要](assets/2026-12-02-provider-retry-routing/signed-ui/build.txt)

## 自己复核

已安装的版本可以直接在聊天中复核。提供方明确拒收后，切换模型菜单里的提供方、型号和思考档位，然后点原消息上的「重试」。

要复现报告中的两个本机提供方，在 macOS 的仓库根目录用 Node 24、项目依赖和已安装的 Tavro 运行以下命令。脚本会创建独立资料并将截图和请求结果写入新的临时目录。

```sh
export PATH="$PWD/.dravion/orca-toolchain/node_modules/node/bin:$PATH"
export TAVRO_BACKGROUND_LAUNCH=1
evidence_dir=$(mktemp -d /private/tmp/tavro-retry-proof.XXXXXX)
node --import tsx docs/reports/assets/2026-12-02-provider-retry-routing/verify-loopback-retry.mts \
  /Applications/Tavro.app "$evidence_dir"
```

## 参考

此项对应 R97 的失败消息重试需求及 OT 桌面阶段。[需求](../requirements.md#r97-failed-provider-retry-20261202) · [完成记录](../milestones/OT-desktop.md#provider-retry-route-20261202)
