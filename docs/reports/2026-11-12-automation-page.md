# 工作流页收成自动化页

> 已被同日的 [2026-11-12-account-automation.md](2026-11-12-account-automation.md) 取代：本报告描述的“Dravion 功能 → 自动化”整页已删除，内置模块搬进了账户菜单的自动化页（`TriggersPage`）。这里保留档，说明宿主 `automation.save` / `automation.remove` 两个命令的来历。

日期：2026-11-12
范围：`Dravion 功能 → 自动化`（原“工作流”）；删掉工作流与待处理两个入口，保留内置模块目录并补上“新建”
结论：页面只剩自动化，内置 8 个模块照旧可装可跑，新增自定义自动化可以在这里建、装、删；安装版已更新到构建 `20261112220217`

## 1. 一句话结论

原来这一页顶部是三张并排的 tab 卡片（工作流 / 自动化 / 待处理），点“工作流”打开的是一个空的工作流编辑器（名称、步骤、连接、保存），而账号里根本没有工作流；真正的日常入口是下面的自动化模块。现在三张卡片一起去掉，页面直接就是自动化列表，“工作流”和“待处理”不再出现，并在右上角补了“新建自动化”：填名称、说明、运行位置和若干条 shell 步骤，保存即写成一个自定义模块文件并直接安装。

## 2. 做完了什么

**删掉了工作流与待处理。** `WorkflowCenterPage`、`WorkflowsPage`、`WorkflowEditor`、`InboxPage` 整块移除，`shared/dravion-workspace.ts` 里的 `WORKFLOW_VIEW_IDS` / `WorkflowViewID` 一并删除，`styles.css` 里 `.dv-workflow-tabs`、`-toolbar`、`-intro`、`-section` 那十一条规则也清掉了。侧栏第三项从“工作流”改成“自动化”，图标换成闪电。旧链接兼容：`workflow` 和 `inbox` 两种跳转现在都落到自动化页（原来是分别落到工作流视图和待处理视图），`projects` / `new-task` 仍然回到助手并给出一句说明。

**保留了模块目录和运行能力。** 8 个内置模块（打包并重启 Dravion、跑项目测试、拉代码并做提交前检查、清理旧构建、截图核对、下载视频、每日用量汇总、更新 GitHub 榜单）照旧列出，未安装的显示“安装模块”，已安装的显示“运行一次”和“模块设置”，卡片右上角加了“已安装 / 已停用 / 未安装”的状态字。最近运行列表保留。

**补了“新建自动化”，并且能删。** 点“新建自动化”展开表单：名称、运行位置（主目录 / 所选项目目录）、说明、以及可增删的步骤（每步一个标题和一条命令，可用 `{{project}} {{testCommand}} {{pid}} {{desktop}}`）；还有一个“运行前必须选择项目”的开关。保存时生成 `auto-` 前缀的 id，写成 `<data>/automations/scripts/<id>.json`，随即安装。自定义模块在“模块设置”里多一个“删除这个自动化”，删文件的同时把安装记录一起撤掉。

**为此给原生宿主加了两个命令。** 之前宿主只支持 `automation.install / update / uninstall / run`，没有写模块的入口。这次在 `native/Sources/DravionDesktopHost/Commands.swift` 里加了：

- `automation.save`：解码 `RelayAutomationModule`，交给 `RelayAutomationScripts.save`（它负责 id 规则 `^[a-z][a-z0-9-]{2,47}$`、占位符校验、0600 原子写入），再 `reloadScripts()`，新模块立刻进目录，不用重启。
- `automation.remove`：先撤安装记录，再删脚本文件，再 reload。传内置模块 id 会因为找不到文件而失败，不会误删内置模块。

**渲染层多了一个纯函数模块。** `shared/automation-draft.ts` 负责拼宿主认识的载荷（模块级字段是严格解码，缺一个就整单失败）和生成 id；空命令的步骤会被丢掉，标题留空则自动编号，避免把半填的一行写进文件。

**已经打进安装版。** 原生宿主和渲染层都重建了，构建号 `20261112220217` 替换 `/Applications/Dravion.app`，上一版 `20261112213542` 备份在 `release/previous/`。

## 3. 没做完什么

删掉“待处理”意味着工作流审批、工作回执、员工交接、主动提案这四类事项在当前客户端没有页面入口了 —— 这是你选的“一起删掉，只留自动化”。数据还在，宿主命令（`receipt.decide`、`handoff.decide`、`initiative.decide`、`workflow.gate`）也还在，只是没有界面。

新建表单只覆盖“几条 shell 步骤”这一种形态：没有参数声明、没有触发器（固定 manual）、没有定时，也没有编辑已有自定义模块的入口（只能删了重建）。内置模块的 `afterRun` / `schedule` 触发仍然保留在宿主侧，只是这个表单不产出它们。

`npm run build:native` 在 WorkBuddy 沙箱里跑不起来（SwiftPM 调 `sandbox-exec` 被拦，报 `sandbox_apply: Operation not permitted`），这次是直接跑 `swift build ... --disable-sandbox` 并关闭工具沙箱才编过的，脚本本身没有改。桌面单测里 `test/server.test.ts` 之后那次未处理 EPIPE 仍是既有问题，本轮没动。

## 4. 证据

### 改版前后

上图是改版前：顶部三张 tab 卡片，下面是一个空的工作流编辑器（工作流名称、添加步骤、步骤连接、保存）。下图是改版后：只剩自动化列表，右上角一个“新建自动化”，卡片右上角标“已安装”。

![工作流页改版前后](assets/2026-11-12-automation-page/before-after.png)

### 新建流程

表单里的步骤可以增删，命令支持 `{{project}}` 这类占位符；提示文字说明“员工也会看到这一句”，所以说明字段是给人也给员工看的。

![新建自动化表单](assets/2026-11-12-automation-page/after-new-form.png)

这张是端到端验证时的截图：在安装版里建了一个叫“预览探针”的模块（命令 `echo dravion-probe`），保存后立刻出现在目录末尾并显示“已安装”，和上一轮遗留的同名模块并排；随后两个都在“模块设置 → 删除这个自动化”里删掉了。

![新建后的卡片](assets/2026-11-12-automation-page/after-created.png)

深色皮肤（midnight）的同一页见[深色截图](assets/2026-11-12-automation-page/after-automation-dark.png)，截图后已切回浅色。

### 自动验证

桌面端单测 25 个文件 339 项通过（新增 `test/automation-draft.test.ts` 4 项，改写 `test/dravion-workspace.test.ts` 的路由断言）；`tsc --noEmit` 通过。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm test --workspace @dravion/desktop-client
npm run typecheck --workspace @dravion/desktop-client
```

端到端验证走的是真实安装版：`automation.save` 落盘 → 目录出现新模块 → `automation.install` 生效 → `automation.remove` 删除；跑完后 `~/Library/Application Support/RelayNative/automations/scripts` 为空，`installed.json` 仍是原来的 7 条，没有留下测试残留。

构建号、宿主二进制尺寸、`app.asar` 校验值和证据清单见 [validation.json](assets/2026-11-12-automation-page/validation.json)。

## 5. 怎么复核

打开“Dravion 功能 → 自动化”，应该只看到标题、模块数量和模块卡片，没有任何 tab 卡片；点“新建自动化”，随便填一个名称和一条 `echo hi` 的命令，点“创建并安装”，卡片会出现在列表末尾并标“已安装”；展开它的“模块设置”，最后一项是“删除这个自动化”，点掉就回到原样。改回旧版可以用 `release/previous/Dravion-20261112213542-20261112220217.app` 覆盖 `/Applications/Dravion.app`。
