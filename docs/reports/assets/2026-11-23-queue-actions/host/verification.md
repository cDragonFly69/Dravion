# 队列移转宿主验证

宿主移转、显式线程读取与全量队列投影已通过针对性回归。此目录保留可直接查看的日志和源码哈希，主交付报告由根任务汇总。

## 验证结果

所有命令均在 `/Users/dragonfly/codeproject/Dravion` 执行，没有构建或改写共享 dist，也没有打包或安装应用。

| 验证 | 结果 | 日志 |
| --- | --- | --- |
| 桌面宿主及相关回归 | 5 个文件、218 项通过，4.54 秒 | `host-tests.log` |
| 桌面源码类型检查 | 退出码 0 | `desktop-typecheck.log` |
| workspace-core 接收与绑定回归 | 19 项通过，654 毫秒 | `core-tests.log` |
| workspace-core 源码类型检查 | 退出码 0 | `core-typecheck.log` |

宿主新增 15 项测试覆盖持久幂等、重启和归档源后的重放、不同操作竞争、已开始拒绝、收件／取消／审计失败回滚、附件与粘贴原文、引用和翻译、冻结项目规格、派发材料、私人助手／群／项目归属、只读任务聊天、协作资格、原授权撤销、显式线程 HTTP 读取及正常调度保护。已有会话、投影、运行时和项目协作回归一并通过。

交付审查复现了项目未保存选择时，新侧聊成为最新线程而间接切换主区域的问题。移转事务现通过现有 `projectSnapshot` 解析移转前的实际主线程并在必要时固定它，没有重复默认选择规则；测试覆盖未保存选择，以及主区域已选另一个线程后从侧聊再次移转两种情况。

## 执行命令

宿主测试通过 Python `subprocess.run(..., timeout=60)` 加上 60 秒进程硬超时，完整参数如下。日志在执行时单独保存，随后复制至本目录。

```sh
npm run test -w @dravion/desktop-client -- test/workspace-queue-transfer.test.ts test/workspace-conversations.test.ts test/projection.test.ts test/workspace-runtime.test.ts test/workspace-project-teams.test.ts
npm run typecheck -w @dravion/desktop-client
```

核心测试和类型检查采用以下命令，测试与检查均设置 60 秒硬超时。

```sh
timeout --signal=KILL 60s node node_modules/vitest/vitest.mjs run --config vitest.workspace.config.ts packages/workspace-core/test/engine.test.ts
timeout --signal=KILL 60s node node_modules/typescript/bin/tsc --project packages/workspace-core/tsconfig.json --noEmit --incremental false --composite false
```

## 源码及边界

`source-hashes.json` 包含本子任务 8 个源码／测试文件的最终 SHA-256 和日志 SHA-256。before 值取自已安装版本 `20261123220807` 的冻结构建清单，明确作为前次冻结构建基线；本子任务未单独保存修改前副本，不能将该值宣称为另外采集的任务开始快照。清单中的哈希子集已保存在此处，查看证据不依赖 `.build` 目录。

“立即执行”指原子提交后立即交给既有调度器；员工暂停、同员工／目录／账号占用和模型时段保护继续生效。测试使用隔离临时工作区和合成执行器，没有调用真实模型或生产用户数据。根任务的浏览器 smoke 脚本已只读复核其宿主接口假设；本子任务未运行或改写该脚本。
