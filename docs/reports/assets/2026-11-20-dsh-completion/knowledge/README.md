# 新工作区知识库等价迁移验证

新工作区已补齐本次知识库存储子任务，可以继续被插件和自动化调用。现有搜索与读取接口兼容，来源、修订、合并撤销、外部文件处理和删除保护由同一个工作区写入者执行。

本文保留知识宿主子任务的范围和验证记录。后续同轮已完成React全库搜索、类型过滤、60条分页及外部刷新，21项UI测试与最终包GUI通过；日常迁移和安装已完成，最终结论见[本轮报告](../../../2026-11-20-dsh-completion.md)。

## 完成内容与调用核对

子任务开始时核对了React知识页、原生宿主Commands和旧Swift KnowledgeStore。当时页面按R87展示最近60条，并只在这些条目中搜索和筛选；存储子任务未改页面，后续UI接入已消除这一显示范围限制。

| 实际入口／旧端能力 | 本次处理 |
| --- | --- |
| React remember、update、delete；聊天 read、receipt | 保持原参数及返回结构；核对卡片文件、索引、身份、修订、来源 SHA-256，失败明确报错 |
| `WorkspaceKnowledge.search(query, limit)` | 保持调用与 `{card, snippet}[]` 返回结构；全词匹配、短中文词与标点字面匹配；另支持可选筛选对象 |
| Swift cards/search 的 type、types、tag、project | 共用谓词，在 limit/offset 前过滤；空 types 返回空；按实际时间和 ID 稳定分页 |
| Swift trigram、KnowledgeQuery | 复用同样的 trigram 候选与短词包含规则，采用可重建内存倒排索引；自然语言召回复用停用词和 12 词上限，使用平台 ICU 分词，项目限制在截断前应用 |
| Swift merge/undo/history/entries | 同事务合并与整批撤销，保护较新的修改，恢复时修订递增；直接读取迁入的 Swift 修订表，也支持早期 TS 无 batch 的修订格式 |
| Swift reconcile | 识别编辑、移动、删除、普通 Markdown 接纳；历史不可变文件不作为新卡片；损坏文件、冲突和墓碑阻止均返回 skipped 原因 |
| source/tombstone | 保留来源原文与元数据、校验哈希；按删除批次保留共享来源墓碑，撤销不会清除其他批次的保护；个人 memory 不通过普通知识接口泄漏 |

索引只是 `knowledge:card` 的派生视图，事务回滚或重新打开工作区后可一致重建，不增加数据库、框架或第二个写入者。此实现不是 SQLite FTS5/bm25，排序为确定性的标题、标签、正文加权；支持已核对的筛选和搜索语义，不声称排序数值与 SQLite 完全相同。

新增宿主命令均由原来的 knowledge 分派入口处理。它们是 `knowledge.cards`、`knowledge.sources`、`knowledge.history`、`knowledge.entries`、`knowledge.merge`、`knowledge.undo`、`knowledge.reconcile`。merge 使用 `{id, targetID, expectedRevision?, targetRevision?}`，undo 使用 `{batch}`；原有 search、read、receipt、remember、update、delete 参数保持。

## 修改文件

本节只记录知识库存储子任务的宿主及测试改动；后续renderer、记忆适配及整体验收另见主报告，不用下列清单代表本次交付的全部改动。

- `apps/desktop-client/host/workspace-knowledge.ts`：扩展现有唯一写入者。
- `apps/desktop-client/host/workspace-knowledge-query.ts`：筛选、分页、索引、召回分词与摘要。
- `apps/desktop-client/host/workspace-knowledge-history.ts`：新旧修订读取及批次状态。
- `apps/desktop-client/host/workspace-knowledge-reconcile.ts`：受路径边界保护的文件核对。
- `apps/desktop-client/test/workspace-knowledge-equivalence.test.ts`：24 项新增等价和失败路径测试。

原 `workspace-knowledge.test.ts` 的 4 项测试保持原样。既有未提交工作保留；本轮没有创建分支、提交、推送或向外发送消息。

## 验证证据

全部测试使用临时工作区，不读取真实个人知识库、不调用模型。每个验证进程均由本目录的 verify.py 施加 60 秒进程组硬超时，结果为独立文本和 JSON；这些证据不依赖构建目录。

| 验证 | 结果 | 证据 |
| --- | --- | --- |
| 知识库、运行时及既有展示／回执回归 | 5 文件、61 项测试通过；其中知识库 28 项；3.624 秒 | [完整测试输出](knowledge-final.txt)、[命令与退出码](knowledge-final.json) |
| 桌面 TypeScript 类型检查 | 通过，1.872 秒 | [输出](typecheck-final.txt)、[命令](typecheck-final.json) |
| 仓库边界检查 | 通过 | [输出](boundaries.txt)、[命令](boundaries.json) |
| 知识库宿主模块独立打包 | 通过，产物仅在临时目录 | [输出](knowledge-build.txt)、[命令](knowledge-build.json) |
| 差异和文件范围复核 | 源码及测试清单、SHA-256、相对初始文件的补丁留档 | [清单](manifest.json)、[差异](knowledge.patch) |

首次测试的 3 个失败及类型检查失败保存在 knowledge-first 和 typecheck-first/second 文件中。前者暴露外部文件重复编辑、删除文件重新出现的报告边界和测试夹具断言问题；最终测试覆盖这些场景。中间类型检查出现并行 automation 改动的错误，最终整个桌面项目检查已通过。

## 剩余边界

React全库搜索和分页已由后续接入完成，见[21项UI测试](knowledge-external-refresh-final.txt)和[最终包GUI](../gui-packaged-v2/knowledge/result.json)。来源历史、合并撤销等全部维护按钮仍未交付，相关宿主命令已经可调用。

reconcile 提供显式宿主命令；没有新增启动扫描、文件监听或后台扫描调度。接纳或规范化外部文件后保留原文件，记录其哈希并防止重复导入；若原文件与应用内后续修订冲突，返回 skipped 原因，需要先处理冲突。

整包构建、四入口真实模型、安装和实际迁移的最终证据已汇入主报告。本存储子任务只证明知识库模块构建、定向回归与当轮类型检查；个人及员工记忆的后续改动也在主报告单独记录，不把这些局部测试写成完整DSH发布验收。K2–K5的完整采集、向量检索、复习或同步能力未在本轮交付。

## 复核方法

前置条件是仓库已有的 Node 和 node_modules 可用，在仓库根执行以下命令。verify.py 会重写同名验证结果，任何超时以退出码 124 失败，不延长测试时限。

```sh
python3 docs/reports/assets/2026-11-20-dsh-completion/knowledge/verify.py knowledge-final node node_modules/vitest/vitest.mjs run apps/desktop-client/test/workspace-knowledge.test.ts apps/desktop-client/test/workspace-knowledge-equivalence.test.ts apps/desktop-client/test/workspace-runtime.test.ts apps/desktop-client/test/knowledge-receipts.test.ts apps/desktop-client/test/knowledge-presentation.test.ts --reporter=verbose
python3 docs/reports/assets/2026-11-20-dsh-completion/knowledge/verify.py typecheck-final npm run typecheck -w @dravion/desktop-client
```

复用依据是 `platforms/desktop/Sources/RelayCore/Knowledge/KnowledgeStore.swift`、`KnowledgeQuery.swift`、现有 TS WorkspaceKnowledge 和 workspace-core 文件／事务接口。需求依据为 K 的 K0/K1、已落地自动召回以及 R87 的统一桌面显示边界；没有导入第三方代码或改写来源登记。
