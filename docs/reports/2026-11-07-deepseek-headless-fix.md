# Bot 的 DeepSeek 连接修复

日期：2026-11-07。范围：R18、R29、R57，D、P。

## 1. 一句话结论

当前 DeepSeek 连接已恢复，Bot 已使用原模型成功返回真实测试回复。问题来自桌面环境与执行环境的配置不一致。

本机应用已更新并重新打开，可以直接使用。

## 2. 做完了什么

**恢复原连接。** 员工选用的 `deepseek/deepseek-flash` 只在 DeepSeek Harness 的桌面配置中声明，Dravion 使用的 headless 配置缺少该服务商。已补齐同一服务商的模型声明与既有凭据引用，保留原模型和并发限制。

**阻止再次误选。** 模型菜单和执行前检查共用配置判断。仅在桌面环境或旧缓存中存在的不可执行模型会置灰；已保存的失效选项显示原因。配置错误不会自动替换模型或账号。

## 3. 验证范围

真实回复测试使用隔离会话，没有重发用户的原消息。旧失败卡片作为历史记录保留；在 Bot 中点击最新一条失败的“重试”，会复用原消息再调用。

## 4. 证据

[配置检查](assets/2026-11-07-deepseek-headless-fix/configuration-check.json) 记录本机修复前后哈希、配置一致性和备份位置；[真实调用结果](assets/2026-11-07-deepseek-headless-fix/live-assistant.txt) 记录通过生产 Bot 链路返回的回复。

原生全量测试、最终针对性测试和仓库验证均通过。[测试摘要](assets/2026-11-07-deepseek-headless-fix/test-summary.txt) 与 [验证记录](assets/2026-11-07-deepseek-headless-fix/validation.md) 记录具体结果、两项既有跳过用例和首次探针未登记员工的失败。

安装版为 1.1.0（20261107232446），严格签名通过，主程序与发布包一致。[构建清单](assets/2026-11-07-deepseek-headless-fix/build-manifest.json) 留有备份路径；[安装检查](assets/2026-11-07-deepseek-headless-fix/installed-check.json) 确认任务状态、员工模型与启用状态保持一致。

下面的图片来自最终发布包和隔离数据，展示失效模型的提示布局。菜单不可选及配置恢复的逻辑由针对性测试覆盖。

| 浅色 | 深色 |
| --- | --- |
| ![](assets/2026-11-07-deepseek-headless-fix/light-configuration-warning.png) | ![](assets/2026-11-07-deepseek-headless-fix/dark-configuration-warning.png) |

## 5. 怎么自己复核

打开 Bot，保留“DeepSeek · 工程师”，点击最新失败卡片的“重试”，或发送一条新消息。员工模型设置中刷新目录，已配置服务商可选，缺少执行配置的服务商不可选。

自动化复现需要的环境和命令见验证记录。本轮没有提交或推送代码，保留工作区原有修改。

## 6. 参考

需求见 [R57 修复说明](../requirements.md)，实现复用 `RelayProviders`、`RelayClientCatalog`、`RelayModelField` 与模型时段菜单，来源见 [复用登记](../source-provenance.md)。
