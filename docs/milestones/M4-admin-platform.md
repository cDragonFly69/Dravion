# M4 统一管理平台改造（scaffold-master）

- 状态：**验收通过**（2026-10-28；`npm run e2e:m4`）。后续收尾见 §9 末尾的遗留项
- 平台：① 统一管理平台、⑤ 开发者平台（开放 API）
- 覆盖需求：R01、R03（API）、R08、R09；约束 C2

## 1. 目标

把 `platforms/admin`（scaffold-master）改造成基座的**账号中心和管理后台**：

1. **多租户**（R01）：组织（租户）→ 工作区 → 成员；平台运营角色与租户管理员角色分开。
2. **统一身份**（R09）：管理平台签发 RS256 JWT 并公开 JWKS；Dravion API 只用公钥验签，不共享密钥。
3. **Dravion API**（R03）：面向控制台和开发者的任务 REST API，带 OpenAPI 文档。
4. **Agent 平台菜单骨架**：Agent 配置、Pack 安装、Connection、任务列表（完整的用户工作台在 M6）。
5. 产物存储从本地目录迁移到 SeaweedFS（S3）。

## 2. 范围

| 做 | 不做 |
| --- | --- |
| 改造 A（多租户）、B（RS256 + JWKS + 短 TTL + 刷新）、C（菜单与页面骨架）；`apps/api`；SeaweedFS；compose `platform` profile | 企业 SSO / SCIM（MVP 后）；对话界面（M6） |

## 3. 复用

| 组件 | 来源 | 许可 |
| --- | --- | --- |
| 管理平台 | `platforms/admin`（scaffold-master） | MIT |
| JWT / JWKS | scaffold 已在使用的 jjwt（RS256 支持）；Dravion 侧用 `jose`（npm） | Apache-2.0 / MIT |
| HTTP 框架 | Fastify + `@fastify/swagger`（npm） | MIT |
| 对象存储 | SeaweedFS 官方镜像 | Apache-2.0（M4 时核对） |

## 4. 设计

### 4.1 改造 A：多租户（Java + MySQL）

| 变更 | 内容 |
| --- | --- |
| 新表 | `sys_tenant`（租户 / 组织）、`sys_workspace`、`sys_workspace_member`（user × workspace × role） |
| 现有表 | `sys_user` 加 `tenant_id`；`sys_dept`、`sys_role` 加 `tenant_id`（平台级的内置角色 `tenant_id = 0`） |
| 数据权限 | 现有 `data_scope` 机制外层再加一道租户隔离：所有管理查询自动附加 `tenant_id` 条件（MyBatis 拦截器，统一实现，不在每个 Mapper 里手写） |
| 角色 | `platform_admin`（运营）、`tenant_admin`、`workspace_member`；权限码新增 `dravion:*` 一组 |
| 迁移脚本 | `V3__tenancy.sql`（遵守它现有的 SQL 版本规则） |

### 4.2 改造 B：身份

- `JwtService` 增加 RS256：私钥来自环境变量 / 文件（不入库），`kid` 支持轮换；新增 `/.well-known/jwks.json`。
- 令牌声明：`sub`、`tenant_id`、`workspace_ids`、`perms`、`exp`（15 分钟），另有刷新令牌。
- 过渡期：HMAC 令牌仍然可以通过验签，但只到**切换截止日期**为止，由配置项显式指定，到期后删除这段代码。
- 吊销：退出登录或停用用户时，在 Redis 中写入吊销记录；Dravion API 在执行敏感操作前查询 `/auth/introspect`。

### 4.3 改造 C：前端菜单骨架

在 `scaffold-vue` 中新增“Agent 平台”菜单组：任务列表、Agent 配置、Pack 安装、Connection（M4 只做列表和表单骨架，调用 Dravion API）。遵守该项目的 `DESIGN.md`（珍珠玻璃主题、组件复用规范）。

### 4.4 Dravion API（`apps/api`）

| 接口 | 说明 |
| --- | --- |
| `POST /v1/workspaces/{ws}/tasks` | 校验 TaskSpec → 写 `tasks`（created）→ 启动 Workflow |
| `GET /v1/workspaces/{ws}/tasks/{id}` | 投影 + Workflow 快照 |
| `GET /v1/workspaces/{ws}/tasks/{id}/events` | Run 事件（SSE 流式） |
| `POST /v1/workspaces/{ws}/tasks/{id}/cancel` | 发送取消 Signal |
| `GET /v1/workspaces/{ws}/tasks/{id}/artifacts/{key}` | 产物下载（预签名 URL） |
| `GET /openapi.json` | 开发者文档（R03 开发平台的起点） |

鉴权：JWKS 验签 → 检查令牌中的 `workspace_ids` 包含路径中的 `ws` → 检查权限码 → 数据库访问统一通过 `withWorkspace`。

## 5. 任务清单

| # | 任务 | 位置 | 验收 |
| --- | --- | --- | --- |
| 4.1 | 改造 A：表、迁移、租户拦截器 | `platforms/admin/scaffold-system` | 现有测试通过；新增测试：A 租户管理员看不到 B 租户的数据 |
| 4.2 | 改造 B：RS256 + JWKS + 刷新 + 吊销 | 同上 | 单测：签名、轮换、过期、吊销；HMAC 过渡期按开关生效 |
| 4.3 | compose `platform` profile（MySQL、Redis、admin 后端与前端） | `infra/` | 健康检查；初始化 SQL 可以重复执行 |
| 4.4 | Dravion API | `apps/api` | 契约测试；越权测试（错误的工作区、缺少权限码、伪造令牌） |
| 4.5 | SeaweedFS 与产物迁移 | `infra/`、`packages/artifacts` | 产物通过预签名 URL 下载，sha256 一致 |
| 4.6 | 改造 C：菜单与页面骨架 | `platforms/admin/scaffold-vue` | 前端构建通过；可以看到任务列表 |
| 4.7 | 跨租户越权测试集 | `tests/isolation` | API、RLS、S3 三层越权全部失败 |

## 6. 验收标准

用管理平台登录 → 拿到 RS256 令牌 → 调用 Dravion API 创建任务 → 在管理平台的任务列表中看到它完成；跨租户越权测试全部失败；scaffold 原有测试全部通过。

## 7. 风险

| 风险 | 对策 |
| --- | --- |
| 多租户改造影响 scaffold 的现有功能 | 用统一的拦截器实现，补齐回归测试；改造分多次小提交 |
| Java 与 TS 两套技术栈 | Java 侧只做身份和后台的必要改造，业务逻辑都放在 Dravion |

## 8. 需要用户提供

- 确认角色设计（平台运营 / 租户管理员 / 工作区成员）是否满足你的业务。
- 管理平台的品牌名称与 Logo（可选）。

## 9. 进度记录

| 日期 | 任务 | 负责 | 状态 | 说明 |
| --- | --- | --- | --- | --- |
| 2026-10-28 | 接口约定 | Claude | 完成 | `M4-interfaces.md` 冻结；产物下载改为返回短时 URL（浏览器无法给链接附加 Bearer 头） |
| 2026-10-28 | 4.4 Dravion API | Claude | 完成 | `apps/api`：只接受 RS256；创建与取消前 introspect，失败即拒绝；RLS 下其他工作区的任务一律 404；SSE 支持 `Last-Event-ID` 续传；16 个单元测试 + 5 个集成测试 |
| 2026-10-28 | 4.5 SeaweedFS | Claude | 完成 | `packages/artifacts`：存储类型由 `DRAVION_ARTIFACT_STORE` 显式指定（local 或 s3，不回退）；预签名下载经 sha256 校验一致；未签名、篡改、过期的 URL 均返回 403；e2e:m2 的产物写入了 SeaweedFS |
| 2026-10-28 | 4.3 compose `platform` | Claude | 部分完成 | `admin-db-init`、`api`、`console` 三个容器已验证（console 经 nginx 反代到 api，SSE 不缓冲）；`admin` 的镜像要等 Codex 交付 Dockerfile 后再联调 |
| 2026-10-28 | 4.1 多租户、4.2 RS256 身份 | Codex | 完成 | 已合并 `m4/admin`：租户隔离（MyBatis-Plus 租户拦截器）、工作区与成员、RS256 + JWKS + 双密钥轮换、一次性刷新令牌、吊销与 introspect、HMAC 过渡开关；在独立 MySQL 8.4 / Redis 7 上跑 79 个 Java 测试全部通过，V3/V4 可重复执行 |
| 2026-10-28 | 4.6 Agent 平台前端 | DeepSeek | 完成 | 已合并 `m4/console`：四个页面、工作区切换、Dravion API 客户端（无包装响应、SSE）、mock、nginx 镜像；31 个前端测试通过。合并时 Claude 补了两处：恢复当初拷贝 scaffold 时漏掉的 `src/data`（与上游一致）；nginx 改为请求时才解析上游主机名，admin 未上线时前端不会启动失败 |
| 2026-10-28 | 前端与 API 契约 | Claude | 完成 | `npm run contract:console`：用前端真实客户端调用真实 API（真实 Postgres），覆盖创建、分页、详情、含 `/` 的产物 key、取消、SSE 实时事件、错误码 |
| 2026-10-28 | 前端 e2e | DeepSeek | 完成 | 已合并 `m4/console-e2e`：Playwright 1.64.0，15 个用例跑在 mock 上，连续 4 次通过 |
| 2026-10-28 | 4.3 compose `platform` | Claude | 完成 | `admin` 容器接入：私钥只读挂载，健康检查走 JWKS；api 容器从 `http://admin:8080` 取 JWKS |
| 2026-10-28 | 4.7 越权测试集 | Claude | 完成 | `tests/isolation`，三层：API 层 20 种越权被拒（跨工作区、viewer 写操作、篡改或伪造令牌、alg none、HS256 算法混淆、刷新令牌重放、退出后吊销）；RLS 层 7 张表在其他工作区和未设工作区时都不可见，跨工作区写入被拒，并有正向对照；S3 层 4 种篡改或未签名的 URL 返回 403 |
| 2026-10-28 | **M4 验收** | Claude | **通过** | `npm run e2e:m4`：普通租户用户（不是平台管理员通配权限）在管理平台登录，拿到 RS256 令牌，经前端 nginx 调用 Dravion API 创建任务；任务由真实 Agent 执行完成（queued → running → verifying → completed）；SSE 事件流随任务结束自动关闭；从 SeaweedFS 预签名下载产物，sha256 一致；随后跑完 4.7 越权测试集。连续运行两次均通过 |

### 遗留项（不阻塞 M4 验收）

| 问题 | 处理 |
| --- | --- |
| 验证码接口把答案返回给客户端（scaffold 原有写法） | ✅ 已解决（DeepSeek，`m4/tenant-admin`）：服务端 PNG 图片，答案只在 Redis，GETDEL 一次性消费；登录失败按账号和 IP 限流，IP 只认 nginx 写入的 `X-Real-IP` |
| 没有租户和工作区的管理入口，只能手工插数据 | ✅ 已解决：租户管理（只有 platform_admin 能用）、工作区与成员管理，V6 |
| 前端 nginx 没有转发 `/auth/refresh`，浏览器无法续期令牌（15 分钟后需要重新登录） | ✅ 已解决：401 时只发一次续期请求并重试一次，到期前 60 秒主动续期；nginx 只转发 `/auth/refresh` |
| 测试账号、租户 B 的数据由 `tests/isolation/fixtures.sql` 直接插库 | 租户管理 API 已经有了，待改为调用 API 创建（Claude，未排期） |

### 2026-10-28 · 收尾合并（Claude）

已把 `m4/tenant-admin`（DeepSeek）合并进 main，合并提交为 892c6ba。合并前的审查和修正：

- **登录限流的 IP 来源**：原来取 `X-Forwarded-For` 的第一段，而这一段客户端可以伪造，攻击者每次换一个值就能绕开按 IP 的限流。DeepSeek 已改为只认 nginx 写入的 `X-Real-IP`，并补了测试。
  - 前提是后端不能被直接访问。compose 里 admin 只映射到 `127.0.0.1:18080`，只有本机能连到。私有化部署时，不要把后端端口暴露到外网。
- **`workspace.spec.ts` 的失败**：changelog 里写成"环境问题"，实际是用例的竞态：成员列表还没加载就开始计数。已修。
- **e2e 默认端口**：原来是 18080，和本地 compose 的 admin 端口冲突，而 `reuseExistingServer` 会让测试连到真实后端，报出与代码无关的失败。已改为 28080 / 25173。
- **合并后验证**：
  - MySQL 8.4 + Redis 7 上执行 V1–V6 后，`mvn -q test` 90 项通过，这是 Codex 的 V5 和 DeepSeek 的 V6 第一次一起测试；
  - 前端单元测试和 build 通过，e2e 19 项连续 3 次通过。

