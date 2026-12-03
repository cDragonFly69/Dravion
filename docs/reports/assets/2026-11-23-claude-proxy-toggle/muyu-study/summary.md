# Muyu 代理与 Claude 启动链研究

本轮实际运行 REA 6.8.0 与 CraftAnything 0.6.1，静态检查本机 Muyu 2.0.4。结论是：Muyu 默认开启网络接管，通过统一代理环境向 Claude 提供代理；被检查的代理构建和启动函数没有把 `ANTHROPIC_BASE_URL` 改成代理地址。

## 默认值与模式

界面与主进程均使用 `muyuNetworkTakeover !== false`，因此未配置时默认开启。界面开关通过已有设置更新接口保存状态。

它没有在此链中使用“系统／手动／禁用”三态枚举。手动地址为空时自动寻找系统代理、本地常见代理端口、隧道；关闭网络接管仅允许在没有代理时直连，已有代理仍会使用。Dravion 若要求关闭后完全清除代理环境，需要明确实现自己的关闭语义。

## 子进程与 Claude

启动环境选择器优先使用已启动的本地网络监控代理，再使用手动代理，最后使用已发现的系统或本地代理。该本地监控器是 HTTP/CONNECT 代理；它注册代理 URL，而不是把 Anthropic API 基址当作传输代理。

环境 helper 写入 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY` 及三项小写变量，并显式写入 `NO_PROXY`、`no_proxy`。未配置绕过规则时后两项为空，防止 shell 的旧绕过规则继续生效。公共终端启动函数 `JPn` 将该结果覆盖到已有环境，函数内包含 Claude 分支。

检查的 Claude shell、chat entrypoint 和 background isolation 文件没有代理变量或 `ANTHROPIC_BASE_URL` 覆盖字面量。主 bundle 另有账号自定义 `baseUrl` 写入 Claude `settings.json` 的路径；它与上述代理环境路径分开。

## 实际证据与边界

ASAR SHA-256 为 `be23deb049896032478db6193c6ce2f6a3546d2c187754fe5f83d5bf5559c39d`。本轮完成 1 次 REA 检查、15 次 Craft 静态映射和 3 次按范围提取，共 19 个成功命令；分阶段提取用于追踪新发现的依赖。

永久证据保存在同目录，读者无需访问构建目录即可查看结论和位置。

- `analysis-runs.json`：版本、命令、退出码、耗时、输入与输出哈希。
- `findings.json`：13 条结论、对应函数位置、短摘录、工具覆盖范围与限制。
- `verification.json`：12 项静态复现断言；不是运行时网络验证。
- `run-study.py` 与 `summarize-study.py`：可复现检查入口。

未启动 Muyu，未读取账号凭据、聊天数据或用户设置，未调用远程模型。派生源码和完整图谱仅保存在独立构建目录，未复制进产品或本报告。静态工具看不到动态生成的代码；本研究不能替代 Dravion 所用 Claude CLI 的代理实际连接验证。

## 复现

在仓库根目录执行以下命令，会从本机安装包重新运行工具并生成同目录证据。

```sh
python3 docs/reports/assets/2026-11-23-claude-proxy-toggle/muyu-study/run-study.py --repository "$PWD"
python3 docs/reports/assets/2026-11-23-claude-proxy-toggle/muyu-study/summarize-study.py --repository "$PWD"
```
