# 修复“该会话的项目、模型或用途与本次派活不同，不能混用”

## 一句话结论

总调度把活派给自己时，任务会在他执行的第一步就失败，现在已经修好；被卡住的“借鉴 EvoFlow：自主员工里程碑 H”已从失败处继续，正在执行。

## 做完了什么

从私聊派发的任务里，总调度可以同时担任规划和执行，这是允许的用法。出错的原因是调度器“按员工”记住上一次的客户端会话，下次接着用，却不区分用途。总调度规划时用的是“文档与审查”席位的会话，轮到他执行时，调度器把这个会话塞给“执行”席位，会话池发现用途不符，就拒绝了整次调用。

修复后，自动续接只在记下的会话与这次调用的项目、模型、用途都一致时才发生，否则这次在对应席位开新会话。你手动为员工指定的会话仍按原来的严格规则检查，不受影响。改动在 `platforms/desktop/Sources/RelayCore/Scheduler.swift` 的 `acquireSession`。

## 没做完什么

另一个同样失败的任务“个人知识库 K0＋K1（桌面端）”没有重跑，因为知识库 K0、K1 已经由后来的任务完成，重跑会重复改同样的文件。需要的话可以在工作台点“从失败处继续”。

## 证据

修复有一个专门的回归测试，并在真实任务上验证过。

- 新增测试 `aLeadWhoAlsoExecutesGetsAnExecutionSession`（`platforms/desktop/Tests/RelayCoreTests/RelayCoreTests.swift`）：同一员工先规划、再执行自己分到的子任务。临时撤掉修复时，该测试以同样的方式失败（任务没有跑完）；恢复修复后通过。RelayCore 全部 165 项测试通过。
- 真实任务 `FB302976` 从失败处继续后，总调度的子任务进入“执行中”，任务的席位记录同时出现 `architect::document` 和 `architect::execution` 两个会话，说明规划和执行各用各的。

## 用户怎么自己复核

在员工私聊里打开“作为任务”，让总调度和另一位员工一起做一件小事，并要求他自己也负责一部分；任务应该能走完规划和执行两步，不再出现“不能混用”。

```sh
cd platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer python3 Scripts/test.py
```

## 参考

指向性任务的派发逻辑在 `platforms/desktop/Sources/RelayCore/Workforce/TaskDispatch.swift`，会话池在 `platforms/desktop/Sources/RelayCore/SessionPool.swift`。
