# 桌面工作空间视觉与过程呈现

日期：2026-11-12
范围：R89；项目标识、员工部门二级导航、知识库工作台与思考过程头像
结论：已完成源码、隔离验收、签名打包和安装

## 1. 一句话结论

员工、项目和知识库现在使用同一套更清楚的导航与阅读层级；思考过程头像已经移到当前轮顶部并保持静态，安装版可以直接使用。

## 2. 做完了什么

项目会话现在用首字母和文件夹角标组成稳定标识，不再用一叠成员头像冒充项目图标。同一个标识也出现在项目列表里，浅色和深色保持一致。实现见 `apps/desktop-client/renderer/ProjectMark.tsx` 与 `third_party/openmausbot-ui/src/components/Sidebar.tsx`。

员工页新增第二层目录：顶部可在“全部员工”和各部门之间切换，每个部门显示人数，下面只列当前部门成员。编辑员工时可以填写或新建部门；没有填写部门的员工统一显示“未分组”。这些信息继续保存在原 `bot:<id>` 展示偏好里，不另建部门数据库，也不改变员工权限、模型、工时或调度。实现见 `apps/desktop-client/renderer/people.tsx` 与 `apps/desktop-client/shared/employee-directory.ts`。

知识库现在先给概览，再进入卡片：顶部显示准确总数，左侧是最近载入的知识索引，右侧显示总数、最近样本构成和最近更新；选中卡片后进入 Markdown 阅读、编辑和删除。搜索和类型筛选仍只作用于宿主载入的最近 60 条，并继续在页面上明确说明，没有把局部结果冒充全库搜索。实现见 `apps/desktop-client/renderer/knowledge.tsx`、`apps/desktop-client/shared/knowledge-presentation.ts` 与 `docs/requirements.md` 的 R87／R89。

思考过程中，员工头像现在位于当前轮最新用户消息之后、真实工具流水之前，使用独立静态锚点和小型状态点。头像不再因为员工忙碌而持续呼吸，也不显示隐藏推理；工具名称、输入、输出和失败仍来自宿主实际上报。聊天与群聊共用同一位置规则。实现见 `third_party/openmausbot-ui/src/components/TurnPresence.tsx`、`ChatView.tsx` 与 `GroupView.tsx`。

## 3. 没做完什么

项目标识目前按项目名称生成稳定首字母，没有增加逐项目的图标选择器。这样做没有新增项目数据字段；如果以后需要让每个项目从多套图标中手选，应另做展示偏好，而不是改项目路径或业务身份。

知识库搜索仍限定在最近载入的 60 条，这是 R87 已确认的边界。全库搜索需要新的按查询读取的 Host 命令，不能在当前页面重新加载全部卡片。

## 4. 证据

桌面客户端 21 个测试文件、312 项测试通过；根仓 `npm run verify` 为 50 个文件、560 项测试通过，边界、许可、架构清单与类型检查同时通过。完整日志见 [root-verify.log](assets/2026-11-12-desktop-workspace-refinement/root-verify.log)。

签名安装包的隔离专项 8 项检查通过，包含项目标识、部门目录、知识概览与阅读器、浅深色、头像在工具流水上方、头像无无限动画、渲染器无异常和退出清理。结果见 [packaged-result.json](assets/2026-11-12-desktop-workspace-refinement/packaged-result.json)与 [ui-refinement-checks.json](assets/2026-11-12-desktop-workspace-refinement/ui-refinement-checks.json)。

![浅色员工部门目录](assets/2026-11-12-desktop-workspace-refinement/employees-departments-light.png)

![深色员工部门目录](assets/2026-11-12-desktop-workspace-refinement/employees-departments-dark.png)

![浅色知识库概览](assets/2026-11-12-desktop-workspace-refinement/knowledge-workspace-light.png)

![浅色知识阅读器](assets/2026-11-12-desktop-workspace-refinement/knowledge-reader-light.png)

![深色知识库概览](assets/2026-11-12-desktop-workspace-refinement/knowledge-overview-dark.png)

![过程头像位于工具流水上方](assets/2026-11-12-desktop-workspace-refinement/turn-presence-top-static.png)

最终安装包构建号为 `20261112141825`，`codesign --verify --deep --strict` 通过。安装版 `app.asar` 的 SHA-256 为 `256fb6829bdef1a30da337f6f5a220c05ec3b5dbfee8b45e90bb3ded23272fcb`，原生宿主 SHA-256 为 `e0902d8e4c47f1386d83d8a766774899b76cea8ac649f08272a40133aec12feb`。安装信息与旧版备份见 [installed-app.json](assets/2026-11-12-desktop-workspace-refinement/installed-app.json)。

截图来自签名安装包启动的隔离 fixture，证明布局、主题和 DOM 位置，不证明用户自己的真实知识内容。真实知识库总数读取仍由 R87 的现有测试覆盖。

## 5. 怎么自己复核

在仓库根目录运行：

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
cd apps/desktop-client
node scripts/smoke-electron.mjs --ui-refinement
```

打开安装版后进入“Dravion 功能”，员工页应能按部门筛选；知识库顶部应显示准确总数，并说明搜索范围；在 Bot 或群聊发送消息时，静态员工头像应出现在工具流水上方。

## 6. 参考

- 需求：R87、R89
- 阶段完成记录：`docs/milestones/U-universal-desktop.md` 第 27 节
- 知识索引视觉参考：[Knowledge Sources](https://21st.dev/@navedux/components/illos-knowledge-sources)、[Knowledge Graph](https://21st.dev/@heygaia/components/knowledge-graph)、[Searchable Question Index](https://21st.dev/@ibrandify/components/searchable-question-index)
- 思考过程视觉参考：[AI Thinking and Tool Calls](https://21st.dev/@jahed/components/ai-thinking-and-tool-calls)、[AI Thought Chain](https://21st.dev/@odysseyui/components/components-ai-thought-chain)
- 本项只参考布局与信息层级，没有复制第三方组件代码或素材，因此没有新增源码来源登记

代码留在当前工作区，未提交、未推送；原有其他未提交改动继续保留。
