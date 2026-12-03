# 同项目关键上下文共享

日期：2026-11-29。范围：R97／ADR-080／OT 原生桌面。

## 1. 一句话结论

Dravion 原生项目会话已经默认共享关键内容，并提供可查看、确认和排除的项目上下文面板。独立 App 已完成构建及隐藏运行验收；共享能帮助不同 Agent 接续工作，但不负责协调并发文件修改。

## 2. 做完了什么

**默认共享。** 新会话活动中的明确需求、约束、分工、代码差异和测试进程回执进入项目摘要。同项目、同运行主机和同 WSL 环境的原生会话在下一次发送时获取摘要；私人 Bot 主目录、浮动会话和未登记项目不被纳入。

**来源和可信度。** 每条摘要保存提出者类别、Agent、会话、记录时间、来源条目与修订、工作树和当时可用的 branch／HEAD；差异或工具输出附带摘要指纹。用户明确要求标为“已确认”，Agent 陈述标为“待验证”，工具证据标为“已验证”。后者只证明观察到差异或进程退出码，不等于业务正确，也不会把退出码 1 显示成测试成功。

**可审查的面板。** 在项目名称旁的操作菜单选择“项目上下文”。可按分类查看内容、读取原文、确认待验证陈述、排除或恢复条目，也可关闭项目共享。接收记录绑定条目修订，只有执行器确实接受消息才写入；历史修订的接收记录与当前修订分开显示。

**按需读取。** 自动发送的摘要上限为 12,000 字符，优先包含已确认需求。完整聊天、详细日志和大文件不会整份注入。面板的“查看原文”和只读 CLI 可以读取指定来源，项目文件继续使用已有文件工具读取。

**持久化和恢复。** 摘要使用项目、运行主机及 WSL 作用域隔离，并以事务锁和原子写保存。确认、开关和排除采用版本校验；错误会明确显示，不伪造成功。被排除的同一陈述不会因为插入无关行而重新出现，不同项目的捕获失败也不会阻塞彼此。

## 3. 范围和未验证部分

自动提取使用有界规则，不额外调用模型；单条消息检查前 32,000 字符，最多产生 8 条摘要。“确认上一条”这类语义指代不会被自动猜测，用户可在面板确认。升级前的旧聊天不批量回填，从新活动开始积累。

本轮实测了本机原生 Claude 和 Codex 的传递。真实远端／WSL 环境的完整运行、真实供应商响应与模型是否理解内容未验证；要验证这些，需要对应已连接环境和真实调用。直接 SSH 文件系统目标会明确提示不支持；绕过原生会话宿主的独立扩展或 TUI 没有因此自动接入。

排除或关闭共享停止后续自动注入，不抹除已经进入聊天的内容，也不取代文件分工和冲突协调。接收回执只代表执行器接受消息，不能证明模型已经理解或执行。

每个作用域最多保存 4,000 条摘要、16 MiB，达到上限会明确报错；本轮没有实现归档清理界面。正常退出等待待写入记录，捕获重试队列尚未独立落盘，硬崩溃瞬间尚未写完的记录没有额外恢复保证。

独立包采用本机临时签名，未替换当前安装版。功能回归通过；静态工程门禁仍有 8 类已有失败，详见下面的证据，不将它们描述为全部通过。

## 4. 证据

### 功能与工程检查

最终专项测试为 2 文件／11 项，6.805 秒通过，覆盖持久化、作用域隔离、来源信任、版本校验、排除后重排、人工确认保留、准确回执和捕获错误隔离。[专项记录](assets/2026-11-29-project-context/verification/context-final.txt)

`npm run verify` 验证了四工程类型、导入边界、原生测试运行环境和迁移清单选出的 287 文件／1,562 项测试，全部通过，耗时 199.805 秒。单个测试进程硬超时 60 秒。最后的 schema 延迟初始化及主机列表调整另由专项和增量门禁覆盖。[完整验证](assets/2026-11-29-project-context/full-verify/result.json)

独立临时 Git 比较限定本轮 36 个源码／配置文件，42 类检查中 34 类通过。本轮曾出现的长文件、断言、schema eager load、主机列表与 React 编译问题已修复；余下 8 类均指向既有同步 I/O、SQLite、轮询、本地化和其他组件的 React 编译问题。未放宽基线，真实 Git 索引未变。[最终门禁](assets/2026-11-29-project-context/scoped-gate-output.txt) · [索引记录](assets/2026-11-29-project-context/scoped-gate-result.json)

CLI 已重新编译，`project context --help` 可用；包内新增命令和共享契约与构建字节一致。开发用全局 `orca-dev` 软链接安装遇到权限限制，但不影响包内 CLI，复核命令直接使用构建入口。[CLI 帮助](assets/2026-11-29-project-context/verification/cli-help.txt) · [包内 CLI](assets/2026-11-29-project-context/cli-package-result.json)

### 独立 App

桌面构建 22.466 秒、Web 投影 2.465 秒、ARM64 打包 55.670 秒通过；打包期间真实 daemon／PTY 自检通过。版本为 `1.4.214-local.20261129.project-context`，产物位于 `.dravion/project-context/package/mac-arm64/Dravion.app`，随构建目录清理。[构建](assets/2026-11-29-project-context/verification/build-release.txt) · [打包](assets/2026-11-29-project-context/verification/package.txt)

主机签名核验及资源比较通过：名称 Dravion、原图标、ARM64，1,339 个 renderer、468 个 main、1 个 preload 资源与构建一致。ASAR SHA256 为 `5ced0d47570c169de85d5436a002088cbab82ca9527f377e00c98460c4d69529`。沙箱内曾报 `CSSMERR_TP_NOT_TRUSTED`；同一未修改包在主机检查通过，首次失败记录保留。[包检查](assets/2026-11-29-project-context/package-result.json) · [主机复验](assets/2026-11-29-project-context/verification/package-static-host.txt)

包内隐藏运行 25.281 秒通过。真实 Electron、IPC、Claude／Codex 结构化适配器、journal 与文件存储参与执行；供应商进程是脚本化夹具，真实外部模型请求为零。验收断言分页要求实际进入 Codex 输入、回执存在、猜测待验证、原文可读、排除后下一轮不再注入、重载仍排除。[包内结果](assets/2026-11-29-project-context/packaged-app-result.json)

### 界面

下图均来自最终独立包的隐藏窗口。覆盖深色、浅色和 390px 窄窗口，动作按钮高度至少 40px，侧面板无横向越界，页面异常为零。截图证明界面与合成数据交互，不证明真实模型理解内容。

![深色面板显示 Claude 来源、Codex 接收记录和按需读取的原文](assets/2026-11-29-project-context/packaged-context-dark.png)

![浅色面板显示被排除条目和历史修订回执](assets/2026-11-29-project-context/packaged-context-light.png)

![390px 窄窗口下的项目上下文面板](assets/2026-11-29-project-context/packaged-context-narrow.png)

测试窗口始终隐藏，测试进程已退出；成功运行的隔离资料已由夹具删除，早期启动失败留下的一处临时夹具也已确认并清理。[清理记录](assets/2026-11-29-project-context/cleanup-result.json)

## 5. 自己复核

在已安装依赖的本仓库使用 Node 24 工具链；下面的运行器复用本机已配置的 Node／pnpm，并为后端测试设置 60 秒硬超时。隐藏 App 测试需要允许本机 Electron 和临时 socket，无需真实模型账号。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-29-project-context/run-check.py --name context-recheck --timeout 60 -- pnpm test src/main/project-context --maxWorkers=2
python3 docs/reports/assets/2026-11-29-project-context/run-check.py --name app-recheck --timeout 180 -- node --import tsx docs/reports/assets/2026-11-29-project-context/verify-app.ts .dravion/project-context/package/mac-arm64/Dravion.app
```

手动复核时打开独立包，在同一项目的 Claude 会话输入“接口必须支持分页。”，随后在 Codex 会话发送一条新消息。项目菜单的“项目上下文”应显示来源与接收记录。排除该要求后再发送一轮，当前摘要不再携带它；历史聊天仍保留已经接收的内容。

## 6. 参考

需求和实现决定已同步到项目文档。源码差异从本任务修改前快照生成，未混入整仓迁移差异；原分支保留，没有提交或推送。

- [R97 需求](../requirements.md#r97-project-context-20261129)、[ADR-080](../decisions.md)、[OT 完成记录](../milestones/OT-desktop.md#project-context-20261129)、[源码复用来源](../source-provenance.md#project-context-20261129)。
- [本轮源码差异](assets/2026-11-29-project-context/source-changes.diff)、[文件指纹](assets/2026-11-29-project-context/source-changes.json)。
- 核心实现：`src/main/project-context/`、`src/shared/project-context/`、`src/renderer/src/components/project-context/`，原生 RPC 位于 `src/main/runtime/rpc/methods/projects/project-context.ts`。
