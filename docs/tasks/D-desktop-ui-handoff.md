# 交接任务书：Dravion 桌面端可视化与调度体验（可交给 DeepSeek）

工作目录：`/Users/dragonfly/codeproject/Dravion`（`main`）。桌面端代码在 `platforms/desktop`，用 Swift / SwiftUI 实现。请用中文回复。

**修改前必读**：根目录的 `AGENTS.md`；`platforms/desktop/AGENTS.md`，特别是其中“界面规范”和“模型时段规则”两部分，这些是用户确认过的规则；`platforms/desktop/IMPLEMENTATION.md`。

## 背景

用户要先把桌面端打磨好，再用它调度 Claude Code、Codex、DeepSeek Harness（DSH）、WorkBuddy，完成 Dravion 平台本身的开发。2026-10-29 第一次实际使用时，用户提出了以下要求（原话摘要）：

- 要能看出调度器**是否在运转、运转到了哪一步**；
- Agent 要像**员工**一样，参考主流 AI Agent 的“拉群”：有一个群聊页面，可以在里面发消息，能看到每个员工当前在做什么；可视化要做得好，有设计感；
- 每个员工要显示**实际使用的模型**：例如 Claude 通过 ccs / cc-switch 配置的模型、客户端当前使用的模型、思考级别；
- 点开具体任务，能看到**输出和代码**，像终端一样，不同内容用不同颜色高亮，配色采用 **Ghostty 终端**的颜色；
- 等待回答或额度恢复时，要**卡住等待，不消耗 token**；等有了回复或额度恢复后再继续；
- 模型降智监测、API 用量小组件**暂不考虑**，先把客户端做好。

## Claude 已经完成的部分（提交在 main 上）

- `RelayInbox`：本机自动化入口。在 `~/Library/Application Support/RelayNative/inbox/*.json` 放请求文件，就能新建、停止或恢复任务。
- 任务面板可以直接添加项目，不能提交时写明缺什么，目标提到项目以外的目录时会警告。
- 执行图谱节点重叠已修复。
- 额度用完的处理：如果下面第 1 项已经完成，`git log` 里会有 `fix(desktop): pause on subscription limits` 这样的提交；没有的话，第 1 项由你完成。

## 任务

1. **额度用完时暂停并自动恢复**（如果 Claude 还没完成）：
   - `RelayModelFailure.classify` 要识别 `You've hit your session limit · resets 2:20pm (Asia/Shanghai)`、`usage limit reached`、`weekly limit` 这类订阅窗口用完的消息；
   - 从消息里解析重置时间，按消息中的时区，算出下一个对应时刻；
   - 暂停任务，`resumeAt` 设为重置时间加 1 分钟，`automatic: true`；同一模型上的其他任务也一起等待；
   - 等待期间不能发出任何请求；
   - 加单元测试，覆盖带时区、不带时区、只有小时、跨午夜几种情况。
2. **员工与群聊页**（新的侧边栏一级入口“团队群聊”，图标用 Phosphor）：
   - 每个角色都是一个“员工”卡片：头像（按连接类型选图标或首字母）、名字、职责、连接类型、**实际模型**；
   - 状态分为空闲、思考中、执行命令、等待额度（显示倒计时）、等待回答、已暂停；
   - 显示当前子任务标题，以及最近一条动作（读文件、运行命令、写文件……）。
   - **实际模型的读取方式**：
     - 角色填了模型就用角色的；
     - 留空时读取客户端配置：Claude 读 `~/.claude/settings.json` 的 `model`，以及 cc-switch / ccs 当前生效的配置；Codex 读 `~/.codex/config.toml` 的 `model` 和 `model_reasoning_effort`；DSH、WorkBuddy 读各自的配置；
     - 读不到就写“客户端默认（未知）”，**不要猜**。
   - **群聊时间线**：用户消息、总调度的计划、每个员工的进展和结果，像群聊一样显示。底部是输入框：
     - 可以 @ 某个员工；
     - 消息通过现有的 `scheduler.addInstruction(runID, text:, roleID:)` 在下一次调用时生效；
     - 没有运行中的任务时，发送等同于新建任务。
   - 设计参照 Codex：中性色、黑色文字、品牌色只做点缀。动效要克制，遵守“减少动态效果”系统设置。
3. **全局运行状态**：
   - 侧边栏底部的“本机工作空间”改成实时状态：运行中 / 排队中 / 等待额度的任务数，当前有几个员工在干活；
   - 应用图标的 Dock 角标和菜单栏也同步显示。
4. **终端风格的输出查看器**：
   - 点开子任务或员工的一条记录，用等宽字体按终端样式显示命令、标准输出和错误、diff、代码块；
   - 配色采用 Ghostty 的默认配色，背景、前景和 16 色要在代码里写成常量，注明来源；
   - diff 的增删行、文件路径、退出码、错误分别用不同颜色；代码块按语言做简单的关键字高亮；
   - 支持复制、搜索、自动滚动到底部。
5. **说明为什么 DSH、WorkBuddy 的应用里看不到这些会话**：桌面端以命令行方式启动这些客户端，会话写在它们各自的会话目录里。请查清这两个应用是否会实时读取命令行会话，以及会话目录是否一致。如果是目录不一致，就修正启动参数；如果是对方应用的限制，就在界面上说明，并在 Dravion 内提供实时查看。

## 验收

- `python3 Scripts/test.py` 通过，新增逻辑都有单元测试。
- `python3 Scripts/bundle.py` 打包签名通过。
- 截图核对浅色和深色两种外观：群聊页、员工卡片、终端查看器、等待额度时的倒计时。截图存放在 `.build/` 下，不要提交。
- 用 `RelayInbox` 创建一个小任务，实际跑通“规划 → 执行 → 测试 → 复审”，在群聊页能看到全过程。
- 更新 `platforms/desktop/IMPLEMENTATION.md`，以及 `docs/milestones/D-desktop-client.md` 的进度记录。

## 禁止

- 不改 `platforms/desktop/AGENTS.md` 的界面规范；不引入蓝色主题、不换图标库。
- 不放宽 Codex 的沙箱（联网、Docker、共享 `.git` 写权限需要用户另外决定）。
- 不 push；分几次小提交，格式为 `feat(desktop): ...`、`fix(desktop): ...`。
- 不提交 `.build`、`release`、`.sidecars`、个人数据或密钥。
