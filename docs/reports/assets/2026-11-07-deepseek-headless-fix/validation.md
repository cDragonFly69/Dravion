# DeepSeek headless 修复验证

日期为 2026-11-07。所有模型测试使用独立临时数据，未重发用户的实际 Bot 对话。

## 配置与真实调用

截图中的错误由 `RelayProviders.preflight` 在发出模型请求前产生。原员工模型为 `deepseek/deepseek-flash`，服务商声明在 desktop profile；安装版 `dsh --profile headless --dump-config` 显示 headless 的 `llm-pi-ai` 没有该服务商。补齐后再次组合配置，确认模型列表和 desktop 中已选服务商一致，原有并发限制均保留为 2。

只追加该服务商的模型声明和 `apiKeyEnv: DEEPSEEK_API_KEY` 引用；凭据继续由 DSH 读取。本机备份及前后哈希见 [配置检查](configuration-check.json)，仓库不保存真实配置和凭据。

用干净的访达式环境运行现有 `RelaySmoke assistant`，经真实 `RelayWorkforceHost` 和 `RelayProviders` 调用同一个模型，得到真实回复；没有项目、开发任务或个人记忆写入。结果见 [真实回复](live-assistant.txt)。这验证了当前服务商的 Bot 调用，不代表所有 DSH 服务商均已验收。

首次尝试原有 `RelaySmoke client` 在发起请求前报 `EMPLOYEE_DISABLED`，原因是该旧探针未将测试员工写入员工配置。随后使用已正确登记员工的 `assistant` 模式验证本次目标，不改生产启用校验，也不将前一次尝试写成通过。临时日志保留在 `/tmp/dravion-dsh-profile-fix-20261107/live-client.log`。

## 自动测试

`python3 Scripts/test.py` 退出 0。四个测试目标分别报告 22、56、435、2 项，核心目标 29.206 秒；两个原有集成／夹具用例按配置跳过。测试进程组仍执行 60 秒硬上限。

最终按钮条件合并后重新构建测试，并单独执行 `RelayClientCatalogTests`，4 项通过。其中新增用例覆盖 desktop 专用与失效缓存模型不可选、补齐 headless 后刷新恢复，以及不完整 `provider/model` 被拒绝。原生全量日志在 `platforms/desktop/.build/native-tests.log`；针对性日志在 `/tmp/dravion-dsh-profile-fix-20261107/targeted-tests.log`。

`npm run verify` 退出 0，边界、许可、类型检查和 28 个文件的 231 项测试通过，用时 14.49 秒。结论行永久保留在 [测试摘要](test-summary.txt)，长日志在 `/tmp/dravion-dsh-profile-fix-20261107/repository-verify.log`，随临时目录清理。

## 构建与安装

签名 Release 已安装为 1.1.0（20261107232446）。安装包与本机可执行文件 SHA-256 一致，严格递归签名验证退出 0；[构建清单](build-manifest.json) 记录哈希和旧安装包备份。更新前确认调度器空闲、正常退出，再替换重开；Bot 保留原员工，重试入口可用。29 个任务的 ID／状态、员工模型与启用状态未改变，见 [安装检查](installed-check.json)。

最终 Release 渲染的 [浅色提示](light-configuration-warning.png) 与 [深色提示](dark-configuration-warning.png) 已逐张检查，失效模型的说明完整可见。离屏渲染进程已退出，本轮未启动调试浏览器。

## 复现

需要完整 Xcode、现有仓库依赖、本机签名身份，以及用户自行配置好的 DSH 服务商。前两项验证不调用模型；真实调用命令会使用所选 DeepSeek 服务商。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
cd platforms/desktop
python3 Scripts/test.py
python3 Scripts/bundle.py
env -i HOME=/Users/dragonfly USER=dragonfly PATH=/usr/bin:/bin:/usr/sbin:/sbin \
  .build/debug/RelaySmoke assistant /tmp/dravion-dsh-recheck \
  .sidecars deepseek-harness deepseek/deepseek-flash
```

离屏布局使用独立 `ui-fixture` 数据，所有连接的可执行文件均为 `/usr/bin/false`。人为设置 `fixture-unconfigured/flash` 作为负例，检查浅深色下的配置提示；图片只证明布局，模型调用证据来自上述真实链路。
