# 网络侧栏还原与目标代理路线

日期：2026-12-01。范围：R97、OT 桌面，参考本机 Muyu 2.0.6。

## 1. 当前结论

网络侧栏源码已改为 Muyu 的紧凑双行列表，优先显示目标域名、代理或直连，展开可看具体代理地址。普通应用和内置浏览器也能产生记录，不需要为了查看网络而开启严格代理保护。定向验证已完成；修后完整应用验收未执行，当前安装版尚未替换。

## 2. 做完了什么

**先看目的地和路线。** 默认侧栏移除整机范围标签、大段说明和搜索框；目标域名在第一行，发起者、时间及有据可查的字节在第二行。整机 TCP／UDP 采样、搜索和无固定远端分组保留在设置页。

组件截图测得标题高36px、行高39px、域名字号12px、次行11px、路线标签高14px，349px 和280px均无横向溢出。独立标记不触发展开，键盘可展开、标记和加入解释草稿；展开使用现有高度动画，系统减少动态效果时停止。

最终规范修复将同样的样式移入现有 Collapsible、Badge 和 Button 的网络专用变体，明确处理未知路线，并删除7个已废弃翻译键。没有增加 lint 豁免；截图生成早于这次样式归属调整，修后只完成了代码和类型检查。

**代理地址来自对应请求。** 现有受管转发器记录使用的上游端点及 socket 字节；普通 Electron 请求记录目标域名和该请求的会话代理解析，详情明确说明尚未确认实际连接。多个 PAC 候选显示未知和候选表，缓存显示缓存，未报告字节保持未知。

记录复用同一个有界内存连接表，普通观察不能挤掉活动受管连接。浏览器复用原请求门禁和单一监听所有者，扩展卸载不移除观察器，重定向各段独立记录。完整 URL、查询参数、正文和凭据不会进入连接列表或 IPC。

**解释由用户发送。** “问问 AI 这是做什么的”将连接摘要追加到当前聊天草稿并保留已有文字；没有当前聊天时明确提示。没有自动发送、创建新聊天或改变代理规则。标记只属于当前面板视图。

## 3. 交付边界

普通会话的代理解析和受管转发的连接证据分别展示，前者不是 socket 上游探针。直连表示这一层未使用 HTTP／SOCKS 代理，不证明绕过系统 VPN；远端主机、独立程序和未接入的 Node 请求不宣称全覆盖。

本次按参考的结构、尺寸与交互还原，颜色和可访问性控件沿用 Tavro 主题。没有保存真实 Muyu 账号或流量画面，因此不提供整窗逐像素零差异的结论。

完整应用隐藏验收、基础组件调整后的 fixture 复验各遇到两次自动审批超时，命令均未启动，已停止重试。此前成功的 fixture 浏览器与服务均已关闭。后续复验需要本机进程和回环监听权限获准；当前证据不能证明修后完整应用的呈现。

同日后续环境检测收尾已完成包含本轮网络修改的统一e2e模式构建，耗时18.84秒；没有签名、安装或替换旧包，也没有重试此前被拦截的网络侧栏完整应用验收。当前安装版不作为本轮修改的验证证据。[后续构建回执](assets/2026-12-01-agent-environment/verification/desktop-build.result.json) · [权限执行记录](assets/2026-12-01-network-muyu-routing/validation-environment.json) · [修后 fixture 状态](assets/2026-12-01-network-muyu-routing/renderer-checks.json)

## 4. 证据

定向测试7项通过，覆盖凭据清理、重定向与迟到结果隔离、缓存、观察上限和受管连接保护；后端测试进程硬超时60秒。[最终测试回执](assets/2026-12-01-network-muyu-routing/verification/network-invariants-final.result.json) · [命令输出](assets/2026-12-01-network-muyu-routing/verification/network-invariants-final.txt)

无窗口 Electron 用回环 HTTP 服务器验证真实直连、应用代理、浏览器代理及重定向、扩展生命周期释放、Claude 受管代理，共6条记录且无重复。代理端点一致，受管字节来自 socket，普通字节为空，服务器与隔离资料已清理。[真实请求结果](assets/2026-12-01-network-muyu-routing/network-runtime.json) · [运行回执](assets/2026-12-01-network-muyu-routing/verification/electron-network-runtime-final.result.json) · [清理](assets/2026-12-01-network-muyu-routing/network-runtime-cleanup.json)

基础组件样式归属调整前，生产组件 fixture 生成20张浅深色截图，并在349px／280px验证尺寸、长域名、代理详情、缓存、候选、键盘、标记、保留草稿和减少动态效果。首次冷启动的资源404保留在回执，后续截图没有页面错误，独立验证页没有失败资源；浏览器及服务已关闭。[组件回执](assets/2026-12-01-network-muyu-routing/renderer-verification.json)

样式移入基础组件后，9个 TypeScript 文件的普通 lint、类型感知 lint、设计系统规则及 Web 类型检查通过，11个源码文件与验证脚本格式通过。修后截图没有执行，不把上述旧截图表述为新的渲染验证。[最终前端检查及未执行原因](assets/2026-12-01-network-muyu-routing/renderer-checks.json)

下面使用合成数据，证明样式归属调整前正式组件的排版和交互；真实网络出口由前述 Electron 请求证据证明。

![349px 深色网络列表](assets/2026-12-01-network-muyu-routing/right-sidebar__network__NetworkPanel--sidebar349.dark.png)

![280px 浅色代理详情](assets/2026-12-01-network-muyu-routing/right-sidebar__network__NetworkPanel--proxy280.light.png)

最终门禁限定27个文件，42项中25项通过、17项失败，门禁耗时75.9秒，外层记录103.534秒且未超时。格式、Oxlint、变更代码质量、关联单测和导入边界通过；先前24项新增类型规则／设计系统问题已消除，废弃网络翻译键不再报错。[门禁回执](assets/2026-12-01-network-muyu-routing/scoped-gate-result.json) · [完整输出](assets/2026-12-01-network-muyu-routing/scoped-gate-output.txt) · [命令与超时记录](assets/2026-12-01-network-muyu-routing/verification/final-scoped-gate.result.json)

17项失败均在修复前出现，最终诊断未点名本轮27个文件。问题包括更新器3处类型错误、Orca／Tavro迁移及阻塞调用基线、RPC生成目录、其他本地化内容、测试runner登记和其他工具页React Compiler；门禁仍记为失败。真实Git索引保持原SHA256，临时验证仓库已删除。[失败归属与前后对照](assets/2026-12-01-network-muyu-routing/scoped-gate-analysis.json)

## 5. 自行复核

在本仓库已安装依赖及 Node24／pnpm12.18.0 环境运行以下命令。Electron 和 Chromium 需要本机进程及回环监听权限；脚本会清理自身临时配置、浏览器和服务，不操作日常应用窗口。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export TAVRO_BACKGROUND_LAUNCH=1
python3 docs/reports/assets/2026-12-01-network-muyu-routing/run-check.py --name network-invariants --timeout 60 -- pnpm test src/main/network/managed/network-request-observer.test.ts src/main/network/managed/network-protection.test.ts --maxWorkers=2
python3 docs/reports/assets/2026-12-01-network-muyu-routing/run-check.py --name network-runtime --timeout 60 -- node docs/reports/assets/2026-12-01-network-muyu-routing/run-network-runtime.mjs
timeout 900 node docs/reports/assets/2026-12-01-network-muyu-routing/verify-network-panel.mjs
python3 docs/reports/assets/2026-12-01-network-muyu-routing/run-check.py --name final-scoped-gate --timeout 940 -- node docs/reports/assets/2026-12-01-network-muyu-routing/scoped-gate.mjs
```

## 6. 参考

需求、实施和源码登记彼此关联；下列27文件补丁以本轮保存的基线为准，保留已有工作，没有提交或推送。该文档基线早于相邻的聊天翻译HTTP401记录，因此补丁中包含那段既有文字；本次收尾只修改网络段和本报告，不将相邻文字计入网络实现。

- [R97 需求](../requirements.md#r97-network-muyu-routing-20261201)、[OT 完成记录](../milestones/OT-desktop.md#network-muyu-routing-20261201)、[源码来源](../source-provenance.md#network-muyu-routing-20261201)。
- [本次参考观测](assets/2026-12-01-network-muyu-routing/reference-observations.json)、[此前 Muyu 方案](2026-11-29-network-muyu-design.md)、[架构](../architecture.md)。
- [修改清单](assets/2026-12-01-network-muyu-routing/source-files.json)、[源码补丁](assets/2026-12-01-network-muyu-routing/source-changes.diff)。

当前分支为 `desktop/scheduler-visuals`。没有新增依赖、其他工作树、代理服务或发送真实模型消息。

后续[环境检测任务](2026-12-01-agent-environment.md)复用这套网络路线，新增只读路线解析，涉及同一HTTP接口、Electron client和network service。这里保留网络任务结束时的源码指纹和截图，不把后续代码变化算入旧截图证明范围；最新相关差异见环境任务补丁。
