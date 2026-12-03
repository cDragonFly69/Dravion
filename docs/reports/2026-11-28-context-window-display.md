# 上下文用量显示与容量变化排查

日期：2026-11-28。范围：R97 原生聊天上下文提示，及截图会话的用量异常。

## 1. 结论

上下文提示已改成与参考图相同的信息结构：标题、已用与剩余比例、已用与总 token。界面验证和前端构建通过，当前安装的 App 尚未更新。

“容易满”确有配置原因：所选 Sol 模型缺少模型资料，CLI 将有效容量从 475,000 回退为 258,400，并改变工具装载方式。历史会话恢复时还追加了环境和技能说明；现有记录不能精确分摊每一部分占用了多少 token。

## 2. 做完了什么

### 提示与 Codex 截图一致

悬停、点击或键盘打开后，提示居中显示三行，去掉原来的横向进度条。保留实际容量、估算提示、分类、按需加载工具以及危险用量颜色；超过容量时，剩余显示为 0%，不显示负数。

中文、繁体中文和英文均已处理。数值仍来自当前会话的最近一次 CLI 测量，不通过改变分母让界面看起来更空。浮层复用现有 Popover，新增显式 readout 外观，其他浮层默认外观保持原样。

![新的 Dravion 上下文提示，真实组件的隐藏浏览器截图](assets/2026-11-28-context-window-display/screenshots/native-chat__usage__NativeChatContextUsageRing--dravionReading.dark.png)

### 窗口为什么变小

全局配置指定的模型目录只有两个 Astra 模型，未包含会话所选的 gpt-6.1-sol。本机正常模型缓存包含该模型，原始窗口为 500,000、有效比例为 95%，对应 475,000。实际历史中发生了以下变化，时间均为上海时间。

| 测量时间 | 当前上下文 token | CLI 报告窗口 | 占用比例 |
| --- | ---: | ---: | ---: |
| 11 月 27 日 09:22 | 21,780 | 475,000 | 4.59% |
| 11 月 28 日 14:22 | 103,351 | 258,400 | 40.00% |
| 11 月 28 日 23:36 | 105,614 | 258,400 | 40.87% |

三次均为同一会话、同一模型和 low 等级。截图中的 105.6k 对应最近一次 105,614，累计消耗当时为 316,135；因此不存在把累计费用用量误当成上下文的计算错误。

为确认因果，使用本机 Codex CLI 0.172.0、临时 HOME、相同合成工具和本机接收端对照，只改变模型目录是否包含所选模型。缺失目录再次出现元数据警告并报告 258,400；补齐目录后无警告，报告 475,000。没有调用真实模型或修改用户配置。

### 为什么输入用量也变大

同一实验中，两组 MCP 都成功返回 48 个相同工具。缺少模型资料时，48 个工具被全部展开到首个请求；完整资料启用该模型声明的代码工具模式，首个请求不再展开这些合成工具定义。

| 对照项 | 缺少所选模型资料 | 包含所选模型资料 |
| --- | ---: | ---: |
| CLI 有效窗口 | 258,400 | 475,000 |
| 成功列出的合成工具 | 48 | 48 |
| 首请求展开的合成工具 | 48 | 0 |
| 完整请求 JSON 大小 | 106,792 字节 | 55,461 字节 |

工具字段变少时，输入消息本身反而变长，所以记录了整个请求并检查合成工具名称和描述是否移入输入消息，避免只看 tools 字段得出错误结论。此实验在接收请求后主动返回 503；它证明请求装配差异，不证明工具执行成功或真实 token 节省幅度。

历史恢复时另有 16,338 字符的开发者说明及 307 字符的环境信息加入，下一次恢复又加入 9,395 字符的说明；这两轮用户正文均只有 2 字符。它们也是上下文增长来源，但字符、请求字节和服务端 token 口径不同，不能用合成实验推算历史新增的 81,571 token 各自来自哪里。

最后一轮还报告了 103,168 个缓存输入 token。它们仍属于本次输入，缓存命中不会让这些内容从当前上下文中消失。

### 与图一如何比较

图一约 37%，图二约 41%，当前只差约 4 个百分点。图一使用 GPT-6 Astra Max，图二使用 GPT 6.1 Sol Low，不能视作相同条件下的容量实验；本机 Astra 缓存的有效窗口本来就是 258,400。

配置中没有设置自动压缩阈值覆盖，本轮检查也没有发现 Dravion 禁用 Codex 自动压缩；手动压缩仍走原生 thread/compact/start。此次历史没有压缩事件，因此没有验证这条会话实际触发自动压缩后的表现。

## 3. 本轮边界

本轮完成展示修改与原因诊断，没有修改全局 CC Switch 目录、账号、所选模型或自动压缩策略，也没有修复真实会话的模型资料加载。显示变化不能当作上下文成本已经降低。

根本修复应让会话实际执行器读取与所选模型、来源一致的可信资料，同时保留其他工具与技能配置；仅硬写一个更大窗口无法修复工具模式。当前全局 provider 为 custom，而这条旧会话保留 openai，不能把全局目录覆盖直接当作安全的会话修复方案。此项涉及运行配置隔离，未混入这次展示改动。

本轮未生成或替换安装包。前端生产资源已经构建；截图证明真实组件的显示与交互，不代表安装版更新、真实模型回答或其他平台的完整 App 验收。用户无需提供额外资料即可复核本轮结果。

## 4. 验证与证据

隐藏 Chromium 验证了 7 个场景的明暗主题，共 14 组：参考读数、实际读数、280px 英文窄版、繁体、超容量、估算及按需工具。文字、无横向进度条、32px 点击区、视口边界、Esc 关闭与 Enter 打开均通过，页面无异常，浏览器与服务已关闭。

[组件结果](assets/2026-11-28-context-window-display/rendered.json)、[验收脚本](assets/2026-11-28-context-window-display/verify-rendered.mjs)和[进程清理](assets/2026-11-28-context-window-display/process-cleanup.json)可复核。生产 renderer 构建用时 15.589 秒，退出 0，并通过启动资源图检查，见[构建回执](assets/2026-11-28-context-window-display/renderer-build.json)。

最终增量门禁耗时 65.938 秒，41 类中 31 类通过，包含本轮代码质量、lint、类型、关联测试和导入边界。本轮 6 个产品文件定向格式检查通过。门禁执行前后真实 Git index 均未变化。

门禁期间另一个任务继续修改共享工作树，因此选择集从本轮 6 文件增加为 19 文件。剩余 10 类失败涉及其他文件的格式、同步文件与数据库调用、定时器、翻译目录遗留项、React 编译，以及被移动测试文件的 ENOENT；不能登记整仓通过。初轮发现的本轮 Popover 直接重写样式和翻译占位符不匹配均已修正，最终对应检查通过。

[最终门禁原文](assets/2026-11-28-context-window-display/gate-output.txt)、[结果](assets/2026-11-28-context-window-display/gate-result.json)、[初轮记录](assets/2026-11-28-context-window-display/gate-output.initial.txt)、[本轮补丁](assets/2026-11-28-context-window-display/source-changes.diff)与[源码指纹](assets/2026-11-28-context-window-display/source-changes.json)均保存在仓库中。

真实历史仅摘录数值和模型能力，未复制原始会话、数据库或凭据。[脱敏历史](assets/2026-11-28-context-window-display/diagnosis.json)与[合成对照](assets/2026-11-28-context-window-display/model-metadata-probe.json)分别保留观测和实验结果。调试脚本的早期失败及修正见[尝试记录](assets/2026-11-28-context-window-display/diagnostic-attempts.json)。

## 5. 自行复核

界面验证需要本仓库依赖、Node 24、pnpm 12.18.0、Chrome，以及本机回环监听权限。它使用合成读数，结束后自动关闭浏览器；不会发送真实聊天。

```sh
cd /Users/dragonfly/codeproject/Dravion
env PATH="/Users/dragonfly/codeproject/Dravion/.dravion/orca-toolchain/node_modules/.bin:$PATH" \
  ORCA_BACKGROUND_LAUNCH=1 \
  node docs/reports/assets/2026-11-28-context-window-display/verify-rendered.mjs
```

元数据对照需要 macOS、本机 Codex CLI 0.172.0 及已有模型缓存。合成接收端故意拒绝请求，脚本只统计装配结果；macOS sandbox 禁止外网，仅放行 localhost，临时配置和进程在结束时清理。

```sh
python3 docs/reports/assets/2026-11-28-context-window-display/probe-model-metadata.py \
  --cli /opt/homebrew/lib/node_modules/@openai/codex/node_modules/@openai/codex-darwin-arm64/vendor/aarch64-apple-darwin/bin/codex \
  --catalog /Users/dragonfly/.codex/models_cache.json \
  --output /tmp/dravion-context-model-metadata.json
```

历史提取脚本接受 rollout、Codex 配置目录和输出路径，读取后只保存长度与数值。它不修改会话或配置，具体参数见资产目录中的 inspect-context.py；输出内容随用户继续聊天而变化。

## 6. 参考

需求记录见 [R97 增量](../requirements.md#r97-context-window-display-20261128)，完成记录见 [OT 阶段](../milestones/OT-desktop.md#context-window-display-20261128)。展示代码在 NativeChatContextUsageRing.tsx，实际统计在 src/main/codex/structured/journal/codex-context-usage.ts；此前网络重连问题另见 [超时诊断](2026-11-28-codex-websocket-timeout.md)。

官方配置与工具文档仅用于核对机制，本轮具体因果以本机实验为依据：

```text
https://developers.openai.com/codex/config-reference/
https://developers.openai.com/api/docs/guides/tools-tool-search
https://developers.openai.com/cookbook/examples/gpt-5/codex_prompting_guide
```

保留 desktop/scheduler-visuals 分支及其他任务改动，未提交、推送或修改真实 Git index。
