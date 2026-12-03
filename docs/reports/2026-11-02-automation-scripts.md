# 自动化：放开员工调用，让员工自己沉淀脚本

日期：2026-11-02
范围：R41 自动化脚本的调用链与脚本来源（`docs/milestones/F-flow-and-automation.md`）
结论：员工在聊天里不再被"只能读"挡住，可以触发已有脚本；也能把自己发现的可复用步骤写成脚本，保存后所有人立即能调。两件事都有测试和截图，但没有在真实员工会话里跑过一遍。

## 1. 一句话结论

聊天里的员工以前能看到自动化清单，却被同一段提示里的"这一轮只能读"劝退，所以那些零 token 的脚本一直闲着。现在提示把这件事讲清楚了：脚本由 Dravion 执行，不受只读限制。同时员工多了一条路径——把这次摸索出来的固定步骤写成脚本存下来，存完立刻装在所有人的清单里，下次直接调用，不再花一轮对话的 token。

## 2. 做完了什么

**员工不再被自己的只读约束劝退。** 聊天轮的工具集仍然只有 `Read,Glob,Grep`，权限仍是 plan，员工自己确实不能改文件。但提示词现在明确写了：`<dravion-automation>` 和 `<dravion-script>` 这两种标记不是员工执行的，是 Dravion 跑的，不受"只能读"限制。段落末尾还有一句"不要因为怕改东西而放着现成的脚本不用"。

**员工可以写脚本了，写完立刻可用。** 员工在回复里附一个 `<dravion-script>` 块，Dravion 校验、落到 `<数据目录>/automations/scripts/<id>.json`、自动安装。下一次任何员工的提示里都会出现它，标着"〔员工自己写的〕"。这条链没有中间状态，不需要用户再去点一次安装。

**脚本是文件，不是暗数据。** 一个脚本一个 JSON，权限 0600，用户能直接读、直接改、直接删。删掉之后目录里也就没了，重新加载不会复活。界面上"我的脚本"分组里带删除入口。

**保存之前先过校验。** 四种情况直接拒绝并给出能看懂的原因：id 不是小写字母数字连字符、id 和内置脚本撞名、没有步骤、命令里用了没声明的 `{{占位符}}`。被拒的脚本一个字节都不落盘。

**提示里写了判断标准。** 员工不是见什么存什么：步骤固定、每次都一样、已经完整跑通过一遍的才值得存；需要临场判断的、只做一次的不值得。这条写在 `RelayAutomationScripts.howToWrite` 里，聊天轮和执行轮都能看到。

代码在这几个地方：脚本的校验、读写、加载在 `platforms/desktop/Sources/RelayCore/Automation/RelayAutomationScripts.swift`；目录合并与安装逻辑在 `AutomationModules.swift` 的 `saveScript`／`removeScript`／`reloadScripts`；`<dravion-script>` 的解析在 `TaskDispatch.swift` 的 `RelayAutomationScriptSpec`；聊天轮接住它并回帖在 `WorkforceHost.swift`。

## 3. 没做完什么

**没有在真实员工会话里跑过一遍。** 所有证据都来自单元测试、离屏渲染和命令行。"员工真的会在该写的时候写脚本"这件事只能靠真实模型跑一次才知道，而它依赖真实模型调用，我这一轮没有做。

**提示词是引导，不是保证。** 我把劝阻的措辞改掉了，但没有机制能强制模型在合适的时候调用脚本。如果它还是不用，下一步应该看真实会话的执行记录，而不是继续改措辞。

**真实窗口点击仍然缺权限。** 和知识库那轮一样，`osascript` 申请辅助功能返回 -10004，界面上的一次真实点击（打开自动化页、点删除、确认消失）没有做。截图是离屏渲染，能证明布局和标记正确，不能证明按钮点下去有反应。

**没有版本历史。** 员工改一版脚本就是覆盖原文件，没有旧版本可回滚。要加的话得先定清楚存在哪、留几版。

## 4. 证据

### 测试

全量 176 项、14 个套件、零失败，21.2 秒和 0.005 秒两批。其中 `AutomationTests` 从 7 项加到 15 项，新增的 8 项覆盖：脚本保存后立刻在 catalog 和所有人的清单里、能真的跑出结果、文件落盘且权限 0600、新进程读得回来、删除后彻底消失、四种非法脚本被拒且不留痕迹、声明过的参数和内置占位符放行、`<dravion-script>` 块能解析成模块。

```sh
cd platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer \
  swift test --disable-sandbox --filter Automation
```

### 命令行实测

拿夹具数据目录直接调一条员工写的脚本，它被认出来了，也真的执行了：

```sh
RELAY_DATA_DIR=/tmp/dravion-auto-fixture/data \
  release/Dravion.app/Contents/MacOS/Relay --run-automation check-before-commit
```

第 1 步退出码 129，是因为夹具项目目录不是 git 仓库、`git diff --check` 报 "Not a git repository"——是夹具的问题，不是链路的问题。关键是它找到了这条**自定义**脚本、按顺序执行、把输出贴了出来。

### 界面

自动化页的"我的脚本"分组，卡片上带洋红色"员工写的"标记，右上角有删除入口：

![自动化页，浅色](assets/2026-11-02-automation-scripts/light-automation-page.png)

深色是浅字深底，没有蓝色主题色：

![自动化页，深色](assets/2026-11-02-automation-scripts/dark-automation-page.png)

截图由签名后的 `release/Dravion.app` 用 `--render-fixture` 离屏渲染，夹具里预置了一条员工脚本和四个安装记录。渲染前清掉了夹具自带的"需要你确认"浮层，否则它会挡住页面。

## 5. 需要你决定的问题

**员工写的脚本要不要有确认。** 现在员工写什么就存什么，一条脚本可以把任意 shell 命令装进所有人的清单。校验只管 id 和占位符，不管命令内容。两种口径：保持现状，员工信任度等同于它的职责；或者新脚本先存成"未启用"，你在自动化页看过命令再打开。我倾向后者，代价是员工没法在同一轮里写脚本又立刻调用它——那正是省 token 的关键动作，所以也可以只在脚本里出现 `rm -rf`、`curl | sh` 这类写法时要求确认。

**要不要给脚本加版本。** 见上一节。不加的话，员工改进脚本会把旧版直接冲掉。

## 6. 怎么自己复核

跑自动化测试：

```sh
cd platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer \
  swift test --disable-sandbox --filter Automation
```

看界面，直接打开打包好的应用，进"自动化"页：

```sh
open platforms/desktop/release/Dravion.app
```

想看员工会不会自己写脚本，在员工私聊里让它做一件步骤固定的事，比如"把项目里所有 swift 文件数一遍，以后还要数"，然后看回复末尾有没有 `<dravion-script>` 块，以及自动化页有没有多出一条。

## 7. 参考

- 阶段文档与完整完成记录：`docs/milestones/F-flow-and-automation.md` 第 7 节
- 呈现规范：`docs/reporting.md`
- 需求编号：R41
- 桌面端约定：`platforms/desktop/AGENTS.md` 的"自动化脚本、业务模块"和"自动化模块与工作流画布"两节

---

本轮没有提交代码，改动全在 `desktop/scheduler-visuals` 分支的工作区里。打包产物构建号见 `release/Dravion.app`；签名校验通过。
