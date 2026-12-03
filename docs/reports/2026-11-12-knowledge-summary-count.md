# 知识库总数汇总报告

日期：2026-11-12
范围：R87；统一桌面知识库顶部汇总与有限列表
结论：打开知识库即可看到准确总数，列表只加载最近 60 条

## 1. 一句话结论

知识库现在会在顶部显示“共 N 条知识”，不会为了这个总数把所有卡片一次送到前端。总数超过 60 时只显示最近 60 条，页面会明确说明当前列表范围。

## 2. 做完了什么

**打开知识库先看总数。** 页面顶部现在显示准确知识总数；超过 60 条时同时说明“当前显示最近 60 条”，不超过 60 条时说明“当前显示全部知识”。改动在 `apps/desktop-client/renderer/work.tsx`。

**macOS 与 Windows 使用同一个摘要语义。** macOS Host 从现有知识索引读取准确总卡片数，并只投影最近 60 张；Windows Portable 从本地知识数组读取总数，同样只投影最近 60 张。旧宿主缺少总数字段时，页面只显示当前已经加载的数量，不推算未知总数。字段定义在 `apps/desktop-client/host/projection.ts`。

**搜索范围不会被误解。** 当总数大于 60 时，搜索框提示“搜索最近 60 条知识”；这次没有把局部列表搜索显示成全库搜索结果。

## 3. 没做完什么

**统一桌面页还没有全库搜索。** 当前搜索只覆盖宿主已经加载的最近 60 条，原有 macOS 原生知识页仍使用 `RelayKnowledgeStore.search` 搜索全库。此次需求只要求顶部汇总和避免全量展示；若统一页也需要全库搜索，应另做按查询读取的 Host 命令，不能在浏览器里重新加载全部卡片。

**没有读取或修改真实知识库。** 实机截图使用隔离 fixture，卡片数为 0；65 张卡片时总数为 65、只返回最近 60 张的行为由自动化测试验证。没有读取用户真实知识内容。

## 4. 证据

### 测试

TypeScript 投影、Server 与 Portable 的 3 个测试文件共 173 项通过。新增用例创建 65 张知识卡片，确认 `knowledgeTotal = 65`、投影数组长度为 60，并保持最新卡片在前。

macOS 原生宿主 46 项测试通过；新增用例创建 65 张卡片，确认原生快照总数准确且卡片列表只包含 60 张。

根仓库 `npm run verify` 通过，47 个测试文件、550 项测试全部通过，边界、许可证、架构清单与类型检查同时通过。

```sh
npm test -w @dravion/desktop-client -- projection.test.ts server.test.ts portable-runtime.test.ts
node scripts/test-native-unit.mjs
npm run verify
```

日志在 `docs/reports/assets/2026-11-12-knowledge-summary-count/`：`desktop-tests.log`、`native-host-tests.log`、`root-verify.log`。

### 构建

统一桌面 Renderer 与 Host 构建通过，日志为 `desktop-build.log`。Electron 隔离验收正常退出，项目数据已清理，没有遗留调试进程或远程调试端口。

### 截图

浅色和深色截图来自隔离 Electron fixture，证明总数摘要、空状态和主题可读性；fixture 不证明真实 3000 余张卡片的数据库读取耗时，该部分由总数查询与 60 条上限测试覆盖。

![浅色知识库总数汇总](assets/2026-11-12-knowledge-summary-count/knowledge-entry-light.png)

![深色知识库总数汇总](assets/2026-11-12-knowledge-summary-count/knowledge-entry-dark.png)

## 5. 怎么自己复核

在仓库根目录运行：

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
npm run build -w @dravion/desktop-client
cd apps/desktop-client
node scripts/smoke-electron.mjs --workspace
```

打开知识库后，顶部应显示总数。若总数大于 60，页面应说明“当前显示最近 60 条”，搜索框也应提示搜索范围为最近 60 条。

## 6. 参考

- 需求：R87
- 阶段完成记录：`docs/milestones/K-knowledge-base.md`
- 页面：`apps/desktop-client/renderer/work.tsx`
- 投影：`apps/desktop-client/host/projection.ts`
- macOS Host：`apps/desktop-client/native/Sources/DravionDesktopHost/DesktopAuthority.swift`
- Windows Portable：`apps/desktop-client/host/portable-runtime.ts`

代码留在当前工作区，未提交、未推送；原有其他未提交业务改动继续保留。
