# OT 用量刷新性能修复报告

日期：2026-12-03。范围：R97 用量界面后续修复。

## 1. 一句话结论

扫描中的人为等待已经移除，刷新结果不再等待报告写盘和遥测结束。本机固定文件集的 Codex 扫描由约 44 秒降至 2.9 秒，Claude 由约 17.5 秒降至 0.65 秒。源码与生产构建已完成验证，当前安装版尚未更新。

## 2. 做完了什么

**消除长时间扫描等待。** 原扫描器在读取后按 32 MiB/s 累积延迟；约 1.48 GB 的 Codex 历史因此需要等待四十多秒。现移除这层限速及无用的读取预算计算，保留流式解析、原有并发上限、事件循环让步、增量续读、去重与进度检查点。

**扫描完成即返回。** 按固定版本 T3 UsageService 的处理顺序，将报告持久化放在扫描完成之后异步执行。Tavro 自有遥测也退出刷新等待路径；退出时仍等待未完成的写盘，失败仍有明确日志。没有移植整套 Effect 服务，也没有增加另一套缓存。

**一次刷新只发起必要工作。** 按钮直接强制刷新，四个提供方使用同一个按分钟取整的截止时间。读取阶段遇到更高优先级的强刷请求时提升当前任务，避免再排完整一轮；已有同窗口结果时跳过扫描前的重复读取。主机切换、窗口切换与旧响应隔离继续有效。

## 3. 没做完什么

本轮没有打包安装、提交或推送，安装版不会仅因源码修改而生效。本报告交付源码、构建与复核证据；要在安装版使用仍需执行打包安装，用户无需清理缓存或重新授权历史目录。

完整门禁仍被既有仓库状态阻挡：`pnpm check:changed` 在 `git merge-base origin/main HEAD` 失败。Node 类型检查仍报告更新器模块的三个既有错误，与上一轮记录相同；需要修复对应更新器类型及 Git 基线后才能获得整仓通过结果，本轮没有改写基线或处理其他任务的代码。

## 4. 证据

### 实际文件扫描

以下是生产扫描器对固定缓存路径集的只读比较；目录发现由同一文件列表替代，其余解析、归属、去重和续读使用生产代码。计时不包含目录发现、来源缓存读取或写盘；“空缓存”仅指应用来源缓存为空，操作系统文件缓存没有清空，数字不是按钮点击到显示的端到端耗时。

| 来源与场景 | 本轮修改前 | 修复后 |
| --- | ---: | ---: |
| Codex，710 个文件，空来源缓存 | 44,030.49 毫秒 | 2,864.84 毫秒 |
| Codex，已有来源缓存 | 522.90 毫秒 | 45.06 毫秒 |
| Claude，191 个文件，空来源缓存 | 17,549.29 毫秒 | 644.65 毫秒 |
| Claude，已有来源缓存 | 5.38 毫秒 | 2.91 毫秒 |

Codex 文件约 1.483 GB，两次冷扫均检测到一个活跃文件增长，因此不能用这两轮的聚合哈希宣称数字完全一致。Claude 文件总计 589,583,429 字节，输入稳定，修改前后及各缓存场景的聚合数值哈希相同。所有轮次对用户来源缓存及报告的修改数均为零。

原始计数与时延保存在 [Codex 修改前](assets/2026-12-03-usage-refresh-performance/codex-before.jsonl)、[Codex 修复后](assets/2026-12-03-usage-refresh-performance/codex-benchmark.jsonl)、[Claude 修改前](assets/2026-12-03-usage-refresh-performance/claude-before.jsonl)、[Claude 修复后](assets/2026-12-03-usage-refresh-performance/claude-benchmark.jsonl)。证据只含计数、时延及校验摘要，没有复制用户历史内容。

### 计数与生命周期

固定合成 Codex 输入补足了真实活跃文件不能做等价比较的限制。修改前后结果完全一致：重复文件只计一次，初始总量 110 token，追加后 165 token；复用缓存等于冷扫，追加续读等于全量重扫。比较使用持久化投影的 JSON 形式，不把未定义属性的存在与否当成数字差异。[验证程序](assets/2026-12-03-usage-refresh-performance/verify-codex-counts.mts) · [修改前](assets/2026-12-03-usage-refresh-performance/synthetic-codex-before.json) · [修复后](assets/2026-12-03-usage-refresh-performance/synthetic-codex-current.json)

定向回归共 6 个文件、9 项通过，涵盖窗口与费用计数、Claude 续读和归属回收、强刷状态与退出持久化。提取前端投影函数后重跑相关 2 文件、3 项通过，最后补充持久化错误日志后该生命周期测试再次通过。所有测试进程限制为 60 秒。[回归结果](assets/2026-12-03-usage-refresh-performance/tests.txt) · [最终前端与生命周期结果](assets/2026-12-03-usage-refresh-performance/tests-final.txt) · [最终持久化结果](assets/2026-12-03-usage-refresh-performance/tests-persistence-final.txt)

### 界面与构建

真实组件夹具使用真实刷新按钮和 store slice，API 边界注入可控扫描等待。1616 × 780 像素、zh-CN、Asia/Shanghai、固定时间下，验证一次点击产生一次强制扫描和一次最终快照；扫描中按钮禁用、图表保持可见，结束后按钮恢复。没有页面异常，浏览器和本轮夹具服务已关闭。此证据使用合成数字，不代表完整 Electron IPC 或远程主机端到端验证。[脚本](assets/2026-12-03-usage-refresh-performance/verify-refresh.mjs) · [交互回执](assets/2026-12-03-usage-refresh-performance/ui-refresh.json)

![扫描完成后的真实组件夹具，数字为合成数据](assets/2026-12-03-usage-refresh-performance/refresh-completed.png)

修改文件格式和 lint 通过，Web 类型检查通过。Node 24.22.3、pnpm 12.18.0 下 main、preload、renderer 生产构建成功，preload 合约与 renderer 启动图校验通过。完整构建日志位于临时目录，会随临时文件清理；可长期复核的摘要保存在仓内。[构建摘要](assets/2026-12-03-usage-refresh-performance/build-summary.txt) · [Web 类型](assets/2026-12-03-usage-refresh-performance/typecheck-web.txt) · [lint](assets/2026-12-03-usage-refresh-performance/lint.txt)

限制有独立失败回执：Node 的 TS2416 位于 `updater-install-execution.ts(24,11)`，两个 TS2339 位于 `updater-mac-install-preflight.ts(30,41)` 与 `(51,12)`；整仓门禁未进入检查阶段。[Node 类型](assets/2026-12-03-usage-refresh-performance/typecheck-node.txt) · [最终门禁](assets/2026-12-03-usage-refresh-performance/gate-final.txt)

## 6. 怎么自己复核

在本机仓库运行以下命令。前置条件为已安装项目依赖、Node 24 和 pnpm 12.18.0；合成验证只在系统临时目录生成文件，结束后清理，不读取真实历史。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export TAVRO_BACKGROUND_LAUNCH=1
evidence=docs/reports/assets/2026-12-03-usage-refresh-performance
node "$evidence/build-benchmark.mjs" "$evidence/verify-codex-counts.mts" /private/tmp/usage-current.cjs
TZ=Asia/Shanghai timeout 60 node /private/tmp/usage-current.cjs
node "$evidence/build-benchmark.mjs" "$evidence/verify-codex-counts.mts" /private/tmp/usage-before.cjs "$evidence/before"
TZ=Asia/Shanghai timeout 60 node /private/tmp/usage-before.cjs
timeout 60 pnpm test src/renderer/src/store/slices/usage/usage-window-consistency.test.ts src/main/usage/provider-lifecycle/usage-refresh-persistence.test.ts --maxWorkers=2
```

界面复核需已安装 Chrome，并允许本机夹具服务监听。运行 `timeout 900 node "$evidence/verify-refresh.mjs"` 会更新截图与回执；脚本在退出时关闭自己启动的浏览器和服务。真实历史基准入口为 [benchmark.mts](assets/2026-12-03-usage-refresh-performance/benchmark.mts)，只适用于具有 Tavro 已存来源缓存的本机，文件增长会改变计时与数值，不能拿重新测出的数字当固定验收常量。

## 7. 参考

本轮按固定版本 T3 的扫描缓存及异步持久化顺序修复 Tavro 现有实现。MIT 原件、文件哈希和本轮开始时的源码快照均保留，便于独立复核。

- [R97 需求](../requirements.md#r97-usage-refresh-performance-20261203)与 [OT 完成记录](../milestones/OT-desktop.md#usage-refresh-performance-20261203)。
- [源码来源登记](../source-provenance.md#t3-usage-refresh-performance-20261203)与 [T3 固定源码哈希](assets/2026-12-03-usage-refresh-performance/upstream-sources.json)。
- [本轮文件与哈希](assets/2026-12-03-usage-refresh-performance/changed-files.json)与 [有限范围源码差异](assets/2026-12-03-usage-refresh-performance/source-changes.patch)。窗口一致性测试没有任务开始快照，文件清单明确标记，未伪造修改前版本。

工作保留在已有 `desktop/scheduler-visuals` 分支；未提交、推送或安装，其他会话改动保留。
