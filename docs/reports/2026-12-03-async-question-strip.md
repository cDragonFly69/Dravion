# 异步自由文本提问条优化报告

日期：2026-12-03
范围：结构化对话中的异步自由文本提问卡片
结论：已落地并完成组件离屏渲染验证，带选项提问不受影响。

## 1. 一句话结论

异步自由文本提问不再弹出独立输入框，而是以紧凑的问题条贴在主输入框上方，用户可以像正常发消息一样直接回复。这套改动已经完成编码、格式校验、静态检查和离屏渲染截图；完整桌面端类型检查被另一个既有文件的报错卡住，但本次改动本身没有类型报错。

## 2. 做完了什么

**收敛双输入框为单一路径。** 异步提问本身就是把用户的下一条普通消息当作回答，之前单独再画一张带输入框和提交按钮的卡片，会导致屏幕底部同时出现两个输入框且高度冗余。现在纯文字异步提问会切换为贴在主输入框上方的紧凑提示条，只在 `src/renderer/src/components/native-chat/prompts/NativeChatAsyncQuestionStrip.tsx` 和 `src/renderer/src/components/native-chat/prompts/NativeChatStructuredAsyncQuestion.tsx` 内分流，带预设选项的提问仍沿用原交互卡片。

**弱化重复正文并支持一键展开聚焦。** 问题条默认将每个问题收在两行以内，多题时用等宽数字编号对齐；点击问题条可以展开或收起全文，同时把输入焦点交给下方主输入框。右侧保留跳过按钮，用于隐藏本次异步提问。

**补充中英文文案与组件夹具。** 在 `src/renderer/src/i18n/locales/en.json`、`src/renderer/src/i18n/locales/zh.json`、`src/renderer/src/i18n/locales/zh-Hant.json` 中补齐了提示文案，并在 `src/renderer/src/components/native-chat/prompts/NativeChatAsyncQuestionStrip.fixture.tsx` 中增加了改前卡片与改后单题、双题的离屏对比夹具。

## 3. 没做完什么

**未运行全仓 `tc:web` 绿灯通过。** 执行 `config/scripts/typecheck/project-execution/run-typecheck-projects-in-parallel.mjs --project=config/tsconfig.tc.web.json` 时，本次改动的四个文件没有报错，但仓库内既有的 `src/renderer/src/components/sidebar/workspace-card/activity/CompactAgentBrandAvatar.fixture.tsx` 存在两处既有类型报错（找不到 `RepoBadge` 模块以及 `state: "idle"` 不匹配联合类型），导致整条命令以退出码 2 结束。需要修复该既有文件后才能让全仓类型检查返回 0。

**未补齐其余八种小语种翻译。** 本次只更新了英文、简体中文和繁体中文三份语言包，其余语言会先回退到英文默认值。如果近期要发多语言版本，再按现有 i18n 流程统一补齐即可。

## 4. 证据

### 测试与静态检查

本次对改动的四个源码与夹具文件执行了 `oxfmt` 与 `oxlint`，结果为 0 警告、0 错误；同时运行了提问卡片相关的两组既有单元测试，共 14 项全部通过，耗时 10.13 秒。

```sh
./node_modules/.bin/oxlint \
  src/renderer/src/components/native-chat/prompts/NativeChatAsyncQuestionStrip.tsx \
  src/renderer/src/components/native-chat/prompts/NativeChatAsyncQuestionStrip.fixture.tsx \
  src/renderer/src/components/native-chat/prompts/NativeChatStructuredAsyncQuestion.tsx \
  src/renderer/src/components/native-chat/NativeChatStructuredSession.tsx

./node_modules/.bin/vitest run --config config/vitest.config.ts \
  src/renderer/src/components/native-chat/prompts/NativeChatQuestionCard.test.tsx \
  src/renderer/src/components/native-chat/prompts/NativeChatStructuredQuestionCard.test.tsx \
  --maxWorkers=2
```

### 截图

以下截图来自组件夹具的 Headless Chromium 离屏渲染，证明了深浅主题下的视觉层级、两行截断、多题等宽编号与改前卡片的高度对比；离屏渲染不包含真实的会话传输层，因此不直接证明发送消息后的服务端收起时序。

改前完整提问卡片（深色主题，含标题栏、独立输入框与底部按钮行）：

![改前完整提问卡片深色主题](assets/2026-12-03-async-question-strip/before-card-dark.png)

改后单题提示条（深色主题）：

![改后单题提示条深色主题](assets/2026-12-03-async-question-strip/after-strip-dark.png)

改后双题提示条（深色主题与浅色主题）：

![改后双题提示条深色主题](assets/2026-12-03-async-question-strip/after-strip-two-dark.png)

![改后双题提示条浅色主题](assets/2026-12-03-async-question-strip/after-strip-two-light.png)

## 5. 怎么自己复核

在仓库根目录执行以下命令，可以在本地重新生成改前与改后的深浅色对比截图，输出位于 `.cache/fixtures/`。

```sh
TAVRO_BACKGROUND_LAUNCH=1 node config/scripts/component-fixtures/fixtures-shot.mjs \
  native-chat/prompts/NativeChatAsyncQuestionStrip:strip \
  native-chat/prompts/NativeChatAsyncQuestionStrip:stripTwoQuestions \
  native-chat/prompts/NativeChatAsyncQuestionStrip:cardBefore \
  --theme both --scale 2
```

## 6. 参考

- 新增组件：`src/renderer/src/components/native-chat/prompts/NativeChatAsyncQuestionStrip.tsx`
- 接入位置：`src/renderer/src/components/native-chat/prompts/NativeChatStructuredAsyncQuestion.tsx`
- 对比夹具：`src/renderer/src/components/native-chat/prompts/NativeChatAsyncQuestionStrip.fixture.tsx`
- 呈现规范：`docs/reporting.md`

---

改动停留在当前工作区，未创建提交。
