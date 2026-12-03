# Codex 示例角色与视频链接工具

日期：2026-11-09（Asia/Shanghai）。范围：R18、R26、R61、R71。

## 1. 一句话结论

六个示例角色已接入源码，配置和权限回归通过。真实运行验收被账号并发限制挡住，尚不能确认角色已实际完成工作；日常安装版尚未更新。抖音链接的工具路径已按代码核对，本轮没有具体链接实测。

## 2. 做完了什么

**六个职责可供 Codex 选择。** 每次调用使用官方角色注册配置，CLI、App Server、新建和续接共用同一入口。六个名称来自官方文档示例；内置的 default、worker、explorer 仍由 Codex 提供。注册名使用 `dravion_` 前缀，不覆盖用户未加前缀的同名角色。

| 注册名 | 职责 |
| --- | --- |
| dravion_pr_explorer | 改动前调查代码和实际调用路径 |
| dravion_reviewer | 审查错误、安全、回归和测试缺口 |
| dravion_docs_researcher | 用已授权工具核对文档与版本 |
| dravion_code_mapper | 定位界面流程对应的前后端代码 |
| dravion_browser_debugger | 用当前页面工具复现问题并采集证据 |
| dravion_ui_fixer | 在已有授权范围内实施并验证界面修复 |

角色资源随 RelayCore 打包，缺失时明确停止调用。只注入六个独立角色键，不替换整个 agents 表，不改用户全局配置。资源只含名称、描述和职责说明，不指定模型、思考等级、服务商、沙箱、MCP 或并发数。

只读职责属于角色指令，**不是独立只读沙箱**；硬权限由父调用继承。没有新增跨子线程模型时段或预算检查，也没有额外文档 MCP、Chrome、控制台或网络抓包能力。子 agent 的创建仍受用户和项目的委派要求约束，注册角色不会自动启动六个并发调用。

**Bot 收到抖音链接时使用现有页面工具。** 宿主只从本轮原始消息提取首个 HTTP(S) 链接，打开隔离的内置 WebKit 页面，再给本次 Codex 调用发放可撤销的只读 MCP。以下是代码要求和允许使用的路径，不保证模型每次按完全相同顺序调用。

| 工具 | 实际用途 |
| --- | --- |
| dravion_browser.snapshot | 读取原页面文字和元素引用，识别可读内容或登录障碍 |
| dravion_browser.media | 读取视频引用、时长、加载状态及页面已加载的字幕 |
| dravion_browser.video_frame(ref, seconds) | 按时间点读取实际解码画面，返回图片和实际时间 |
| dravion_browser.screenshot | 需要时查看当前可见页面画面 |
| video-download 自动化 | 用户需要下载时调用现有 yt-dlp 脚本，保存到指定目录 |

读一个视频不必启动子 agent，主 Codex 可以直接使用这些工具；需要并且获准委派时可选择 browser_debugger。其他五个角色面向代码或文档工作，不因收到视频链接而自动运行。下载与分析相互独立，下载失败不能冒充已读视频。

隔离页面不继承日常 Chrome 登录状态。遇到登录或验证码障碍应如实报告，由用户在该页面处理；只读入口不允许模型导航、点击或输入，也不允许另开浏览器绕过。取帧会短暂静音播放以加载分片，必须拿到解码证据，失败就报告失败。

当前没有自动音频转写。字幕可能不存在或不完整，画面采样也不代表完整看完；结果应说明读到的字幕范围和画面时间点。自动提取链接只接在 Bot；普通员工私聊、群聊与任务聊天复用其已打开的对应页面，不会仅凭消息中的链接自动开页。

## 3. 没做完什么

真实 CLI 验收使用当前生产入口和临时项目，请求指定 pr_explorer 读取随机标记。服务持续返回 `Concurrency limit exceeded for user, please retry later`，并出现一次响应体解码错误；420 秒验收上限到达后进程已停止，没有子结果。需要账号有空闲并发后重跑，本轮没有更换模型、账号或干预其他调用。

默认原生全量仍有 7 项调度等待或本地 HTTP 超时，尚未定位根因。定向与仓库级通过不能替代全量通过；没有删除失败测试或放宽超时。共享桌面服务、六个角色逐一执行、App Server 真实模型和角色调用浏览器尚未完成端到端验收。

本轮未提供具体抖音链接，因此没有声称站点读取成功。没有修改界面、安装、重启、提交、切分支、推送或部署；现有用户改动保留。日常安装版需要在用户允许更新后才能包含本次源码。

## 4. 证据

构建、62 项定向测试和根仓库 231 项测试通过。定向覆盖新建／续接、六份角色资源、模型与权限不覆盖、资源缺失拒绝、无关 MCP 禁用、子进程退出和浏览器租约。官方两套本机版本的配置预检接受六个注册项，但该预检不调用模型。

完整命令、首次失败原因、全量失败清单见 [验证记录](assets/2026-11-09-codex-example-agents/validation.md) 和 [测试摘要](assets/2026-11-09-codex-example-agents/test-summary.txt)。[角色配置证据](assets/2026-11-09-codex-example-agents/role-config.json) 保存名称、字段、来源与校验和；[真实验收结果](assets/2026-11-09-codex-example-agents/native-role-result.json) 保留失败状态，未复制会话内容或凭据。

## 5. 用户怎么自己复核

本机需要 Xcode、已解析的 Swift 依赖与 Node.js。普通验证不需要模型；真实验收需要 Codex 登录、可用模型和空闲并发，会消耗账号额度。真实验收目录必须是新的目录，最后一个参数为明确指定的注册角色名。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py
.build/debug/RelaySmoke codex-native-tools /private/tmp/dravion-role-check-new .sidecars cli gpt-6-astra /Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex dravion_pr_explorer
cd /Users/dragonfly/codeproject/Dravion
npm run verify
```

验收会核对真实子线程的 agentRole、随机文件内容、MCP 读取、文件修改和原会话续接；不以模型的一句成功声明判定通过。调用完成后的结果文件为临时目录中的 `native-tools-result.json`。

## 6. 参考

完成记录见 [D 桌面端](../milestones/D-desktop-client.md)，需求与来源见 [需求表](../requirements.md) 和 [来源登记](../source-provenance.md)。官方文档及固定版本源码的核对口径记录在来源登记中。

源码为 `platforms/desktop/Sources/RelayCore/CodexNativeTools.swift`、`Providers.swift`、`Resources/CodexAgents/`；视频路径为 `Workforce/WorkforceHost.swift`、`Browser/BrowserTools.swift` 与 `platforms/desktop/Sources/Relay/Browser/`。配置接入沿用 ADR-026，浏览器权限沿用 ADR-045。
