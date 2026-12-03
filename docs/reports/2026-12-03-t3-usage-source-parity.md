# R97 按 T3 源码恢复用量界面

日期：2026-12-03
范围：R97 用量总览、曲线、筛选及支撑这些视图的历史数据

## 1. 一句话结论

用量界面的主体布局、曲线算法和提供方图形已换成 T3 原版源码，并通过明暗主题的离屏验证。代码仍在工作区，本轮没有安装应用；速度费用和部分历史来源仍缺少数据，不能把当前结果称为 T3 全部用量功能的完整移植。

## 2. 做完了什么

**恢复原版排布。** 使用 T3 的页眉、面包屑、内容容器、总览统计、占比条和模型／日期明细结构。桌面弹窗最大为 1280 × 960 像素，内容容器为 1024 像素；大屏左列固定 288 像素，右侧保留原图表比例。该尺寸替代前一轮的 1280 × 896 像素方案。

**直接使用原曲线。** 整份迁入原图表组件，保留单调插值、面积路径、零值区间、刻度进位和悬停定位。删除之前拆出的简化曲线与简化明细组件，源码结构检查逐个比较原件与本地的 11 个图表函数，全部一致。图表没有按截图重新手绘。

**恢复原版筛选和图形。** 提供方菜单保留 T3 的八项顺序、多选及全选行为，点击选项不会关闭菜单。八个品牌图形也改用同一提交中的原始路径、颜色、渐变或内嵌图像。总览、菜单和模型详情共用这一份图形来源。

**补齐实际时间序列。** 四个既有用量来源共用一个查询截止时间；过去 24 小时使用真实事件时间和 24 个小时桶。模型详情读取该模型自己的历史，不再使用整个提供方的曲线。切换来源、主机或时间范围时清除旧投影，过期响应不能写回当前窗口。

**保留费用依据。** Claude 与 Codex 的类型费用、缓存节省来自现有费率计算；OpenCode 保留上报费用与缓存写入量。未知模型仍标为未定价。只有会话累计值、没有消息时间的 OpenCode 数据不会被平均摊入小时曲线。

## 3. 没做完什么

前端源码复用与历史数据覆盖是不同的范围。以下差异仍然存在，当前截图不能证明这些能力已完成；本轮没有需要用户批准的操作。

| 剩余差异 | 原因与继续完成所需工作 |
| --- | --- |
| 图 1 的「按速度统计的费用」可能不出现 | Tavro 既有历史投影没有 fast／ultrafast 费用字段。原版组件和显示条件已保留；需继续从原始历史中提取可信速度信息及对应价格，不能按当前账号档位回填旧记录。 |
| 八个提供方菜单中只有四类接入历史 | 当前扫描器覆盖 Claude、Codex、OpenCode、Muse；Grok、Cursor、Antigravity、Pi 尚无历史扫描器。菜单说明这一范围，图形存在不代表数据已接入。 |
| 环境菜单只覆盖当前统计主机 | 沿用 Tavro 的本机／当前远程主机查询，没有接入 T3 的跨多个环境同时聚合。 |
| 模型「设置价格」、ChatGPT 共享用量及完整限制系统 | 这些入口依赖 T3 的价格覆盖持久化、共享用量或额度服务。本轮未迁入，限制页继续使用 Tavro 既有配额服务。 |
| 已安装应用尚未更新 | 本轮只构建 renderer 并验证真实组件，未打包、签名或替换系统安装版，也没有真实账号的端到端扫描证据。 |

数据和估价仍来自 Tavro 的既有服务，因此实际金额、曲线峰值与图 1 不必相同。展示代码保留 T3 的结构，宿主桥接限于数据契约、翻译、现有控件接口与主题变量。主视觉颜色仍受 Tavro 主题影响，不声明逐像素完全相同。

整仓增量门禁受已有迁移基线阻塞：`git merge-base origin/main HEAD` 失败。Node 类型检查另有三处范围外的 updater 诊断，见下方原始记录。没有改 Git 基线或跳过校验来宣称全仓通过；这些问题不要求用户补充信息，但完整桌面交付前仍需修复并重新验证。

## 4. 证据

### 源码对照

固定来源为 `pingdotgg/t3code@34846ca8d66b90e6da7323c447e24c2631e50cf9`，许可为 MIT。图表原件的 Git blob 为 `b19c479ccd4a3d036be8b1f87cc276e10fbe3c4e`。原件、每个文件的 SHA-256 和可重复运行的检查脚本均已保存进仓库。

[源码检查回执](assets/2026-12-03-t3-usage-source-parity/source-parity.json)记录了图表函数的 AST 一致、图表／提示框／占比条的全部字面布局类一致、两份容器除导入外结构一致，以及全部品牌图形数据一致。总览布局明确记录两处桥接例外：宿主提示触发器和未接入的 ChatGPT 共享控件。它不证明整份页面所有业务逻辑都与上游相同。

### 运行、类型和构建

验证覆盖源码、数据不变量和渲染结果。最终 93 个现存相关文件的格式检查、89 个 TypeScript 文件的 lint 与 Web 类型检查通过；Renderer 生产构建成功，用时 13.59 秒。

| 验证 | 结果与记录 |
| --- | --- |
| 数据与并发不变量 | 5 个文件、6 项测试通过，用时 1.27 秒；OpenCode 最后调整后相关 2 项重跑通过，用时 244 毫秒。每个进程硬超时 60 秒。[数据验证](assets/2026-12-03-t3-usage-source-parity/data-verification.txt) |
| 格式、lint、空白检查 | 均通过；Git 空白检查无法覆盖未跟踪文件，因此同时对清单中的实际文件运行格式和 lint。[静态检查](assets/2026-12-03-t3-usage-source-parity/static-checks.json) |
| Web 类型 | 最终退出码 0。[命令输出](assets/2026-12-03-t3-usage-source-parity/web-typecheck.txt) |
| Renderer 构建 | 退出码 0，451 个启动图依赖块，压缩后 11616.6 KB。[构建摘要](assets/2026-12-03-t3-usage-source-parity/renderer-build.txt) |
| Node 类型 | 三处 updater 诊断，无用量模块诊断；未记为通过。[诊断记录](assets/2026-12-03-t3-usage-source-parity/data-verification.txt) |
| 增量门禁 | Git 比较基线失败，退出码 1。[原始输出](assets/2026-12-03-t3-usage-source-parity/changed-check.txt) |

### 界面截图

截图来自真实弹窗组件与合成状态，固定时间为 `2026-12-03T04:32:00.000Z`，时区为 Asia/Shanghai，语言为简体中文。它们证明布局和交互，不代表用户真实账单，也不代表系统安装版已更新。

明暗主题各检查 1616 × 780、1920 × 1080、1024 × 768、768 × 720、390 × 844 五种视口，共 10 种组合。菜单多选、悬停、模型独立曲线、24 小时明细、费用／token 切换、正文滚动、限制页和关闭入口均通过；页面异常与失败资源为 0。最后关闭本次无头浏览器和夹具服务，清理状态见[布局回执](assets/2026-12-03-t3-usage-source-parity/layout-results.json)。

浅色总览和原版提供方菜单：

![浅色总览与提供方菜单，合成数据](assets/2026-12-03-t3-usage-source-parity/providers-light.png)

深色总览：

![深色总览，合成数据](assets/2026-12-03-t3-usage-source-parity/usage-1616-dark.png)

模型详情使用独立历史：

![模型详情，合成数据](assets/2026-12-03-t3-usage-source-parity/model-light.png)

窄屏结果和悬停细节分别见[390 像素视口](assets/2026-12-03-t3-usage-source-parity/usage-390-light.png)、[曲线提示](assets/2026-12-03-t3-usage-source-parity/hover-light.png)。

## 6. 怎么自己复核

前置条件是仓库依赖已安装，使用项目要求的 Node 24 和 pnpm 12.18.0。界面验证另外需要本机 Chrome 和允许本机回环监听；脚本使用无头模式，结束时关闭本次浏览器与服务。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export TAVRO_BACKGROUND_LAUNCH=1
node docs/reports/assets/2026-12-03-t3-usage-source-parity/verify-source.mjs
timeout 900 node docs/reports/assets/2026-12-03-t3-usage-source-parity/verify-layout.mjs
```

数据检查的精确文件列表和命令保存在[数据验证记录](assets/2026-12-03-t3-usage-source-parity/data-verification.txt)。工作区文件清单见[文件与哈希](assets/2026-12-03-t3-usage-source-parity/changed-files.json)；[前端差异](assets/2026-12-03-t3-usage-source-parity/frontend-changes.patch)只覆盖保留了修改前快照的文件及本轮新增前端文件，不是完整数据层 diff。当前工作区存在其他任务改动，不能把整仓 diff 当成本任务范围。

## 7. 参考

需求和完成记录均可追溯到 R97。原版源码与版权信息随证据和产品许可证保留。

- [需求记录](../requirements.md#r97-t3-usage-source-parity-20261203)与[OT 完成记录](../milestones/OT-desktop.md#t3-usage-source-parity-20261203)。
- [来源登记](../source-provenance.md#t3-usage-source-parity-20261203)、[MIT 许可证](../../resources/licenses/t3-code/LICENSE)与[上游原件](assets/2026-12-03-t3-usage-source-parity/upstream/)。
- [用量组件](../../src/renderer/src/components/stats/t3-code/)、[数据层文件清单](assets/2026-12-03-t3-usage-source-parity/data-files.txt)与[前端文件清单](assets/2026-12-03-t3-usage-source-parity/frontend-files.txt)。

代码保留在 `desktop/scheduler-visuals` 工作区。本轮没有提交、推送或安装应用。
