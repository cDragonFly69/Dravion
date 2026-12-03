# Codex 配置提示与 DeepSeek 未收到协作请求的排查

日期：2026-11-10。范围：用户两张截图中的配置提示和跨员工协作行为，关联 R61、R26。

## 结论

两件事原因已定位。配置提示来自 Codex 不支持的一项本机设置；DeepSeek 没有收到请求，是因为这条私聊走的是 Codex 本人直接处理路径，当前没有把自然语言协作要求接到跨员工调度。这份记录是排查结果，尚未修改产品逻辑。

## 已确认的原因

**配置项不受当前执行器支持。** 当前工程师使用 ChatGPT 安装包中的 `codex-cli 0.167.0-alpha.3.2`。对同一程序运行只读严格配置检查，准确指出 `~/.codex/config.toml` 第 3 行的 `disable_response_storage` 是未知字段。普通调用会忽略它并输出截图中的警告；本次诊断额外启用严格检查才以退出码 1 拒绝配置，不能把这个诊断退出码当作原调用的失败原因。

上一轮持久化进度中有两条完全相同的配置提示。`RelayEventCollector` 会接收原生诊断事件，`RelayWorkforceProgressLog` 的相邻重复过滤排除了 tool 类事件，因此相同的工具诊断可以重复显示。没有保留该轮完整原始事件序列，不能断言这两条一定分别来自开始和结束事件。

**自然语言没有创建另一位员工的调用。** 10:54:34（北京时间）发送的私聊没有显式 @，记录为 `asTask=false`、`directExecution=true`，只关联 Codex 的一个 assignment。11:17 的只读核对时该调用仍在运行，同一消息之后新增 DeepSeek assignment 为 0；DeepSeek 的启用状态为 true。这是没有派发，不是已经派到 DeepSeek 后等待启动。

`sendDirect` 目前只解析明确的 `@员工名`／`@员工 ID`；没有 @ 就投递给当前员工。普通私聊给 Codex 的宿主说明禁止新建、转派 Dravion 任务，只允许在授权范围内用 Codex 原生子 agent。调用还会拒绝普通私聊返回的任务派发标记，避免把普通聊天自动升级成项目任务。

当前 `dravion_capabilities` 只暴露 `list`、`describe`，读取技能、脚本及结果格式说明；没有员工委派和结果接回工具。Codex 原生子 agent 的入口也没有接到 Dravion 的 DeepSeek 员工对象。因此模型即使理解“一起执行”，也无法通过现有工具把本轮工作交给这位员工。

## 现有入口与功能缺口

现有“作为任务”入口会启用任务派发说明和员工名单，支持在 members 中指定执行员工；这是创建正式项目任务的路径。普通消息显式 @ 两位员工则逐一投递同一条原消息，并不自动拆分职责或由 Codex 汇总，不能把它等同于协作调度。

要满足“在当前聊天里让 Codex 和 DeepSeek 一起完成”的期望，需要增加受本轮授权约束的员工协作入口，通过原宿主创建委派、返回状态和结果，并处理并发、项目占用、权限与取消。仅改提示词、把所有普通消息自动变成任务，或忽略当前边界，都不能完整解决这个缺口。本轮用户要求解释原因，没有发送协作消息、修改配置或重启正在执行的应用。

## 证据与边界

永久证据只包含运行时版本、未知配置键、消息时间、调用模式及计数，不保存用户正文、配置全文、凭据或数据库。见 [诊断摘要](assets/2026-11-10-codex-delegation-diagnosis/diagnostic.json)。

源码依据包括 [私聊路由及宿主调用](../../platforms/desktop/Sources/RelayCore/Workforce/WorkforceHost.swift)、[@ 解析](../../platforms/desktop/Sources/RelayCore/Workforce/RelayMention.swift)、[Codex 普通会话说明](../../platforms/desktop/Sources/RelayCore/CodexNativeTools.swift)、[能力工具](../../platforms/desktop/Sources/RelayCore/CapabilityDiscovery.swift)、[进度记录](../../platforms/desktop/Sources/RelayCore/Workforce/WorkforceProgress.swift) 和 [正式任务派发](../../platforms/desktop/Sources/RelayCore/Workforce/TaskDispatch.swift)。既有需求见 [R61 与原生子 agent 接入说明](../requirements.md)。

本轮没有改产品源码，因此没有重跑测试、构建或安装。官方文档检索未返回可用正文，直接读取配置参考页遇到证书验证失败；配置结论依据本机实际执行器诊断，不将联网失败解释成官方文档已验证。

## 怎么自己复核

下面命令只验证当前 Codex 配置并输出诊断，不启动 App Server、不调用模型。前提是该安装包路径仍存在，版本或配置变化后结果可能不同。

```sh
/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex \
  --disable apps --disable plugins app-server \
  --strict-config --print-startup-config
```

本次输出的关键字段是 `unknown configuration field disable_response_storage`，位置为 `config.toml:3:1`。调度证据是当次读取的快照，不将其解释为后续调用状态永远不变。阶段索引见 [D 排查记录](../milestones/D-desktop-client.md)。
