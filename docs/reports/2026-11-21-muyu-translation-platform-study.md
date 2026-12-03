# Muyu 翻译后端与订阅机制核查

日期：2026-11-21。范围：U 阶段，关联 R29／R78／R82／R96；本轮是实现方式调查。

## 1. 一句话结论

本机 Muyu 的翻译由自有服务端统一提供，客户端按 Muyu 登录账号和 Pro 资格设计访问路径。选定的生产翻译路径没有要求用户部署本地模型，也没有在用户电脑上轮换多个厂商。服务端实际使用什么模型、是否轮换免费额度、是否自行部署模型，均不能从本轮客户端证据确认。

## 2. 做完了什么

本轮重新实际执行 REA 6.8.0 一次、Craft Anything 0.6.1 八次，核对 Muyu 2.0.1 的安装包、主进程、预加载、输入框、回复、翻译类型、保护逻辑、语言检测及服务地址模块。安装包与前次调查摘要一致，工具调用不是引用旧记录冒充本次执行。

**统一服务入口。** 主进程的翻译处理器固定调用 `POST https://muyu.pansent.site/api/v1/translations`。通用传输层为请求附加 Muyu 账号 Bearer token、请求标识和应用版本；默认站点地址可以由 MUYU_SERVER_URL 覆盖。翻译正文包含 text、source、target、purpose、context，没有指定厂商、模型或用户自填的模型 API key。

**账号与订阅。** 没有账号 token 时，选定的远程请求在发送前报 signed_out。客户端另外处理 subscription_required、account_banned 和 too_many_requests；subscription_required 对应需要 Muyu Pro 的提示。这证明它具备账号及订阅资格的客户端处理路径，不证明当前服务器的收费价格、赠送规则或真实执行结果。缓存命中可以直接返回，不能把登录检查描述为每次展示译文都会发生。

**自填 API 的实际状态。** 翻译设置类型仍保留 anthropic、openai-compatible、model、baseUrl 字段，但发行包的 buildInfo 返回 directTranslation=false，注册翻译处理器时固定选择 Muyu 服务实现。因此只看到这些字段，不能推断当前发行版已经提供可用的自填翻译 API 或多厂商轮换。

**交互与请求节省。** 中译英用于发送，英译中用于阅读回复，两者通过 purpose 区分。服务以 snapshot、done、error 事件返回；客户端共享进行中的相同请求并保存成功译文，成功缓存上限 4,000 条。缓存可以减少重复请求，但没有给出服务端免费额度或成本的证据。

## 3. 没做完什么

服务端模型名称、供应商、免费额度轮换、集中部署模型和真实成本仍未知，因为这些实现不在本次取得的客户端调用路径里。公开搜索和首页读取未获得可补充这些问题的一手内容；没有据此断言网站关闭。确认这些事项需要 Muyu 开发者公开的服务端实现或说明，继续扩大客户端字符串搜索不能替代该证据。

本轮没有执行 Muyu、读取用户账号或聊天、调用账号或翻译接口，也没有验证 Pro 账户的真实翻译质量。没有更改 Dravion 的翻译提供方、安装包或本地模型；本次研究不代表已批准部署新的付费平台。

## 4. 证据

[本轮命令与输出摘要](assets/2026-11-21-muyu-translation-platform-study/analysis-runs.json)保存九次实际工具调用、退出码、耗时、资源摘要及原始输出哈希。八个所选资源和安装包在检查结束时摘要一致。

[核查结果](assets/2026-11-21-muyu-translation-platform-study/findings.json)保留 REA／Craft 的证据标识、静态分析限制、关键函数位置及 17 项证据匹配检查。REA 证明容器身份与资源结构；Craft 提供选定文件的调用图，具体请求字段、开关及注册关系另以源文本核实。单文件 complete 不代表整个应用或远程服务已验收。

安装包 SHA-256 为 `35fa5b7ceeca97d33db2a62bae3adc6b264c5a648a31af81ccb57b6146e57244`。关键位置是 out/main/index.js 的 Ton、_I、csn，以及 out/main/chunks/browser-identity-mode-store-BmehZyH7.js 的服务地址和传输实现。没有将私有源码或完整工具派生源码写入永久证据，临时资源的删除清单见[清理回执](assets/2026-11-21-muyu-translation-platform-study/cleanup.json)。

## 6. 怎么自己复核

需要保留同版本的 /Applications/Muyu.app，并具备本轮记录的 REA、Craft 和仓库 Node 依赖。先用既有 study.py 对一个不存在的新工作目录运行分析，再对服务地址模块执行 analysis-runs.json 中的 Craft 命令；服务地址资源需要用 @electron/asar 的 extractFile 从同一安装包提取为 server-origin.js。

运行本轮的 [summarize-study.py](assets/2026-11-21-muyu-translation-platform-study/summarize-study.py)，传入 --app、--work、--evidence，可重新核实来源摘要、关键调用和注册关系。工作目录及证据目录应指向本次重新生成的内容，避免覆盖本轮回执；包版本或资源名称变化时不能直接套用旧定位。

## 7. 参考

原交互与本地模型交付见 [Muyu 风格翻译报告](2026-11-21-muyu-translation-service.md)。本轮完成记录见 [U 阶段](../milestones/U-universal-desktop.md#muyu-translation-platform-study-20261121)，对应需求与来源见 [需求](../requirements.md#local-translation-service-20261121)和[来源登记](../source-provenance.md#local-translation-service-20261121)。

调研记录留在 desktop/scheduler-visuals 分支，未提交或推送；共享工作区其他改动保留。
