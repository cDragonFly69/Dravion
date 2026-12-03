# DeepSeek 回复 Token 用量报告

日期：2026-11-24  
范围：R29、R57、R82 与 R96 的 DeepSeek 回复用量展示和累计审查  
结论：现有代码已覆盖消息级真实用量及会话／任务累计；隔离测试和获批的 localhost fixture 验证均通过。

## 1. 一句话结论

代码路径能够呈现模型回执中的实际 Token 数，并把未报告、进行中、部分回执和失败调用分开表达。会话与任务累计使用调用账本并按会话归属汇总，完整账本统计不受消息页数限制。隔离测试和经批准的 localhost fixture 集成验证均通过；没有执行安装或真实 DeepSeek 服务验收。

## 2. 做完了什么

**逐条显示用量。** DeepSeek 的每条模型回复携带调用 ID、模型来源、真实输入／缓存／输出 Token 和状态；没有回执时显示未报告或统计中，部分回执会明确标记不完整。ChatView 与 GroupView 已挂载 `MessageUsage`，只有带模型回执的 Bot 回复行展示用量，不在工具过程行重复显示。组件实现位于 `apps/desktop-client/renderer/MessageUsage.tsx`，接线位于 `third_party/openmausbot-ui/src/components/ChatView.tsx` 与 `GroupView.tsx`。

**累计按会话隔离。** Bot、员工私聊、项目任务和任务群分别按频道或任务 ID 统计；失败调用的已报告用量仍保留，未知用量不按零计入。ChatView 读取 `bot.tokenUsage`，GroupView 读取 `group.tokenUsage`，嵌入视图也接入了汇总组件；统计从完整调用账本读取，不依赖当前加载的消息分页。汇总位于 `apps/desktop-client/host/workspace-usage.ts`，视图接线位于上游适配文件。

**步骤回执去重并保留部分结果。** DSH 逐步骤回执以事件序号去重，已收到的步骤用量在后续缺失或失败时仍保留，并标记统计不完整。规则位于 `apps/runtime-host/dsh/desktop-events.mjs`，对应转换测试位于 `apps/runtime-host/test/workspace-dsh.test.ts`。

## 3. 没做完什么

**真实 DeepSeek 服务与安装版验收未执行。** 本次仅审查代码并运行隔离测试，没有发起真实模型请求或安装应用；因此不能据此确认供应商线上回执或安装包行为。嵌入视图的汇总组件已接线，但本次浏览器 smoke 没有单独验证右侧嵌入布局。若需要线上验收，需在已配置 DeepSeek 连接的环境执行真实调用并单独记录结果。

## 4. 证据

本次隔离验证覆盖界面状态、DSH 回执映射、分页外完整汇总、旧版任务累计去重及跨会话隔离。获批的 localhost fixture 重跑后，相关三个测试文件共 12 项全部通过。逐条命令、测试输出与首次沙箱权限失败记录见 [`test-results.txt`](assets/2026-11-24-deepseek-token-usage/test-results.txt)。

隔离浏览器使用合成数据和零次付费模型调用，确认 Bot 会话显示累计 2,000 Token、任务显示累计 3,100 Token、单条回复及缺失回执分别显示，并在重载后保留用量。浅色和深色主题下，Bot 会话汇总均通过几何断言，位于标题行下方且完整处于视口中。页面无 JavaScript 错误或被拦截请求；截图为真实浏览器 DOM 渲染证据，不代表线上 DeepSeek 服务回执。

![Bot 会话用量的隔离浏览器截图](assets/2026-11-24-deepseek-token-usage/browser/conversation-tokens.png)

![深色主题下 Bot 会话用量的隔离浏览器截图](assets/2026-11-24-deepseek-token-usage/browser/conversation-tokens-dark.png)

![项目任务用量的隔离浏览器截图](assets/2026-11-24-deepseek-token-usage/browser/task-tokens.png)

### 测试

Renderer 用量组件 12 项测试通过；DSH 用量转换 7 项测试通过。主 agent 获批后，在隔离 localhost 环境重跑 workspace 用量、会话累计和 DSH 测试，3 个文件共 12 项全部通过。最新 renderer 构建后，隔离浏览器 smoke 的四组综合检查覆盖 Bot 会话、未知用量、键盘展开、浅深主题位置、重载和项目任务；无头 Chrome 由脚本 finally 关闭。

REA 与 Craft Anything 对已安装 DSH 产物和其事件投影／会话统计实现做了只读静态分析。证据及覆盖限制见 [`analysis-runs.json`](assets/2026-11-24-deepseek-token-usage/research/analysis-runs.json) 与 [`craft-analysis.json`](assets/2026-11-24-deepseek-token-usage/research/craft-analysis.json)；分析对象是本地构建产物，Craft 结果注明静态分析，不涵盖运行时动态行为。

## 6. 怎么自己复核

在仓库根目录执行以下命令。构建生成 smoke 使用的最新 renderer；烟测运行合成回执 fixture 并启动无头 Chrome 与 localhost host server，所有进程由脚本清理。

```sh
cd apps/desktop-client
npm run build:ui
DRAVION_SMOKE_RENDERER="$PWD/dist/renderer" npm exec tsx -- scripts/smoke-token-usage.ts
cd ../..
npx vitest run apps/desktop-client/test/workspace-usage.test.ts apps/desktop-client/test/conversation-token-usage.test.ts apps/runtime-host/test/workspace-dsh.test.ts
```

## 7. 参考

- 需求编号：R29、R57、R82、R96。
- 代码：`apps/desktop-client/renderer/MessageUsage.tsx`、`apps/desktop-client/shared/message-usage.ts`、`apps/desktop-client/host/workspace-usage.ts`、`apps/runtime-host/src/workspace-dsh.ts`、`apps/runtime-host/dsh/desktop-events.mjs`。
- 研究证据：`docs/reports/assets/2026-11-24-deepseek-token-usage/research/analysis-runs.json` 和 `craft-analysis.json`。
- 上游适配记录与摘要：`third_party/openmausbot-ui/DRAVION-PATCHES.md` 和 `patch-manifest.json`。
- 验收状态：隔离单测与获批 localhost fixture 验证已通过；未执行安装或真实 DeepSeek 服务验收。
