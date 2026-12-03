# 首条消息等待与常用按钮优化

日期：2026-11-27。范围：R97，Claude／Codex 新会话准备与常用桌面控件。

## 1. 一句话结论

已缩短三处可复现的客户端等待，并放大常用图标的实际点击区域、补齐中文提示。源码和独立生产构建已完成；当前安装版尚未替换，真实模型的总回复速度不在本次离线测量结论内。

## 2. 做完了什么

**首条消息准备。** Claude 和 Codex 的相邻启动检查共享成功的 CLI 版本结果，避免重复启动同一个程序执行版本查询。结果只保留五秒，按运行环境、目录、可执行文件及脚本身份隔离；更新程序或刷新配置会重新检查，失败不缓存，有独立取消／超时要求的调用不合并。

Codex 打开会话时，技能写入目录准备已经读过配置。旧版启动回执缺少服务档位时，现复用该次配置，移除第二次串行读取；读取失败或格式不符仍重试。现代回执原本只有一次读取，这一项不会让它再次提速。

**文字立即可见。** 第一段文字到达后直接显示，避免短中文或未完成英文单词额外等待。后续文字仍按原来的节流与动效显示，没有修改模型、推理等级或用户的服务档位。

**按钮更易操作。** 左侧导航按钮与图标由 28／16 像素调整为 36／18 像素；聊天标题工具和前进后退为 32 像素；附件、听写、发送／停止和聊天更多入口为 36 像素。窄窗仍通过更多菜单收纳控件，悬停显示中文用途，键盘焦点保持可见。

**消息仍由原生 CLI 执行。** Claude 通过 Agent SDK 驱动本机解析出的 Claude Code executable；Codex 使用本机 `codex app-server` 的标准输入／输出 JSON RPC。默认优先用户安装的 CLI，其次是已安装的托管副本；活动会话复用原进程。远程会话在对应主机执行。

旧 Dravion 对插件与 MCP 的加载限制更严格，Orca 会继承原生配置。这是链路差异，但尚无证据把用户的全部秒级等待归因于某个插件，因此本轮保留这些配置与权限校验。

## 3. 验证边界

未执行真实模型服务的端到端前后对比，也未替换正在使用的安装版。受控 RPC、假 CLI 回复和本地版本探测只证明相应客户端环节；网络、模型思考、插件初始化和供应商负载仍会影响总响应时间。

最终增量门禁 42 项中 37 项通过。剩余五类全树问题在本轮修改前已存在，涉及同步文件操作、阻塞调用、重复计时器与 React 编译；本轮代码质量、设计规则、类型、格式和测试检查通过，未提高基线掩盖失败。

最后一轮深色窄窗与键盘交互检查尚未完成。此前真实窗口已通过按钮尺寸、中文提示、发送和停止；拆分后的测试误把空白窗格选择器当作第二个聊天，断言失败。修正测试预期后，隐藏 Electron 的重跑被自动审批连续两次超时拦截，尚待用户确认；不能把该轮记为全部通过。

## 4. 证据

性能数据采用明确的测量边界。配置读取用每次固定 120 毫秒的 RPC 替身；显示等待使用原来的流式文字状态机，两者都没有请求真实模型。

| 测量环节 | 修改前 | 修改后 |
| --- | --- | --- |
| Codex 旧回执配置准备 | 两次读取，244 毫秒 | 一次读取，124 毫秒 |
| Codex 现代回执配置准备 | 一次读取，120 毫秒 | 一次读取，121 毫秒 |
| 首块中文“你”可见等待 | 350 毫秒 | 0 毫秒 |
| 连续三次相同 CLI 版本查询 | 启动三个进程 | 启动一个进程 |

本机 Claude 2.1.332、Codex 0.172.0 均验证了顺序与并发查询复用，显式刷新后恢复探测。首次启动本身有冷热波动，因此不使用两组首轮耗时宣称整体提速比例。[配置与文字前测](assets/2026-11-27-chat-startup-and-controls/performance/core-before.json) · [后测](assets/2026-11-27-chat-startup-and-controls/performance/core-after.json) · [CLI 前测](assets/2026-11-27-chat-startup-and-controls/performance/version-before.json) · [后测](assets/2026-11-27-chat-startup-and-controls/performance/version-after.json)

`npm run verify` 通过四个桌面类型项目、导入边界与 167 文件／932 项用例。后端测试分九批，每进程硬超时 60 秒，最长一批 25.238 秒；性能契约覆盖配置重用、重试、并发合并和失效边界。[完整验证](assets/2026-11-27-chat-startup-and-controls/verification/verify-result.json) · [性能契约](assets/2026-11-27-chat-startup-and-controls/verification/targeted-tests.txt) · [版本契约](assets/2026-11-27-chat-startup-and-controls/verification/version-verification.json)

生产构建使用独立输出目录，未覆盖并发任务的构建文件；隐藏 Electron 使用隔离 HOME、临时项目和假 CLI。界面截图证明布局与交互，不能作为真实模型速度的证据。[生产构建](assets/2026-11-27-chat-startup-and-controls/verification/build-production.txt)

1280×860 的真实生产窗口实测导航为 36×36、标题栏及聊天标题按钮为 32×32、附件／听写／发送／停止为 36×36。中文提示、聊天设置边缘点击、假 CLI 发送和停止均通过；测试 store 未暴露，窗口隐藏，应用退出且该轮 profile 已删除。假 CLI 内含 500 毫秒固定等待，记录的 885 毫秒首回执仅用于验证发送流程。[实测记录（部分通过）](assets/2026-11-27-chat-startup-and-controls/verification/electron-smoke-partial.json) · [未通过断言](assets/2026-11-27-chat-startup-and-controls/verification/electron-smoke-partial.txt)

![浅色宽窗口，临时项目与假 CLI 回复](assets/2026-11-27-chat-startup-and-controls/ui/light-wide-chat.png)

最终检查的完整日志与修改前证据保留在仓库。[门禁](assets/2026-11-27-chat-startup-and-controls/verification/check-changed.txt) · [设计检查差异](assets/2026-11-27-chat-startup-and-controls/verification/ui-design-comparison.json) · [本轮源码差异](assets/2026-11-27-chat-startup-and-controls/verification/source-changes.diff) · [源码指纹](assets/2026-11-27-chat-startup-and-controls/verification/source-changes.json)

五类既有门禁的 36 条超限记录与修改前逐字相同。30 个报错源码中，29 个字节不变；唯一与本轮重叠的模型选择按钮仅调整尺寸，前后仍是相同的 React 引用访问诊断。相关规则、锁文件和本轮起始基线均未改动。[既有问题复核](assets/2026-11-27-chat-startup-and-controls/verification/ratchet-baseline-review.json)

## 5. 怎么自己复核

在仓库根目录使用已安装的 Node 24.22.3 与项目依赖。完整验证需要允许本机回环端口；以下诊断只执行受控 RPC／文字状态机，不访问真实模型。

```sh
npm run verify
node --import tsx docs/reports/assets/2026-11-27-chat-startup-and-controls/performance/startup-probe.mts
```

本机版本探测脚本默认使用 `/opt/homebrew/bin/claude` 和 `/opt/homebrew/bin/codex`，只执行版本查询；复核前确认这两个程序路径符合本机安装。

```sh
node --import tsx docs/reports/assets/2026-11-27-chat-startup-and-controls/performance/version-probe.mts
```

## 6. 参考

对应 [R97 需求](../requirements.md#r97) 与 [OT 完成记录](../milestones/OT-desktop.md#chat-startup-controls-20261127)。消息调用链的前次核对见[菜单清理报告](2026-11-27-dravion-product-cleanup.md)。本轮没有引入新的上游源码，沿用仓内实现及原 Dravion 的尺寸参考。

分支保持 `desktop/scheduler-visuals`，未提交、推送或改动真实 Git 索引。报告只记录本轮改动，保留其他会话的 Code 工作台开发。
