# U Codex 信息输出时间线报告

日期：2026-11-25  
范围：R18／R29／R33／R78／R82／R96，助手消息、工具摘要和历史图片。

## 1. 一句话结论

输出区已按用户参考图完成并安装，正文、工具摘要、图片缩略图和状态行均已通过窗口验收。历史图片和原始工具详情继续可查。

## 2. 做完了什么

**正文平铺。** 助手文字使用 14px 字号、24px 行高，取消外层聊天气泡，保留 Markdown、表格、引用及原消息操作。正文与工具行沿同一阅读列排列，深色输出背景按参考图设置。

**操作摘要。** 连续完成的文件操作和命令按实际类型归纳为灰色行，公开进度和重连状态保持各自位置。正在运行的命令单独显示，长命令只在界面省略；完整输入与输出仍在原详情中，失败和未确认状态不会被写成完成。

**运行状态准确。** 原生步骤时间只保留到秒，旧界面按毫秒比较轮次开始时间，会偶尔把真实运行标成未确认。现在直接使用宿主确认的当前执行标记，历史记录和结束轮次继续排除。

**图片直接预览。** 图片回执与其他工具分开分组，默认显示“已查看 N 张图像”和 106×80px 缩略图。缩略图可收起、用键盘切换及打开既有放大预览；缺失历史像素的旧记录保留明确提示，不拿当前文件或失败工具中的旧数据冒充。

**CLI 与 App 的分工。** 用户截图中的界面由 Codex App 渲染。终端的 `codex` 有自己的 TUI；App Server 向客户端提供会话、轮次、消息与工具事件，Dravion 使用这些事件自行绘制界面。[官方平台说明](https://developers.openai.com/blog/codex-as-a-platform)、[App Server 文档](https://learn.chatgpt.com/docs/app-server)和 [CLI TUI 源码](https://github.com/openai/codex/tree/main/codex-rs/tui)支持这一分工。截图不是可直接嵌入 Dravion 的 CLI 桌面控件。

## 4. 证据

验收使用隔离工作区与实际 Electron 窗口，不访问正式聊天或在线模型。参考图中的进度段落和旧测试数字只作为明确的显示夹具回放，不能当作本轮新增的模型或测试回执。

| 检查 | 结果与证据 |
| --- | --- |
| 输出、分组、预览与消息回归 | 39 个文件、625 项通过，3.122 秒；[回执](assets/2026-11-25-codex-output-timeline/final-ui-tests.json) |
| 宿主投影 | 150 项通过，0.641 秒；[回执](assets/2026-11-25-codex-output-timeline/confirmed-state-projection-tests.json) |
| 桌面类型与构建 | 类型检查 1.796 秒、前端与宿主构建 16.647 秒；[类型](assets/2026-11-25-codex-output-timeline/final-typecheck.json)、[构建](assets/2026-11-25-codex-output-timeline/final-build.json) |
| 原生隔离夹具 | 构建通过，24.211 秒；[回执](assets/2026-11-25-codex-output-timeline/native-build.json) |
| 整仓验证 | 144 个文件通过、3 个跳过，1,878 项通过、10 项跳过，27.021 秒；[回执](assets/2026-11-25-codex-output-timeline/repository-final-confirmed.json)、[日志](assets/2026-11-25-codex-output-timeline/repository-final-confirmed.log) |
| 开发构建实际窗口 | 浅深色、900px 窄窗、图片字节、键盘、详情和历史重载通过；[窗口回执](assets/2026-11-25-codex-output-timeline/window-positioned/result.json)、[几何与图片摘要](assets/2026-11-25-codex-output-timeline/window-positioned/output-checks.json) |
| 原读图回归 | 放大窗口、旧记录缺图提示及历史身份通过；[回执](assets/2026-11-25-codex-output-timeline/tool-images-regression/result.json)、[清理](assets/2026-11-25-codex-output-timeline/tool-images-regression/fixture-cleanup.json) |
| 签名候选包 | 构建 20261125082326；4,241 个输入前后一致，127.910 秒，严格深度签名通过；[构建回执](assets/2026-11-25-codex-output-timeline/release/build.json) |
| 包内窗口与发布检查 | 本轮输出 5 组功能及无异常检查通过；既有工作区、输入控件、长任务检查通过；[最终输出](assets/2026-11-25-codex-output-timeline/packaged-window/result.json)、[发布检查与清理](assets/2026-11-25-codex-output-timeline/release/provenance.json) |
| 正式安装与数据 | 构建 20261125082326 已安装，370 条消息、165 项分工及配置／知识／附件摘要一致；[安装回执](assets/2026-11-25-codex-output-timeline/release/installation.json)、[独立核验](assets/2026-11-25-codex-output-timeline/installed-proof.json) |

上述测试集合有重叠，不相加宣称独立总数。原生夹具在临时目录实际保存图片、修改并回读文件、运行安全命令；门控有明确超时。图片接口返回字节的 SHA-256 与原消息回执相同，修改原路径后仍返回历史像素。

最终截图由候选包的实际窗口产生，正文、图片、摘要与重连的阅读顺序可与[用户原图](assets/2026-11-25-codex-output-timeline/reference.png)比较。缩略图 106×80px，正文 14px／24px，完成回答透明背景、无外层圆角或内边距；[几何与字节回执](assets/2026-11-25-codex-output-timeline/packaged-window/output-checks.json)保留实际值。

![包内深色输出区](assets/2026-11-25-codex-output-timeline/packaged-window/output-dark-reference.png)

更多界面可打开[深色完整窗口](assets/2026-11-25-codex-output-timeline/packaged-window/output-dark-wide.png)、[浅色完整窗口](assets/2026-11-25-codex-output-timeline/packaged-window/output-light-wide.png)、[浅色窄窗](assets/2026-11-25-codex-output-timeline/packaged-window/output-light-narrow.png)和[历史重载](assets/2026-11-25-codex-output-timeline/packaged-window/output-history.png)。均为隔离数据，没有在线模型请求；窗口结束后正常退出并删除临时工作区。

正式应用已重新打开，主程序和原生宿主运行正常，未携带调试或夹具参数。安装内容与已验候选包相同，旧版本保留在废纸篓的本轮专属目录，额外候选副本已清理；安装器未写业务数据。

窗口初验暴露了运行时间精度问题；[原失败状态](assets/2026-11-25-codex-output-timeline/window-verified/failure-state.json)和[失败窗口](assets/2026-11-25-codex-output-timeline/window-verified/failure.png)保留。修复由宿主明确传递运行标记，类型检查还补齐了共享消息与轨迹类型的声明。[原类型错误](assets/2026-11-25-codex-output-timeline/confirmed-state-typecheck.log)及最终回执均可复核。

其他初验记录包含语言包测试准备、过期源码库存、临时目录符号路径和截图滚动定位。一次 DSH 进程短等待失败后，单独复验与完整验证通过；本轮沙箱禁止 ps 的清理测试在允许进程检查后按原断言通过。失败记录留在同名证据目录，没有改写为成功。

## 6. 怎么自己复核

在本仓库根目录、依赖已安装的 macOS 环境执行。窗口脚本只创建自己的临时工作区，结束后关闭窗口和执行器；图像输入复用仓内已归档的隔离截图。

```sh
npm run verify
npx vitest run --config apps/desktop-client/renderer/chat-notices.vitest.config.ts
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' \
DRAVION_SMOKE_OUTPUT='/private/tmp/dravion-output-review' \
node apps/desktop-client/scripts/smoke-window-lifecycle.mjs --codex-output
```

## 7. 参考

本轮复用已有分组、Markdown、详情和预览，没有新增界面框架或导入 Codex 私有源码。

- [需求](../requirements.md#codex-output-timeline-20261125)、[U 阶段完成记录](../milestones/U-universal-desktop.md#codex-output-timeline-20261125)、[源码来源](../source-provenance.md)。
- 渲染胶水：`apps/desktop-client/renderer/ExecutionRun.tsx`、`execution-timeline.css`、`tool-images.tsx` 与 `apps/desktop-client/shared/execution-activity.ts`。
- 原组件接入：`third_party/openmausbot-ui/src/components/ChatView.tsx`、`GroupView.tsx`、`ActivityRun.tsx`、`ToolActivity.tsx`；顺序分组为 `third_party/openmausbot-ui/src/lib/activity-runs.ts`。
- [原图及摘要](assets/2026-11-25-codex-output-timeline/reference.json)、[上游补丁记录](../../third_party/openmausbot-ui/DRAVION-PATCHES.md)。

保留原有工作区改动；未提交或推送。
