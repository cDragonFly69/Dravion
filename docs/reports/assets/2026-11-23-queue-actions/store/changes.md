# 旁聊状态与队列回调验证

本批修改集中在既有 store、队列快照和停止请求入口。旁聊复用主会话 reducer 与副作用，缓存以 threadId 隔离，不复制消息发送执行器。主执行者负责界面、来源登记和最终构建。

## 验证结果

四个测试文件共 297 项通过，桌面工作区 TypeScript 检查通过。原始命令和退出码分别保存在本目录 `tests.log` 与 `typecheck.log`；测试进程设置 60 秒硬超时。

新增覆盖包含单聊与群聊的独立乐观消息、同 sendId 回执去重、消息补丁、历史分页、请求中事件重放、卡片回答失败回滚、关闭与卸载取消请求、重载恢复只读请求、同线程主侧消息一致、主会话切换时补偿并发事件，以及全量队列快照清理和取消/停止请求回调。

交付审查另外确认，宿主的项目群聊默认员工及单聊工作目录属于当前线程。旁聊投影现保留独立 GET 的负责人和工作目录，修改旁聊默认员工不会覆盖主线程；未关联项目的旁聊不继承主会话目录。新增三项回归覆盖不同负责人带来的 Composer 路由、不同及空目录，并验证目标任务模型与共享员工模型的原有回退规则。

## 文件指纹

下面的 before 值为本次子任务开始修改前的 SHA-256，after 为验证完成后的 SHA-256。路径均相对 `third_party/openmausbot-ui/`，新增文件没有 before 值。

| 文件 | before | after |
| --- | --- | --- |
| `src/state/store.tsx` | `8cc156862d150d7f88a84db5e1a49450f9ac065c2f9e2489ebf2cef029c3c04e` | `69b5e8eb6490273263465e5b7df3f5ab3c90172dd1ab19197a1b70a2b9b951d6` |
| `src/state/thread-transcripts.ts` | 新增 | `0b6adc5ca1f7846ac78dbd042844d6a6ac9a564ed26335e13867e2e04171118e` |
| `src/state/queue-receipts.ts` | `7b2fb9bd219e69099bb1675fe0966e6ce1c56288379fefafe19c787aca23d5bf` | `ad8b6b739392ec4c761dcc1b30dbcb6553bf631ee06dcfe6ecd016c5b28ef959` |
| `src/lib/stop-turn.ts` | `b8fe8ef9b62c0113408f49027a17711753d09a996019bd85d1cf9d5f4ca4b139` | `a739ec9fa5f04a66f09d50daa7bd05dcc70fe1666c20d04199ec423e6eb316a0` |
| `shared/wire.ts` | `2efb6e1031ba1ac1d98e10f3b5eda8bc648005b6dd0d199954a43221e4c67864` | `f8afd1d603ca3f0b6f8a8e9e8b42d66dfdb7f09bd122c23af80646859b8ab589` |
| `src/state/store.test.ts` | `ab2263d74188088d3d96a98fbf71db3fbb945c9bad2ce0101c6aa6adeb5a1161` | `fdb4ac3786a08dc0e8be8311383ffbb186fa1b3c90935f5dbadaf794d31a9509` |
| `src/lib/stop-turn.test.ts` | `f3aec0dd4ec653889da8e2c59581e3dffbe840e8d959672be3e3b5b40ac37d4f` | `1361a790f1eee02ff4e69e5bdb09afb25b1862757d1143e0f7e60ed3a9ce2d4f` |
