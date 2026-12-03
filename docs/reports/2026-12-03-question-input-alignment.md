# 询问卡片输入文字居中修复

输入文字偏上的问题已修复，单行文字与勾选标记垂直居中，长文本按内容增高。这份报告记录原对齐修复，修复已纳入随后完成的参考图新版。[新版报告及安装状态](2026-12-03-question-card-reference.md)

## 完成的调整

原输入框聚焦后强制增加到两行高，文字从顶部开始排版，勾选标记却在整块区域中间，导致截图中的错位。现已移除聚焦时的额外空行和对应滚动逻辑，单行采用上下对称留白，继续复用现有 `ImeTextarea`、聊天字号和间距令牌。

默认字号下，单行文字与勾选标记的中心偏差从约 11.5 像素缩小至 0.008 像素。空输入提示、附言、长文本和大字号均已检查，中文组合输入、回车确认及多行编辑通过实际浏览器操作验证。

## 待完成事项

原候选包 `1.4.214-local.1796274252301.c276d0b22a8a` 的安装审批超时，命令未执行。用户随后已明确授权再次安装，并要求按参考图调整整体卡片，最终候选包和当前安装状态统一记录在新版报告中。[原安装记录](assets/2026-12-03-question-input-alignment/installation-pending.json) · [新版安装状态](2026-12-03-question-card-reference.md)

整仓 `pnpm check:changed` 在 `git merge-base origin/main HEAD` 退出。当前 Git 基线缺少共同祖先，因此本轮只能提供定向检查、生产构建与实际渲染证据。[门禁输出](assets/2026-12-03-question-input-alignment/changed-check.txt)

## 验证证据

生产组件的八种输入状态分别在浅色和深色主题截图，共 16 个场景。另通过脚本测量尺寸并操作输入框，验证聚焦前后高度、换行粘贴、组合输入确认、附言与原选项一起提交、多行 Enter 编辑。[组件截图记录](assets/2026-12-03-question-input-alignment/fixtures.txt) · [测量与交互结果](assets/2026-12-03-question-input-alignment/input-check.json)

![修复后的单行输入](assets/2026-12-03-question-input-alignment/native-chat__prompts__NativeChatQuestionCardInput--focused.light.png)

![深色长文本输入](assets/2026-12-03-question-input-alignment/native-chat__prompts__NativeChatQuestionCardInput--wrapped.dark.png)

实际签名桌面包使用临时隔离资料与本地脚本提供方，分别在 1280 × 800 和 800 × 800 视口核验明暗主题，并完成两步回答回传。页面错误、失败资源请求和测试进程残留均为 0，窗口全程隐藏。验证覆盖本地界面与消息链路，使用合成问题和回答。[桌面回执](assets/2026-12-03-question-input-alignment/desktop.json)

格式、lint、Web 类型检查及生产构建通过。安装包的 1746 个源文件与 renderer 文件哈希匹配，固定开发身份与深度严格签名验证通过。ASAR SHA-256 为 `49fdf570be764ee28d252082ac766550ebf474bbb0761686223c1faf1c03f05f`。[格式](assets/2026-12-03-question-input-alignment/final-format.txt) · [lint](assets/2026-12-03-question-input-alignment/final-lint.txt) · [类型](assets/2026-12-03-question-input-alignment/typecheck-web.txt) · [构建](assets/2026-12-03-question-input-alignment/build.txt) · [签名与内容](assets/2026-12-03-question-input-alignment/package-result.json)

夹具首次加载记录了自身 `favicon.ico` 的 404，已在验证回执中单独保留。正式组件截图的 16 个场景无页面错误，桌面资源检查通过。验证脚本初次使用了错误的答案字段，已按实际 `indices` / `other` 返回结构修正并重新通过，原失败信息保留在命令记录中。

## 自行复核

在仓库根目录使用已有 Node 24 和 pnpm 12.18.0 工具链运行以下命令，可重现明暗截图。验证完成后关闭本次夹具服务。

```sh
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export TAVRO_BACKGROUND_LAUNCH=1
pnpm fixtures:shot native-chat/prompts/NativeChatQuestionCardInput --theme both
pnpm fixtures:shot --stop
```

## 参考

实现复用 Tavro 既有询问卡片，改动保留在当前 `desktop/scheduler-visuals` 分支。[需求](../requirements.md#r97-question-input-alignment-20261203) · [阶段完成记录](../milestones/OT-desktop.md#question-input-alignment-20261203) · [输入组件](../../src/renderer/src/components/native-chat/prompts/NativeChatQuestionAnswerField.tsx) · [组件夹具](../../src/renderer/src/components/native-chat/prompts/NativeChatQuestionCardInput.fixture.tsx)
