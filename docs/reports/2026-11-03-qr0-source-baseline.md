# QR0 交付报告：源码依赖、许可与开工基线核实

日期：2026-11-03。对应批次：QR0（`docs/milestones/Q-source-reuse-execution.md` §5）。需求追溯：R13、R29；阶段 E0。

QR0 是把「这份手册里点到的源码真的存在、许可允许这样用、当前仓库基线是干净的」变成可复核的事实。这一批没有改动产品行为，产出是三样东西：逐文件哈希复核结果、本批真正导入的原文与清单、以及改动前的验证基线。QR1 的能力门控建立在这三样之上，所以先把它们钉死。

## 1. 结论

源码计划列出的 43 个文件里，33 个有源码的全部分析均通过复核：git blob 与 SHA-256 都对得上，0 个不一致；另外 10 个属于 EvoFlow，按 ADR-040 只登记路径与哈希，不导入源码。计划里标着「只核实了路径和 blob、尚未阅读内容」的 8 个文件已全部读完，逐个记录了内容、依赖与导入判断。

本批实际导入的是 QR1 需要的 T3 执行器契约三件套，放在 `third_party/t3-executor-contracts/`，原文未改一字，附带 LICENSE 和逐文件 `source-manifest.json`。其余模块留到 QR2–QR5 各自导入，避免一次性把整个上游搬进来。

基线：`npm run verify` 退出码 0（20 个测试文件、163 项通过），原生测试退出码 0（241 项、20 个 suite）。这两个数字是 QR1 改动前的对照点，不是本批的通过凭证。

## 2. 动手前看到的现场

分支是 `desktop/scheduler-visuals`，HEAD 是 `3b7e6430dcf72fa040e7d74ace1da3bdebb5d264`，与手册记录一致。工作区有 160 项既有未提交改动，本批没有切换分支、没有创建 worktree、没有提交或推送，也没有碰这些既有改动的暂存状态。

工具链：Swift 6.4.2、Xcode 27.1（27A9275）、Node v26.12.1、npm 11.20.0。需要注意 `xcode-select` 指向的是 CommandLineTools，而 `Scripts/test.py` 内部把 `DEVELOPER_DIR` 指到 `/Applications/Xcode.app/Contents/Developer`；原生测试按脚本执行才正确，直接 `swift test` 用的是另一套 SDK。

网络方面 `github.com` 与 `raw.githubusercontent.com` 在这个环境里连不通（curl 空响应、连接被重置），`api.github.com` 和 `codeload.github.com` 可用。所以固定提交的源码是通过 `codeload` 的 tarball 取得的，取到后逐文件算 git blob 与 SHA-256 再与计划比对——「下载成功」本身不算证据，哈希对上才算。

## 3. 逐文件复核

复核脚本对每个文件重新计算 git blob hash（`sha1("blob <len>\0" + 内容)`）与 SHA-256，同时和 `source-plan.json` 里记录的期望值比较。结果写在 `docs/reports/assets/2026-11-03-qr0-source-baseline/source-review.json`，结构是逐文件的 blob、SHA-256、字节数、是否命中计划值，以及本次是否属于补读范围。

33 个文件全部命中，没有反例。Lancer 用的是仓库内的 `test/`（就是用户 fork `4dd8fe71…`），没有去碰仓库外的同名目录，也没有为了取源码重置这个 fork。

## 4. 补读的 8 个文件

这 8 个文件在源码计划里只有路径和 blob，没有内容判断。读完之后的结论按「QR1 现在就要吗」分两类。

现在需要的是 T3-CAP 三件套：适配器契约、线上契约、能力系统设计说明。它们不含运行依赖，可以原文保存，能力语义另写 Swift——这也是手册 §2.3 明确要求的做法，契约和 Effect 代码不能直接进 Swift 编译。

其余五份留到各自批次：`handoffBudget.ts` 与 `ContextHandoffDelivery.ts` 归 QR5（预算算法与「不确定就不重放」的语义），Orca 的四个插件文件归 QR3（能力规范化与 manifest 版本门控），Lancer 的 `desktop-state.ts` 与 Codeg 的 `delegation/types.rs` 分别只借用语义、不导入类型。

有三个判断值得单独说，因为它们会影响后面几批的做法：

Orca 的 `canonicalizeCapabilitySet` 做了三件事——去重、排序、键序固定，目的是让 manifest 换个排版也不改变授权。这正是 QR3 内容指纹要的规范化，直接照这个做法写，不另发明一套。

`plugin-json-object.ts` 只有四行，把任何非 null 对象都当记录读。这个「先当对象再逐键猜」的写法在 Dravion 里不要照抄，解码失败要明确报错，不能靠默认值把非法内容读成合法内容。

`ContextHandoffDelivery.ts` 在外部写入不可确认时抛 `ContextHandoffDeliveryUncertainError` 而不是重放。这和 QR2 要做的「无法确认是否写入时保留 unconfirmed」是同一条原则，QR2 的派发意图会照这个来。

## 5. 导入的原文与许可

`third_party/t3-executor-contracts/` 下的结构：`LICENSE`（MIT 原文）、`README.md`（上游说明，便于比对）、`source-manifest.json`（逐文件记录上游路径、完整提交、git blob、SHA-256、用途、实际实现路径与修改说明）、`upstream/packages/provider-core/src/server/ProviderAdapter.ts`、`upstream/packages/contracts/src/orchestrationV2.ts`、`upstream/docs/orchestration-v2/provider-capability-system.md`。

上游没有 NOTICE 文件，`source-manifest.json` 里记了这一点，没有伪造。原文放在 `upstream/<上游相对路径>` 下，保持与上游一一对应，方便以后挑上游修复。

许可登记已写进 `docs/source-provenance.md` 的登记表（类别 A，MIT，保留 LICENSE），`npm run check:licenses` 通过（29 个已登记来源、3 个受限、2 个授权）。没有为了迁就导入去关掉检查器。

## 6. 验收对照

`QR0-AC1`：选定导入文件能由固定提交和 hash 复核。已通过——33 个文件逐项命中 blob 与 SHA-256，导入的三个文件在 manifest 里有同样的记录，运行依赖与只供移植参照的文件分开写了（前者：无；后者：三份都需要按 Swift 重写，不参与本仓构建）。

`QR0-AC2`：既有代码与测试基线明确，失败有原始原因。已通过——两个基线命令都退出 0 并记录了数量；本批没有删测试、没有改默认值来制造通过。

## 7. 复现方法

```sh
cd /Users/dragonfly/codeproject/Dravion
git rev-parse --abbrev-ref HEAD && git rev-parse HEAD
python3 - <<'PY'   # 复核 33 个文件的 blob 与 SHA-256（脚本见 source-review.json 的生成过程）
PY
npm run check:boundaries && npm run check:licenses
```

原生产物与临时下载不进仓库：tarball 解在 `/tmp/srcdl`，`.build/` 里的日志只作临时排查，报告本身的结论写在上面这份文档与两个 JSON 里。

## 8. 未做与限制

`executorVersion` 这一项在 QR1 的能力快照里普遍为空。原因是本批没有对每个执行器跑真实探测（`--version` 之类），而手册要求「不能把上次探测结果当作永久能力」。空值按 unknown 处理，门控不会因为版本缺失就放行硬要求；真实探测放进后续需要协商的批次。

QR0 不关闭整个任务。按手册要求，本批完成后直接推进 QR1，QR1 的证据与报告在 `docs/reports/2026-11-03-qr1-executor-capability.md`。
