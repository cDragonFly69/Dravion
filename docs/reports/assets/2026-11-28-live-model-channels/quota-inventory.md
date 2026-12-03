# 本轮额度库存工具

工具已完成本地预检、模拟 HTTP 验证和无凭据 TLS 传输验证。最初预检中的 32 个 Claude／Codex 来源全部保持 `unknown`，不能据此判断它们没有额度；实时额度以主线程后续查询结果为准。

## 已确认的读取范围

默认读取本机 `~/.cc-switch/cc-switch.db`，使用 SQLite `mode=ro` 和 `query_only`，不会切换 CC Switch 当前来源。读取到的凭据和查询模板只在进程内使用，不输出完整配置、原始提供商 ID、请求地址、服务器消息或响应正文。

本机预检得到 5 条 DeepSeek 钱包、1 条 GLM 套餐、2 条可静态识别的 Sub2API 查询。另有 2 条官方订阅交给 Electron 原生认证流程，22 条没有启用额度查询，继续保持未知。

输出使用与产品完全相同的 `ccs-` 加 SHA256(JSON.stringify([app, id])) 路由 ID，便于与真实发送结果合并。提供商名称采用安全投影；查询密钥与模型路由密钥不同的记录保持未知。

额度输出仅保留分类、合法单位及查询状态等必要元数据。精确余额、总额度、已用额度及使用百分比只在进程内判断，钱包、套餐及嵌套限额均不写入这些数字。

## 执行方式

需要 Python 3.11 或更新版本。正常使用 Python 默认 CA；若默认信任库为空且没有显式 `SSL_CERT_FILE`／`SSL_CERT_DIR` 配置，则复用已安装的 certifi，结果明确记录信任库来源。不会安装依赖或修改系统配置。默认模式不联网，`--query` 才查询已识别的余额接口；输出文件已存在时拒绝覆盖。

```sh
python3 docs/reports/assets/2026-11-28-live-model-channels/ccs-quota-inventory.py --self-test

python3 docs/reports/assets/2026-11-28-live-model-channels/ccs-quota-inventory.py \
  --output docs/reports/assets/2026-11-28-live-model-channels/quota-preflight-next.json

python3 docs/reports/assets/2026-11-28-live-model-channels/ccs-quota-inventory.py \
  --query --timeout 10 \
  --output docs/reports/assets/2026-11-28-live-model-channels/quota-live.json
```

`--db <路径>` 可指定隔离环境中的只读数据库路径。查询使用直接 HTTPS 连接，不继承环境代理；网络失败只返回错误类别，不改变余额含义。

## 结果含义

`positive` 表示本次成功读取到正余额或尚有余量的额度窗口。`zero` 仅来自明确的零余额或耗尽窗口。缺字段、无支持接口、身份不匹配、拒绝、429、超时和解析失败均为 `unknown`。套餐与钱包分别保留，模型授权仍须由实际发送验证。

DeepSeek 读取 `/user/balance`。GLM 读取套餐和钱包两个固定接口。Sub2API 只接受已配置模板中静态识别的 GET `/v1/usage`，由原生解析器处理响应；不会执行 JavaScript。相同接口和凭据仅在内存中合并查询。

所有查询必须与模型路由的 HTTPS origin 精确一致，拒绝重定向、用户信息、查询参数和跨域 billing 覆盖。当前仅识别 `api.deepseek.com`、`open.bigmodel.cn`、`api.z.ai` 的固定官方接口及原来源的 Sub2API 接口；其他 billing 子域保持未知，不自动扩大凭据发送范围。

## 本地验证与来源

`quota-local-verification.json` 记录最初 12 组安全与分类检查通过。HTTP 验证使用进程内模拟响应，覆盖合法 JSON、401、302、错误正文及超长正文，没有访问外部网络。`quota-preflight.json` 是实际数据库的脱敏预检结果。

主线程首次远端查询得到的 `quota-live.json` 全部为传输错误。本机检查确认 Python 默认 CA 数量为 0，默认 CA 文件和目录不存在。已安装 certifi 可加载 119 个 CA；修复保留证书与主机名校验，并将 TLS 证书、TLS 握手、DNS、超时等错误分别记录，错误消息及 URL 不进入输出。

`quota-tls-local-verification.json` 记录增加后的 15 组检查通过，包括显式信任库配置不得被替换。`quota-tls-transport-probe.json` 记录两次不附凭据的同接口 GET：旧传输 61 毫秒返回证书错误（校验代码 19），修复版 135 毫秒收到 HTTP 401；后者确认 TLS 已通过，不能用来判断账户余额。重新执行真实余额查询应写入新文件，保留首次失败证据。

`quota-summary-local-verification.json` 记录第 16 组检查，确认钱包、DeepSeek、Sub2API、GLM 及库存汇总的输出均不含精确余额和用量字段；该验证只使用模拟数据。

实现根据固定历史提交 `c276d0b22a8afa28490083d9a300300216298abc` 的 `platforms/desktop/Sources/Relay/APIUse/Providers/CCSwitch/CCSwitchBalances.swift`、`ZaiUsageService.swift`、`Sub2APIUsageService.swift` 的接口和字段约定编写；相关上游标明 Apache-2.0。路由 ID 与名称规则来自当前 `src/main/cc-switch/cc-switch-provider.ts`。

旧版 `last-readings.json` 和 `ccswitch-balance-history.json` 默认位于 `~/Library/Application Support/RelayNative/APIUse/`，桌面桥也可注入工作区下的 `APIUse/`。这些缓存可包含账户标识，恢复时必定标为过期，不能作为本次实时正余额依据；本轮未读取缓存内容。
