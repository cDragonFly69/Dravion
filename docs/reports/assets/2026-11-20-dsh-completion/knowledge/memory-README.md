# 个人 Bot、员工 memory 与员工知识写入交付

知识子任务后的 memory 扩展、原生只读适配及 `captureEmployee` 已完成。恢复后复验为 10 个 TypeScript 测试文件、164 项通过，其中 memory 79 项；桌面类型检查及 9 个 Swift 测试方法（含两组参数化场景）通过。memory 和 Swift 源码与上次交付哈希一致，没有重写；此前模块构建和边界检查通过。主线程已接入 sessionPermission 与 recallRevision，真实 DSH 续聊仍待集成验收。

本报告补充同目录的 [知识交付报告](README.md)。knowledge-final、manifest.json、knowledge.patch 保留原知识阶段结果；memory-manifest.json、memory.patch 保留上轮 141 项验证的交付基线。[memory-completion-manifest.json](memory-completion-manifest.json) 与 [memory-session.patch](memory-session.patch) 记录 163 项验证时的文件和增量。后续 knowledge.recallRevision 由主线程增加，旧 manifest 的 knowledge 哈希不代表当前主线程版本；其余 12 个所列文件复核一致。

## 接线 API

所有业务写入仍由工作区执行。构造函数注入 native 只读口与配置密钥脱敏，模块不创建 Swift Store、不打开旧数据库、不回写原生 Agent 文件。

```ts
const memory = new WorkspaceMemory(data, knowledge, {
  native: { snapshots: request => system.request("system.memory.snapshots", request) },
  redact: fields => system.request("system.redact", { state: systemState(), fields }),
});
```

| 调用 | 作用／返回 |
| --- | --- |
| `context({employeeID, channelID, projectPath, query})` | 同步返回当前范围可用的记忆上下文 |
| `guide(employeeID, channelID)` | 对应员工或私人 Bot 的原协议说明 |
| `revision(employeeID, channelID, projectPath)` | 严格记忆授权指纹，写入冻结 binding.details.memoryRevision；继续用于 grant／队列／写入核验 |
| `sessionRevision(employeeID, channelID, projectPath)` | 仅供 sessionScope；同一会话成功自动写入可保留，不能代替 grant 核验 |
| `beginTurn(databaseWork, messageIDs?)` | 发放本轮 MemoryTurn；默认只取 requestMessageID，派生工作无凭据 |
| `await ingest(turn, result)` | 返回 `{result, receipts}`；结果中剥离协议并追加真实保存／拒绝回执 |
| `await importEmployee(employeeID)` | 返回 `{source?, fileCount, changed}`；并发过期、撤权、扫描失败明确拒绝 |
| `await personalNativeContext(input)` | 返回 `{text, paths, revision}`，需在使用前复核 revision |
| `agentMemorySources()` | 返回用户单独授权给 Bot 的来源，默认空 |
| `await request(method, params)` | 下表中的管理命令 |

已接入的主线程顺序可保持：automation.ingest、learning.finish 普通知识写入、memory.ingest。memory 使用数据库原 work 发放凭据，不能把 learningPrepared 等临时执行字段当作持久授权。只有私人 memory 卡片及其持久修订记录进入个人 memory 的知识指纹；普通学习卡片不撤销本轮记忆授权。

旧端启动时及每个非 Bot 调用构造上下文前都导入员工原生记忆。等价的最小接法是：在最终 admission.freeze 前，检查员工启用、未暂停、policy 非 none，并用导出的 `employeeMemorySource(connection.kind)` 判断受支持来源，再 `await memory.importEmployee(id)`。无变化导入只更新检查回执，不改变 memoryRevision；有变化必须先完成导入，再冻结。队列等待后重新导入若变化，也必须重新走冻结。DSH/API 没有原生来源可跳过扫描，仍使用 Dravion 员工记忆。已支持来源的读取失败不能当空扫描继续。

Bot 原生上下文仅在明确来源授权后异步读取，执行前追加并再次检查 revision 和暂停状态。管理命令后沿主线程既有入口 emit changed、refreshAdmission/revalidate。本代理没有修改 runtime、admission 或 SystemHost。

### SystemHost 原生只读入口

独立实现位于 `platforms/desktop/Sources/RelayCore/Workforce/WorkspaceMemory.swift`，属于 RelayCore，可直接复用 internal 的 RelayEmployeeMemory.snapshots。SystemHost 可按现有编码工具挂接以下 case；home 只能由宿主提供，不能来自 renderer 参数。

```swift
case "system.memory.snapshots":
    let request = try DesktopProtocol.decode(RelayWorkspaceMemoryRequest.self, p)
    let home = fixture ? root.appendingPathComponent("fixture-home")
        : FileManager.default.homeDirectoryForCurrentUser
    return try DesktopProtocol.encode(RelayWorkspaceMemory.snapshots(request, home: home))
```

请求为 `{audience: "employee" | "personal", source: "claudeCode" | "codex" | "openClaw" | "workBuddy", projects: [{id,path}]}`。返回严格为 `{root, files:[{source,path,projectPath?,text,modifiedAt}]}`，modifiedAt 为 ISO-8601 字符串。Swift 输出 POSIX 真实路径，TS 再验证来源、文件、路径和白名单。

员工范围复用旧窄白名单：Claude 已配置项目的 memory/*.md；Codex 仅 MEMORY.md/memory_summary.md；WorkBuddy *_memory.md 和 user-*-personal/MEMORY.md。Bot 复用 RelayAgentMemory 的更宽白名单，OpenClaw 只属于 Bot。没有扫描 credentials、sessions、数据库或日志。

导入最多 400 文件、单个 256 KiB、总 2 MiB，超限、非 UTF-8、读取错误、非普通文件、扫描期间变化均报错。白名单内部的符号链接明确拒绝；不存在来源正常返回空，空白文件不成为笔记。Foundation 与 POSIX 的 /var、/private/var 别名须证明是同一真实目录；旧 Swift native ID 和已停用状态按真实文件保持，不因路径拼写改变复制出启用笔记。

## 命令与隐私边界

原 `role.memory.add`、`role.memory.enabled` 参数及 `{ok:true}` 返回不变。新增命令供现有宿主接线，不在本子任务扩大 React 管理页面。

| 命令 | 参数 |
| --- | --- |
| `role.memory.add` | `{id,text}`，最多 600 字 |
| `role.memory.enabled` | `{id,noteID,enabled}` |
| `role.memory.policy` | `{id,policy:"none"|"employee"|"channel"}` |
| `role.memory.import` | `{id}` |
| `assistant.memory.list` / `assistant.memory.sources` | `{}` |
| `assistant.memory.enabled` | `{id,expectedRevision,enabled}` |
| `assistant.memory.delete` | `{id,expectedRevision}` |
| `assistant.memory.source` | `{source,allowed}` |

员工 profile 的旁路字段、原笔记和手工内容保留，停用笔记不被导入或自动写入恢复。employee 范围只进入该员工拥有的私聊；channel 范围只进入对应会话；项目真实路径必须匹配。员工原生快照不进入群。私人 Bot memory 不经普通知识 search/read/history/sources/merge 泄露。

自动记忆只接受本轮实际持久化用户消息中的连续原话，不接受模型伪造、批次拼接或派生任务证据。最多四条，主题 80 字、正文 600 字；更新要求同主题、范围、项目、ID 和修订一致。失败、停止、问题回合、business failed 和失败尾标不保存。脱敏后在同一工作区事务中再核对调用、原话与权限，存储失败不回报成功。重复处理同一结果幂等。

memory 指纹仅包含角色执行身份／权限、连接与凭据版本、员工记忆／项目，以及会话身份、owner、成员、项目、归档状态。暂停、工作时段、名称、探测结果、会话标题、已读时间不改变指纹。暂停在 I/O 结束和写入前单独检查，实际停止由 work attempt/stop 状态拒绝。私人来源关后再开、记忆 policy 关后再开、个人卡片停用或删除仍撤销旧调用。个人修订复用 knowledgeRevisions，删除最后一条卡片也不会回到曾经的空库授权版本。

### own-memory 写入与 DSH 续聊

根因是自动保存会改变 profile.notes／memoryVersion 或个人卡片 revision，admission 又把完整 permissionRevision 放入 sessionScope；引擎因此在下一轮查询另一个 work:session key。只删掉 memory 校验会允许旧上下文越过停用和删除，不能这样处理。

新增 sessionRevision 仅在当前 turn 的原话、范围、调用状态和严格 revision 均通过后，将写入前的会话指纹与写入后的严格 revision 原子地存入 memory:session-continuation。记录只含哈希与 assignment/attempt 身份，没有正文或 session ID。键是员工、会话和真实项目路径；另一个会话的写入、手工修改、导入变化、来源／policy／权限变化均不会继承旧指纹。失败事务连同续聊记录回滚，重复回执不再次写入。

主线程已只替换 sessionScope 中的权限分量。binding.permissionRevision、binding.details.memoryRevision、authorizeGrant、beginTurn 和 ingest 仍使用原来的严格指纹；已冻结旧上下文不能因为 sessionRevision 相同而通过。没有 memoryScope 的调用继续沿用现有 permissionRevision。下面是接线形态，不是本代理修改的 admission 代码：

```ts
// sharedAuthority 与严格 permissionRevision 共用构造，保留主线程新增的其他撤权字段。
const sharedAuthority = {
  execution: this.executionRevision(role),
  githubRevision, // 同一计算结果：仅配置授权该员工时取连接 revision / needsAuth，其余 null
};
const sessionPermissionRevision = memoryScope && this.memory
  ? fingerprint({
      ...sharedAuthority,
      memoryRevision: this.memory.sessionRevision(role.id, memoryScope.channelID, memoryScope.projectPath),
      knowledgeRevision: role.knowledgeRecall === false ? null : this.knowledge?.recallRevision() ?? null,
    })
  : permissionRevision;
// 原 sessionScope 数组的其他项全部保持，只把其中 permissionRevision 替换为 sessionPermissionRevision。
// 返回 binding 时仍保存原 permissionRevision；严格 memoryRevision 也保持原值。
```

session 分量不能同时保留 notes、memoryVersion、严格 memoryRevision 或完整 knowledge.revision()，否则 own-memory 仍会改变它。主线程提供的 recallRevision 包含非 memory 卡片及其修订，防止最后一张普通知识删除后回到旧指纹；memory 个人指纹仍使用 knowledge.revision("memory") 加个人修订。普通学习的变化继续影响 session，本次没有为 learning 写入加入豁免。GitHub 的授权连接 revision／needsAuth 在严格 grant 和 session 两处都保留；工具授权也继续比较严格 grant。

算法切换不自动把旧 session key 复制到新 key，不猜测哪个旧会话可继续；切换后的首轮可能新建会话。之后同一会话成功 own-memory 写入在模块级测试中保持稳定。真实 DSH marker 的最终验证须由主线程接线后执行，本次没有修改 work:session 或冒充模型验证。

有原生适配器的运行时应注入 system.redact，以遮盖已配置密钥；没有原生口时只复用已有 portable 凭据形状脱敏。已配置 redactor 失败或缺字段时明确拒绝，不回退成成功。上下文预算为员工 1200 token、个人 memory 900 token、外部 Agent 700 token，含标题与引文。

## 员工资料学习写入

新增 `WorkspaceKnowledge.captureEmployee(write, author, origin): KnowledgeCard`。write 为 `{type?,title,tags?,body,url?,project?}`，复用旧 native 类型别名、note 默认值、web/conversation 来源、meta.title/url、来源前缀、0.6 importance、作者与员工修订原因。复用 normalize、来源哈希、去重和墓碑事务；拒绝 memory/个人记忆类型，不显式复活删除内容。

主线程先完成 RelayLearningEvidence.preparing 与配置密钥脱敏，再调用此同步入口。非空无效 URL、非 HTTP(S) 或含 URL 凭据会明确拒绝，不降级丢来源。返回后可 `request("knowledge.receipt", {id})` 验证 cardID、revision、sha256。原 search(query, limit)、request knowledge.read 的契约不变。

用户报告的两条旧 personalMemory JSON key 顺序差异由主线程修旧 render 与 desktop-knowledge 迁移：本子任务没有修改它们，没有放宽通用知识 file/index 校验，也没有读取真实日常个人库。

## 修改文件

本次新增以下模块和测试；与首次知识阶段文件的关系由 memory.patch 记录。没有修改 workspace-core，没有提交、推送或发送外部消息。

- `apps/desktop-client/host/workspace-memory.ts`：员工／Bot 入口、权限、自动保存与导入。
- `apps/desktop-client/host/workspace-memory-protocol.ts`：旧协议、预算、提案与脱敏。
- `apps/desktop-client/host/workspace-memory-native.ts`：只读桥接校验、来源映射与召回。
- `apps/desktop-client/host/workspace-memory-personal.ts`：个人记忆主题与 revision 复用。
- `apps/desktop-client/host/workspace-knowledge.ts`：内部 memory 仓储、可按类型计算 revision、captureEmployee 薄入口。
- `apps/desktop-client/test/workspace-memory-fixture.ts`、`workspace-memory.test.ts`、`workspace-memory-native.test.ts`、`workspace-knowledge-employee.test.ts`。
- `apps/desktop-client/test/workspace-memory-session.test.ts`：22 项续聊／重启／跨会话／撤权／导入／事务回滚回归。
- `apps/desktop-client/test/workspace-conversations.test.ts`：补旧 Note 必需的 source/createdAt；标题迁移 fixture 在首轮就有相同 owner，防止把真正群转私聊伪装成无权限变化。归属变化另有拒绝测试。
- `platforms/desktop/Sources/RelayCore/Workforce/WorkspaceMemory.swift` 与 `platforms/desktop/Tests/RelayCoreTests/WorkspaceMemoryTests.swift`。

## 验证与剩余项

全部测试使用隔离临时目录，每个测试进程以 verify.py 执行 60 秒进程组硬超时。没有真实模型调用或对外 GitHub 动作。

| 验证 | 结果／证据 |
| --- | --- |
| 恢复后知识、memory、conversations、runtime、展示／回执 | 164 项通过，5.974 秒；[输出](memory-resume-regression.txt)、[命令](memory-resume-regression.json) |
| 恢复后全桌面 TypeScript 类型检查 | 通过，2.736 秒；[输出](memory-resume-typecheck.txt)、[命令](memory-resume-typecheck.json) |
| 边界检查 | 通过；[输出](memory-final-boundaries.txt) |
| memory 模块打包 | 通过；[输出](memory-final-bundle.txt)；临时产物交付前删除 |
| Swift 含测试构建 | 通过；[输出](memory-native-build-canonical.txt)、[命令](memory-native-build-canonical.json)；其他既有文件有编译警告 |
| 恢复后 Swift WorkspaceMemoryTests | 9 方法通过，8.781 秒进程总时长；[输出](memory-resume-native.txt)、[命令](memory-resume-native.json)；Swift 源码及测试哈希与已成功构建版相同 |

中间失败日志保留。Swift 首轮发现 Foundation/POSIX 路径差异，已修并补双端测试；整合首轮暴露暂停字段与会话迁移 fixture 范围变化，已修并补授权变化回归。旧 note 的 source/createdAt 是真实 Codable 必需字段，fixture 补齐而不放宽 schema；标题迁移测试仅保留同 owner 的 session，真实 owner/member/project 变化继续撤权。session 首轮测试文件闭括号遗漏、删除末条卡片导致旧指纹重现、以及复用被删除来源的测试提案均有失败日志；修复后最终套件全部通过，未放宽墓碑限制。

主线程正在集成 runtime/admission/SystemHost。本文记录模块接口和已执行验证，不冒充整包安装、真实日常库迁移、全仓 verify 或真实模型验收。复核时 sessionPermission 已接入，SystemHost 的 system.memory.snapshots 分支及员工启动／每轮 freeze 前自动 import 仍未见挂接，交由主线程实现；Bot 外部来源管理 UI 也不在本代理范围。GitHub Connector 由主线程负责，本代理未开始。本次恢复只复验和更新本证据报告，没有修改源码或主线程文件。

复核可在仓库根执行各 JSON 中的 command，统一套 `python3 docs/reports/assets/2026-11-20-dsh-completion/knowledge/verify.py <新标签> ...`。Swift 测试需先按构建 JSON 构建，再执行 skip-build 的定向命令。
