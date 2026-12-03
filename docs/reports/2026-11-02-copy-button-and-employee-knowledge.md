# 消息一键复制，以及员工入库

## 一句话结论

会话记录、私聊、群聊和会话详情里的每条消息下面都有了复制按钮；员工现在可以通过 `<dravion-knowledge>` 标记让 Dravion 代为入库，之前没入库的 21st.dev 图标库已补成技能卡。

## 做完了什么

这次做了两件事。

第一件是复制按钮。按钮平时淡淡显示在消息下方，鼠标移上去变清楚，点一下复制这条消息的原文（不是渲染后的样子），图标变成绿色对勾一会儿。用在项目会话里你的消息和员工回复、私聊和群聊的气泡、会话详情的对话记录。组件在 `platforms/desktop/Sources/Relay/RelayCopyButton.swift`。

第二件是员工入库。21st.dev 那次任务没入库，原因有三层：

- 员工跑在只能写项目目录的沙箱里，知识库在 `~/Library/Application Support/RelayNative/knowledge`，往收件箱写文件被系统拒绝（`Operation not permitted`）。
- 员工的提示词里没有任何入库办法，DeepSeek 找不到路，第二步偏到了文档里看到的“K0 测试缺口”上。
- 任务没安排质量检查，执行一结束就判成完成，没人对照“卡片入库并能搜到”这个要求。

修复的方法和自动化脚本一样：员工在回复里写 `<dravion-knowledge>{type, title, tags, url, project, body}</dravion-knowledge>`，由 Dravion 这个唯一写入者入库，并把“已入知识库：《标题》”写回回复和任务记录。没看到这行就是没入库，提示词也要求员工不能报告成已完成。私聊、群聊和任务执行三处都接上了。员工写的卡片如果是你删过的，不会被写回来。收件箱也加了同样字段的 `knowledge` 动作，给 Dravion 之外的 Agent 用。核心改动在 `platforms/desktop/Sources/RelayCore/Knowledge/KnowledgeEmployee.swift`，接入点在 `Scheduler.swift` 的执行步骤和 `WorkforceHost.swift` 的聊天回复。

修复后，用 DeepSeek 已核实的内容补了卡片 `kc_01M6DNB76KWZCMY5XA6PME6Z8D`，类型技能／工具，标签“前端、UI、图标、UI参考库”，详情见 `docs/reports/2026-11-02-21st-dev-icons-knowledge.md`。

## 没做完什么

“任务没达到要求也被判完成”只修了入库这一种情况。更一般的办法是给这类任务安排质量检查，或在派活时写清验收条件，这次没有改调度的完成判定。15:48 那张整页抓取的英文网页笔记还留着，和新卡片内容重复，需要的话可以在知识库里删掉。

## 证据

两项改动都有截图或测试。

- 截图 `docs/reports/assets/2026-11-02-copy-button-and-employee-knowledge/copy-button.png`：员工回复下方的复制图标。`copy-button-copied.png`：点击后变成对勾，当时剪贴板里是这条回复的完整原文。
- 新增测试 `anExecutorFilesKnowledgeThroughTheScheduler`：执行者回复带入库块，任务结束后知识库里有这张技能卡，任务输出里有回执、没有原始标记。`employeeBlocksAreParsedFiledAndReported`：多个块、带代码围栏的块、正文里有原始换行的块都能解析，格式错的块会报出来，重复不入库，删过的不复活。桌面端全部 209 项测试通过。
- 真实入库：收件箱回执 `ok: true`，卡片 ID 如上；知识库索引搜索“21st”能搜到这张卡。

## 用户怎么自己复核

在知识库搜“21st”，应能看到“21st.dev 社区图标库（前端 UI 参考库）”。再私聊任一员工“把这段话作为一张概念卡入库：……”，回复末尾应出现“已入知识库”。

```sh
cd platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer python3 Scripts/test.py
```

## 参考

入库标记的写法与自动化脚本的 `<dravion-automation>` 同一套路，见 `platforms/desktop/Sources/RelayCore/Workforce/TaskDispatch.swift`。知识库的设计在 `docs/milestones/K-knowledge-base.md`。
