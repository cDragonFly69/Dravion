# 知识页全库查询与分页验收

2026-11-20，本轮知识页源码已冻结。Workspace 使用现有 `knowledge.cards/search` 全库查询接口，标题、正文、标签和项目查询由既有 Workspace 索引执行；legacy/portable 保留快照筛选并明确显示能力范围。

每页显示 60 条，请求最多 61 条，以多取的一条判断下一页。筛选改变回到第一页；接口没有匹配总数，因此只显示页码、本页条数和快照提供的全库数量，不推算总页数。知识类型下拉不受最近 60 条限制，个人记忆遵循既有 host 边界不进入普通知识查询。

阅读器保留独立选中卡片，筛选、翻页、错误和快照更新不会卸载未保存编辑。增删改成功后刷新列表；新增、删除回到第一页，保存更新保留阅读器。加载、无结果、失败和重试分别呈现，旧请求的成功或失败不覆盖新查询。

## 验证结果

最终 UI 测试 20/20 通过，耗时 1.729 秒；本轮四个文件及其依赖的定向类型检查通过，耗时 0.266 秒。每个验证进程均用独立进程组和 60 秒硬超时，未发生超时。

- [最终 UI 日志](ui-v2.log.txt)、[命令与耗时](ui-v2.json)：真实挂载 React 知识页，使用 3011 条合成卡片与实际 `WorkspaceKnowledgeIndex`；API 传输和增删改由测试桩提供。
- [定向类型检查](typecheck-targeted.json)、[日志](typecheck-targeted.log.txt)、[完整配置](targeted-typecheck-config.json)：配置原执行位置为 `/tmp/dravion-knowledge-pagination-tsconfig.json`，已复制到证据目录，可用保存配置复跑。
- [全桌面首轮类型检查](typecheck-v1.json)通过；[第二轮日志](typecheck-v2.log.txt)失败于并行变更 `test/workspace-memory-runtime.test.ts:90` 对 `WorkspaceRuntime.admission` 私有属性的访问，本轮未修改该测试或 runtime。
- [第一次定向检查日志](attempt-1-typecheck-targeted.log.txt)因临时配置位于 `/tmp` 无法定位 node/vite 类型声明失败；调整临时配置为显式绝对类型声明路径后通过，无产品源码改动。
- [首轮 UI 日志](ui-v1.log.txt)为 18/18 通过；最终 20 项覆盖首轮，不相加。新增回归覆盖返回旧筛选仍从第一页开始，以及新增失败保留新笔记和原卡片草稿。

其余用例覆盖：最近 60 条以外四字段检索、分页上限及末页、快照中没有的类型、查询/类型组合、乱序成功与失败、加载和错误重试、无效 API 响应、未保存编辑持续挂载、保存/新增/删除刷新、失败不丢草稿、authority 改变后忽略旧响应，以及 legacy/portable/未声明 authority 不调用新接口。

## 改动与边界

本轮只修改以下四个源码/测试文件，并新增此证据目录。没有运行构建、GUI、Swift、网络或真实模型调用，没有读写用户知识库，也未修改 host、API、runtime、原报告及 GUI smoke 脚本。

- `apps/desktop-client/renderer/knowledge.tsx`
- `apps/desktop-client/renderer/use-knowledge-query.ts`
- `apps/desktop-client/renderer/knowledge.test.tsx`
- `apps/desktop-client/renderer/knowledge.vitest.config.ts`

[源码 SHA-256](source-sha256.json)与[本轮差异](changes.patch)保留冻结时内容身份。GUI 及最终包验收由主线程执行；此处的通过结果仅代表上述组件测试和定向类型检查，未声称最终包或真实用户数据验证通过。
