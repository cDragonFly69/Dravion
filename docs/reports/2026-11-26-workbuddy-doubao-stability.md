# WorkBuddy 额度与豆包连接稳定性

## 1. 当前结论

修复已安装到客户端，WorkBuddy 真实额度读取、WorkBuddy 与豆包的真实消息往返均已通过。本轮验证覆盖正常收发，以及自动测试中的异常恢复和防重复发送。

## 2. 已完成

WorkBuddy 额度失败后不再被正常读数的五分钟缓存挡住。自动刷新从 30 秒开始退避，连续失败最长五分钟；手动刷新可立即重试。并发的身份检查不会吞掉联网刷新，失败继续保留旧读数并明确标记。

额度错误现在区分断连、超时、限流、服务不可用与接口拒绝，并显示安全的 HTTP 状态码。收到完整额度响应后服务关闭连接，不会丢弃已经排队的结果；认证、帧大小和账号切换校验保留。

WorkBuddy 5.11.3 实际使用 `codebuddy --serve`，旧发现逻辑只匹配 `--prewarm`，因此应用已经运行仍显示后台未就绪。本轮兼容两种启动参数；仍通过同一应用的鉴权回环 Gateway 发送，不切到前台操作。真实测试消息在 6.525 秒返回完全匹配的结果。

豆包桥明确区分发送前失败和按下发送后的未知结果。发送后的窗口消失、锁屏、取消或返回格式错误会保留未确认调用；不会自动重发。读取回复时核对本次已确认的用户消息，并要求连续两次空闲读数一致，避免提前截断或接错回复。

用户准备好测试对话后，豆包于 2026 年 11 月 26 日 09:08（北京时间）完成真实往返：发送一条合成测试消息，6.145 秒收到完全匹配的回复。测试经过正式安装包中的辅助功能桥和产品执行入口，临时 Dravion 数据已清理。

旧真实发送检查入口缺少员工注册，会被正确的停用检查拦截。现在只在隔离测试目录登记测试连接和员工，再经过原执行入口验证，没有放宽产品检查。

## 3. 尚未完成

本轮初次读取 WorkBuddy 额度已返回成功，无法复现用户此前那次泛化错误的具体上游状态。本轮修复有可复现测试的恢复缺陷并补充错误分类，未将推测写成那次失败的确定原因。

额外开启工作区夹具运行长任务检查时，轨迹读取遇到状态变化并返回 409；常规原生长任务专项通过。此问题属于既有轨迹刷新链路，本轮未修改，保留[冲突诊断](assets/2026-11-26-workbuddy-doubao-stability/packaged-long-task-workspace/failure-diagnostics.json)。不把常规模式通过当作工作区模式已修复；用户无需改变账号或重发消息。

## 4. 证据

自动测试证明协议、状态与异常路径；真实探测和发送结果另行记录，两类证据不混用。报告和证据均在仓库内，不包含账号身份、余额、凭据或真实聊天正文。

豆包此前因 `E_SCREEN_LOCKED` 未能验收；用户解锁并准备测试对话后已通过。继续测试时，沙箱内只读探测返回 `E_ACCESSIBILITY_REQUIRED`，经授权在沙箱外运行同一桥后确认权限正常，随后完成真实收发。历史阻塞记录保留，没有重置系统权限、覆盖草稿或重复发送。

| 验证 | 结果与证据 |
| --- | --- |
| WorkBuddy 额度、协议、桌面投影 | [50 项通过](assets/2026-11-26-workbuddy-doubao-stability/quota-tests.txt) |
| WorkBuddy／豆包原生连接器 | [40 项测试通过](assets/2026-11-26-workbuddy-doubao-stability/native-tests.txt)，部分测试包含多组参数 |
| 额度界面组件 | [10 项通过](assets/2026-11-26-workbuddy-doubao-stability/quota-renderer-tests.txt) |
| 整仓边界、许可、类型、测试 | [通过](assets/2026-11-26-workbuddy-doubao-stability/verify.json)，1,986 项通过、10 项跳过；[详细输出](assets/2026-11-26-workbuddy-doubao-stability/verify.txt) |
| 桌面类型与生产构建 | [类型检查](assets/2026-11-26-workbuddy-doubao-stability/typecheck.txt)、[生产构建](assets/2026-11-26-workbuddy-doubao-stability/build.txt)通过 |
| 真实 WorkBuddy 额度 | [连续三次成功](assets/2026-11-26-workbuddy-doubao-stability/workbuddy-live-quota.json)，各识别一个账号，耗时 382／307／314 毫秒 |
| 真实 WorkBuddy 后台连接 | [未发送消息的探测通过](assets/2026-11-26-workbuddy-doubao-stability/workbuddy-live-probe.json) |
| 真实 WorkBuddy 发送与回复 | [独立测试会话往返通过](assets/2026-11-26-workbuddy-doubao-stability/workbuddy-live-roundtrip.json)，只要求回复合成测试文本，不要求执行工具 |
| 豆包桥解析器 | [角色、忙碌状态、发送确认与会话选择自检通过](assets/2026-11-26-workbuddy-doubao-stability/doubao-parser.txt) |
| 真实豆包首次只读探测 | [辅助功能已授权，锁屏阻止读取](assets/2026-11-26-workbuddy-doubao-stability/doubao-live-probe.json)，保留历史阻塞记录 |
| 真实豆包发送与回复 | [用户准备的测试对话往返通过](assets/2026-11-26-workbuddy-doubao-stability/doubao-live-roundtrip.json)，一条合成消息，6.145 秒精确匹配，临时数据已清理 |
| 签名安装包 | [构建通过](assets/2026-11-26-workbuddy-doubao-stability/package/build.json)，版本 20261126024559，4,335 个构建输入前后一致 |
| 包内回归 | [五组专项通过](assets/2026-11-26-workbuddy-doubao-stability/release-gates.json)：工作区、输入区、常规长任务、账号页和统一设置；均为隔离夹具，无模型调用 |
| 正式安装 | [安装回执通过](assets/2026-11-26-workbuddy-doubao-stability/installation.json)，390 条消息、175 条分工以及配置、知识和附件摘要保持一致 |
| 安装后复核 | [账号页实际窗口通过](assets/2026-11-26-workbuddy-doubao-stability/installed-account-quota/result.json)，[最终检查](assets/2026-11-26-workbuddy-doubao-stability/final-review.json)确认安装摘要、源码一致及八轮测试清理 |

首次整仓检查遇到并行任务的字体来源登记缺失；该任务补齐登记后通过。保留[首次失败](assets/2026-11-26-workbuddy-doubao-stability/initial-verify.txt)与[旧发送检查入口失败](assets/2026-11-26-workbuddy-doubao-stability/workbuddy-live-roundtrip-before.json)，不把失败记录抹掉。

包内输入区检查首次未指定工作区夹具，测试按设计拒绝执行；补充 `DRAVION_WORKSPACE_FIXTURE=1` 后继续。原[失败记录](assets/2026-11-26-workbuddy-doubao-stability/packaged-composer-controls-initial/run.txt)保留。真实 WorkBuddy 测试的清理仅涉及本地隔离目录，不删除客户端历史。

安装的 ASAR SHA-256 为 `3a8d08e5c8105c8a98aca021b8aa10e04c5db9829e9a8e04853f648418bbb429`，原生宿主为 `b1beaa9b75276778b9cc9442c97e8900e6a1d820a72d17ab3cd10cf9c4577800`。旧应用正常退出后移到废纸篓备份，新应用与原生宿主正常运行，未保留调试启动参数。七轮包内测试的进程、端口和临时目录已[核实清理](assets/2026-11-26-workbuddy-doubao-stability/packaged-cleanup.json)。

## 5. 自行复核

在仓库根目录运行以下命令。真实额度检查需要当前用户已登录并打开 WorkBuddy；它只读额度，采用内存存储，不发送聊天消息。

```sh
node --import tsx apps/desktop-client/scripts/check-workbuddy-quota.mts --attempts 3
npm test --workspace @dravion/desktop-client -- test/workbuddy-quota.test.ts test/workbuddy-ipc.test.ts test/workbuddy-desktop.test.ts
python3 platforms/desktop/Scripts/test.py --locked --filter 'WorkBuddyGatewayTests|WorkBuddyAppTests|DoubaoAppTests|doubao'
npm run verify
```

原生测试脚本先编译，再给单测进程组施加 60 秒硬超时。真实聊天检查入口仍是 `RelaySmoke workbuddy-send` 和 `RelaySmoke doubao-send`，必须使用独立临时目录；豆包只对用户准备的测试对话执行。

## 6. 参考

本轮细化 R29／R61／R82，沿用既有账户额度与客户端执行权威。来源及阶段记录分别在 [源码登记](../source-provenance.md)和[通用桌面完成记录](../milestones/U-universal-desktop.md)。

核心改动位于 `apps/desktop-client/host/workbuddy-ipc.ts`、`workbuddy-quota.ts`、`platforms/desktop/Sources/RelayCore/WorkBuddyGateway.swift`、`DoubaoApp.swift` 与 `platforms/desktop/Helpers/DoubaoBridge/main.swift`。未提交、推送或切换分支；保留其他会话的并行修改。
