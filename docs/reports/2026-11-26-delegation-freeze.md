# 员工协作时的窗口卡顿、派工确认与文件定位

macOS 构建 `20261126215039` 已安装并重开。安装前后 425 条消息、192 项分工以及配置、知识与附件摘要一致。[安装回执](assets/2026-11-26-delegation-freeze/installation.json)

安装版隔离窗口实测：确认前没有创建协作者调用；换人后只有选中的员工运行。运行中可以输入草稿、切换侧栏、展开控制并停止，停止后草稿仍在。另两组窗口复测验证了 Go 文件定位和普通群聊删除。测试使用本地合成执行器。首次文件测试把项目放在隔离数据目录之外而被拒，调整测试目录后在同一候选包及安装版均通过。整仓验证 2,123 项通过，10 项跳过。[协作实测](assets/2026-11-26-delegation-freeze/installed-team/result.json) · [派工确认截图](assets/2026-11-26-delegation-freeze/installed-team/project-team-confirmation.png) · [文件与群聊实测](assets/2026-11-26-group-chat-deletion/installed/verified.json) · [整仓回归](assets/2026-11-26-delegation-freeze/repository.json)

两个员工争用同一目录时，排队会触发历史进度重读。用 384 条历史进度重放 8 次更新，修复前读取了 3,108 条进度，修复后只读取 8 条新增进度，历史步骤仍完整。记录查询使用索引后，同一查询的 SQLite 临时磁盘写入从 12,589,913 字节降至 0。这组实验复现了额外负载，无法据此确定用户当次窗口无响应的全部原因。[修复前](assets/2026-11-26-delegation-freeze/contention-before/output.log) · [修复后](assets/2026-11-26-delegation-freeze/contention-after/output.log)

项目协作默认在原会话等待确认。可以换人，也可以让原员工单独继续。需要自动派工时，在调度设置中把“如何安排协作”改为完全托管。旧设置没有保存此选项时也会等待确认。[派工与持久化验证](assets/2026-11-26-delegation-freeze/delegation/verification.json)

截图中的 Go 文件仍在本次执行目录里。旧版把文件名末尾的 `:22` 当成了路径的一部分，因而提示文件已移动或删除。现在打开引用时会区分文件路径和行号，外部文件仍需确认。[文件元数据核对](assets/2026-11-26-delegation-freeze/files/link-observation.json) · [解析测试](assets/2026-11-26-delegation-freeze/files/resolver-tests.log)
