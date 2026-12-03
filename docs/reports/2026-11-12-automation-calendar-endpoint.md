# 自动化日历“未接入”修复 报告

日期：2026-11-12。范围：桌面端自动化页的日历视图与宿主 HTTP 接口。
结论：日历打开不再报“这个入口尚未接入 Dravion”，但日历里仍没有可显示的数据。

## 1. 一句话结论

自动化页切到日历后，那条红色“未接入”提示已经消失，日历能正常渲染周视图。原因不在前端，而是宿主没有实现日历要读的通话列表接口，请求打到兜底分支就被当成未接入的路由。现在宿主对这项查询返回空列表。Dravion 本身不管例行任务和通话，所以日历目前是空的。

## 2. 做完了什么

**补上日历的通话列表接口。** 前端切到日历会立刻请求 `/api/calendar-calls`，宿主原来没有这个路由，落到最后的兜底分支，抛出“这个入口尚未接入 Dravion”，前端把它当成错误显示在日历顶部。现在宿主直接返回空集合，日历按“这一天没有安排”正常画网格。改动在 `apps/desktop-client/host/server.ts`。

**把这项查询标成只读。** 该路径加入只读集合，非 GET 请求统一按 405 拒绝，与 `/api/routines`、`/api/webhooks` 等占位接口的行为一致，不会误写入任何数据。

**加了两条回归测试。** 一条断言 GET 返回 `{ calls: [] }`，一条断言 POST 被拒绝，都在 `apps/desktop-client/test/server.test.ts` 里。

## 3. 没做完什么

**日历仍是空的。** 日历的两种内容分别来自例行任务和通话，Dravion 宿主都不提供：例行任务由 Dravion 工作流页面管理，通话属于原客户端。所以打开日历只会看到空白网格和左侧小月历。这不是这次的故障，是功能边界。

**日历里的新建操作在宿主里不可用。** 在日历空白处点一下会打开新建面板，选“日程”或“通话”保存时会请求 `/api/routines` 或 `/api/calendar-calls` 的写接口，宿主按只读拒绝，界面会显示“该入口不支持此操作”。这段是上游客户端的交互，我没有改动。

## 4. 证据

### 测试

| 验证 | 结果 |
| --- | --- |
| `apps/desktop-client/test/server.test.ts` | 66 项通过（含新增 2 项） |
| 根仓库 `npm test` | 55 个文件、593 项全部通过 |
| 根仓库 `npm run typecheck` | 通过 |
| `check:boundaries`、`check:licenses` | 通过 |

原始输出摘要见 [validation.txt](assets/2026-11-12-automation-calendar-endpoint/validation.txt)。

```sh
cd /Users/dragonfly/codeproject/Dravion && npx vitest run apps/desktop-client/test/server.test.ts
```

### 截图

没有截界面图。日历当前的画面是一片空网格，截图不能说明接口是否修好；判断依据是上面那条接口断言。

## 5. 需要你决定的问题

**日历这个入口怎么处理。** 现在它能打开但没有内容。可以隐藏自动化页的“日历”切换，只留列表；也可以把 Dravion 自动化的历史运行按时间画进日历，让它至少能看到“哪天跑过什么”；还可以维持现状。我倾向于先维持现状，因为前两种都要改上游组件的交互，值不值得做取决于你是否真的会按时间看自动化。

## 6. 怎么自己复核

```sh
cd /Users/dragonfly/codeproject/Dravion
grep -n "calendar-calls" apps/desktop-client/host/server.ts apps/desktop-client/test/server.test.ts
npx vitest run apps/desktop-client/test/server.test.ts
```

界面上的复核需要重新构建桌面端，然后在自动化页切到日历，看顶部是否还出现红色提示。

## 7. 参考

- 呈现规范：`docs/reporting.md`
- 相关占位接口：`apps/desktop-client/host/server.ts` 中 `/api/routines`、`/api/notifications`、`/api/webhooks`、`/api/team-map`
- 日历组件：`third_party/openmausbot-ui/src/components/automations/AutomationsCalendar.tsx`

---

改动留在工作区，未提交。
