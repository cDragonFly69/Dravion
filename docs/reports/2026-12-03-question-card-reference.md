# 询问与选择卡片参考图还原

卡片已按参考图改为紧凑编号选项和一体式输入栏，实际桌面提交已验证成功。新版签名包已就绪，本机安装因自动审批两次超时而尚未执行。

## 完成的调整

外卡片使用淡边框与圆角，顶部显示问号、问题标题和关闭按钮。选项改为编号行，悬停时显示浅灰底和右侧箭头。输入栏包含铅笔、语音、跳过和胶囊发送按钮，聚焦显示蓝色细边框。[参考图](assets/2026-12-03-question-card-reference/reference.png)

输入文字与铅笔垂直居中，宽度不足时将操作按钮放到输入栏第二行，文字大小随聊天字号缩放。必答问题按现有回答规则隐藏跳过按钮，多步问题通过顶部步骤与方向按钮切换。

实际桌面验证发现单选附言会被主机按两个答案拒绝。现有回答转换函数现在把选项文字和附言组成一条完整自由回答，继续接受既有主机校验，并能经过旧版答案编码来回转换。[实现差异](assets/2026-12-03-question-card-reference/source-changes.patch)

## 待完成与验证限制

你已明确授权再次安装。最终包的两次安装尝试都在自动审批阶段超时，命令未执行，旧版备份尚未创建。当前安装版本为 `1.4.214-local.1796279145953.c276d0b22a8a`，候选版本为 `1.4.214-local.1796281091854.c276d0b22a8a`。下方终端命令可以执行相同的校验、正常退出、原子替换和备份流程。[安装状态](assets/2026-12-03-question-card-reference/installation-pending.json)

整仓 `pnpm check:changed` 在 `git merge-base origin/main HEAD` 失败。Web 类型检查前一轮通过，最终一轮出现其他工作中的 `NativeChatPaneHeader.fixture.tsx` 三处对象缺少 `truncated` 和 `target` 属性。本轮修改文件的定向 lint、回归测试和生产构建通过。[门禁记录](assets/2026-12-03-question-card-reference/changed-check.txt) · [类型检查](assets/2026-12-03-question-card-reference/typecheck-web.txt)

语音按钮复用现有听写功能，已验证启动事件、输入焦点和转写文字插入。本轮没有实际录制麦克风音频。桌面验证采用隔离资料和本地合成提供方，覆盖界面与回答传输链路。[组件交互记录](assets/2026-12-03-question-card-reference/input-check.json) · [桌面回执](assets/2026-12-03-question-card-reference/desktop.json)

## 验证证据

最终组件检查覆盖 20 个明暗状态与 12 组交互，包括单选、多选、附言、必答、多步回退、跳过、预览、中文输入法、粘贴换行、多行编辑及语音文字插入。单行文字与图标中心偏差为 0 CSS 像素。[检查脚本](assets/2026-12-03-question-card-reference/verify-input.mjs) · [检查结果](assets/2026-12-03-question-card-reference/input-check.json)

![浅色参考图布局](assets/2026-12-03-question-card-reference/reference-light.png)

![窄栏深色布局](assets/2026-12-03-question-card-reference/narrow-dark.png)

签名桌面包在 1280 × 800 和 800 × 800 视口分别通过明暗主题检查。选项与附言实际回传为“两种情况都有”和“输入和提交时都卡顿”组成的单条回答。页面错误、失败资源请求和临时桌面进程残留均为 0，窗口全程隐藏。[桌面结果](assets/2026-12-03-question-card-reference/desktop.json)

![签名桌面包中的询问卡片](assets/2026-12-03-question-card-reference/desktop-card-light-1280.png)

答案转换及既有 Claude 回复共 3 项回归测试通过。定向格式与 lint 通过，生产构建通过。最终包使用固定 Apple Development 身份，深度严格签名和 1758 个发行文件与源码哈希核对通过。`.vite` 元数据按已有打包配置排除。[回归测试](assets/2026-12-03-question-card-reference/answer-roundtrip.txt) · [lint](assets/2026-12-03-question-card-reference/lint.txt) · [回答转换 lint](assets/2026-12-03-question-card-reference/answer-lint.txt) · [构建](assets/2026-12-03-question-card-reference/build.txt) · [签名与文件校验](assets/2026-12-03-question-card-reference/package-result.json)

组件验证浏览器、夹具服务与桌面测试进程均已关闭。初次验证中的夹具路径错误、悬停动画等待不足和桌面回传失败保留在追加日志中，最新 JSON 记录最终结果。[组件日志](assets/2026-12-03-question-card-reference/input.txt) · [桌面日志](assets/2026-12-03-question-card-reference/desktop.txt) · [服务关闭](assets/2026-12-03-question-card-reference/fixture-stop.txt)

## 自行安装与复核

已生成的候选包位于仓库的 `.dravion/question-card-reference/package/mac-arm64/Tavro.app`。在终端运行以下命令即可安装，安装器会核对当前版本和候选签名，正常退出应用，保留旧版，并在替换失败时回滚。安装结束后重新打开 Tavro。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-12-01-model-picker-fidelity/install-built-app.py \
  .dravion/question-card-reference/package/mac-arm64/Tavro.app \
  --evidence docs/reports/assets/2026-12-03-question-card-reference \
  --backup .dravion/question-card-reference/previous-Tavro.app \
  --expected-version 1.4.214-local.1796279145953.c276d0b22a8a \
  --no-open
```

使用仓库现有 Node 24 和 pnpm 12.18.0 可重现组件交互。检查结束关闭夹具服务。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export TAVRO_BACKGROUND_LAUNCH=1
pnpm fixtures:shot native-chat/prompts/NativeChatQuestionCardReference --theme both
node docs/reports/assets/2026-12-03-question-card-reference/verify-input.mjs
pnpm fixtures:shot --stop
```

## 参考

实现复用 Tavro 既有询问卡片、语音控制和回答转换，修改保留在当前 `desktop/scheduler-visuals` 分支。前一轮输入居中修复已纳入本版，旧中间包的验证作为历史记录留存。[需求](../requirements.md#r97-question-card-reference-20261203) · [阶段记录](../milestones/OT-desktop.md#question-card-reference-20261203) · [文件与哈希](assets/2026-12-03-question-card-reference/changed-files.json) · [前一轮报告](2026-12-03-question-input-alignment.md)
