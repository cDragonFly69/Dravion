# 会话输入、切换与右栏布局

日期：2026-11-07。范围：R63，D、FE1。

## 1. 一句话结论

新版已安装，可以直接使用回车发送和右栏标签切换。会话历史读取已移到后台，员工启用与停用有明确的颜色、文字和开关位置区别。

## 2. 做完了什么

**回车发送。** 私聊、常驻群、任务群与过程输入支持 Enter；Shift+Enter 插入换行，@ 候选打开时回车先选人。修复了连续回车可能重复提交旧文本的问题，发送失败仍保留草稿。按键规则集中在 `RelayMentionModifier`，保留原有输入历史和附件功能。

**切换更及时。** 完整历史改为共享后台读取，读取期间收到的新事件完整合并；日期解析器按批次复用。默认成员页不构建轨迹，过程视图不再重复构图。连续切换不同会话时，各自草稿保持隔离。

**右栏完整显示。** 顶部固定“成员／轨迹／事件”三个标签，当前内容使用整个剩余高度。事件搜索、轨迹节点定位仍可用；私聊与常驻群没有任务执行记录时给出明确提示。

**启停状态更清楚。** 启用为绿色“已启用”配右侧勾选圆点，停用为中性灰“已停用”配左侧短线圆点。成员卡和员工页共用同一开关。参考 21st.dev 的标签与开关表现，沿用原生组件和既有动效规则。

## 3. 验证边界

本轮发送均在隔离夹具中验证，没有调用真实模型。中文组合态由原生文本编辑器测试覆盖；自动化按键未可靠驱动系统拼音候选窗，因此不把它当作所有中文输入法的人工验收。没有需要用户审批的遗留项。

## 4. 证据

原生全量测试与仓库验证通过，仓库测试共 231 项。实机确认了回车发送、两行输入、连续回车不重复、@ 选人、连续切换、事件搜索与跨页面启停同步。[测试摘要](assets/2026-11-07-session-interactions/test-summary.txt) 和 [完整验证记录](assets/2026-11-07-session-interactions/validation.md) 保留具体用例、失败复核及限制。

1 万条合成历史的单次实验中，旧逐条解码耗时约 3.52 秒，当前后台读取约 1.00 秒；读取等待期间主线程检查点约 0.8 毫秒即可继续执行。此结果衡量历史读取，不代表整页点击时延。[原始结果](assets/2026-11-07-session-interactions/history-performance.json) 附有可复现探针。

本机安装版为 1.1.0（20261107222725），签名校验通过，主程序哈希与发布包一致。[构建清单](assets/2026-11-07-session-interactions/build-manifest.json) 和 [数据核对](assets/2026-11-07-session-interactions/installed-data-verification.json) 记录版本及检查结果。任务状态、事件内容、消息数量与员工配置一致；输入历史发生正常写盘，不声称其原始文件字节完全不变。

以下图片来自最终发布包的真实 SwiftUI 视图与隔离数据，用于检查布局。鼠标、键盘结论由验证记录中的原生窗口操作支持。

| 右栏 | 浅色 | 深色 |
| --- | --- | --- |
| 成员 | ![](assets/2026-11-07-session-interactions/light-session-task-chat.png) | ![](assets/2026-11-07-session-interactions/dark-session-task-chat.png) |
| 轨迹 | ![](assets/2026-11-07-session-interactions/light-session-trajectory.png) | ![](assets/2026-11-07-session-interactions/dark-session-trajectory.png) |
| 事件 | ![](assets/2026-11-07-session-interactions/light-session-events.png) | ![](assets/2026-11-07-session-interactions/dark-session-events.png) |

实机启停对比和发布版两行草稿另见 [成员双态](assets/2026-11-07-session-interactions/live-member-states.png)、[两行输入](assets/2026-11-07-session-interactions/release-multiline.png)。较矮窗口也已核对：[浅色](assets/2026-11-07-session-interactions/light-compact.png)、[深色](assets/2026-11-07-session-interactions/dark-compact.png)。

## 5. 怎么自己复核

打开会话，输入两行文字时用 Shift+Enter，发送时按 Enter；输入 @ 后回车应先选中员工。切换私聊、常驻群和项目任务，再返回原会话，未发送内容应保留。右栏三个标签独立滚动，点击轨迹节点会定位到过程。

自动验证需要本机完整 Xcode 与已有仓库依赖；在仓库根运行 `npm run verify`，在 `platforms/desktop` 运行 `python3 Scripts/test.py`。性能与渲染的完整命令见验证记录。

## 6. 参考

本项对应 [需求 R63](../requirements.md)、[FE 完成记录](../milestones/E-frontend-integration.md)、[D 完成记录](../milestones/D-desktop-client.md) 与 [源码来源登记](../source-provenance.md)。[组件参考记录](assets/2026-11-07-session-interactions/component-references.json) 区分页面约数、既有精确收藏数和视觉参考，没有新增第三方依赖。

改动保留在 `desktop/scheduler-visuals` 当前工作区，原有未提交工作保留；本轮未提交、未推送。[文件校验清单](assets/2026-11-07-session-interactions/source-manifest.json) 记录相关源码、测试、文档与证据文件的完整 SHA-256；因工作区原有改动，这些哈希不代表本轮独占的差异。
