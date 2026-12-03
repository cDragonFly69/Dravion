# 翻译独立选择供应商与模型

日期：2026-11-25。范围：U 阶段，细化 R29／R67／R78／R82／R96。

## 一句话结论

翻译设置已支持选择其他 API 供应商及其模型，选择会独立保存。正式客户端已更新，功能、包内窗口与数据保留检查通过。

## 做完了什么

翻译 API 列表增加 CC Switch 已配置来源。选定来源后，可从“翻译模型”中选择、读取该供应商模型列表，或填写明确的模型 ID；点击“使用此 API”保存。重开页面、刷新和宿主重启会恢复选择，聊天员工、聊天模型及 CC Switch 全局选择保持原值。

新增 Responses 和 Anthropic Messages 支持，保留原 Chat Completions、DeepSeek 官方以及单独添加 API 的方式。旧 DeepSeek 来源继续可用，旧选择不会被新供应商覆盖。仅有客户端订阅登录的账号需另行配置 API，不会被冒充成可直接请求的接口来源。

保存和读取配置不调用模型。翻译过程中仍拒绝切换；正文采用原有流式更新、原文保护与取消机制。失败、中断、拒答、工具输出或不完整终态不作为成功译文；不同供应商和模型的结果不会混用缓存，凭据不进入界面。

## 没做完什么

安装后的正式窗口只读观察被 Mac 锁屏阻挡，电脑控制工具提示需要用户解锁。应用与原生宿主的启动、版本和数据已由安装器核对，下面的界面截图来自同一签名包的隔离窗口；没有将它们当作真实账号页面的验收。解锁后可再核对正式“设置 → 翻译”页面。

## 证据

翻译与相关回归共 366 项通过，其中宿主 232 项、界面与草稿 49 项，类型检查通过。原生来源 4 项测试（含 5 组地址拒绝参数）及凭据 5 项通过。见[专项回执](assets/2026-11-25-translation-models/verified/verification.json)、[原生回执](assets/2026-11-25-translation-models/native/tests.json)。

最终 `npm run verify` 在 35.498 秒完成，146 文件／1,917 项通过，3 文件／10 项跳过；见[整仓回执](assets/2026-11-25-translation-models/repository-final.json)与[原始日志](assets/2026-11-25-translation-models/repository-final.log)。所有后端测试进程组保留 60 秒硬超时。

签名包内 Electron 验证供应商读取、选择保存、模型目录、重载恢复、浅深色和窄窗，原设置与草稿流程通过；[窗口回执](assets/2026-11-25-translation-models/packaged-settings/result.json)。下面为隔离样例，不包含真实账号或聊天数据；保存的模型即使不在最初配置列表内，也会按实际名称显示。

![浅色翻译设置](assets/2026-11-25-translation-models/packaged-settings/translation-models-light.png)

![深色翻译设置](assets/2026-11-25-translation-models/packaged-settings/translation-models-dark.png)

独立协议验收使用真实 Swift 宿主、Workspace SQLite 与本机合成 API，确认两个来源分别收到指定模型、正确凭据方式和无工具／历史的请求；关闭并重开宿主后选择仍在。默认隔离预览仍拒绝推理，只有显式注入且限定本机端口的验收服务能执行这两次请求；[协议回执](assets/2026-11-25-translation-models/protocol-development-retry/result.json)。未请求真实在线模型，供应商余额、权限与实际翻译质量不在本轮证据范围内。

同一签名包通过设置、工作区、输入控件、长任务四组窗口门禁；第五组协议验收使用包内 Swift 可执行文件与已验收的当前 TypeScript 宿主源码，结果通过，不将该项宿主称为来自 ASAR。见[五组门禁回执](assets/2026-11-25-translation-models/package-gates.json)与[包内原生协议回执](assets/2026-11-25-translation-models/packaged-protocol/result.json)。

客户端已从 `20261125165231` 更新到 `0.1.0 / 20261125173906`，严格签名和 4,256 个构建输入一致性检查通过。安装前后 386 条消息、173 项分工、配置、知识及附件摘要一致，数据库检查通过；[构建回执](assets/2026-11-25-translation-models/package/build.json)、[安装回执](assets/2026-11-25-translation-models/installation.json)保留具体摘要。旧版保存在废纸篓的本轮独立目录，候选应用副本已移除。

各轮隔离窗口、调试端口和本机协议服务的清理见[独立清理核对](assets/2026-11-25-translation-models/cleanup-verification.json)。安装摘要、运行进程、源码一致性及报告链接见[交付复核](assets/2026-11-25-translation-models/delivery-review.json)；正式窗口锁屏限制单独记录，未当作已观察通过。

首轮测试误要求已关闭的流再次触发 cancel 回调，调整为检查读取锁释放，另保留未结束流的取消断言。窗口首轮轮询未处理空选择，随后暴露默认隔离预览禁止翻译来源验证；已将只读配置校验与推理禁令分开，保留默认拒绝推理并独立验收真实协议。协议脚本首轮缺少空执行器注入，补齐后通过；失败记录均保留在同一证据目录。

## 用户怎么自己复核

打开“设置 → 翻译”，选择 API 来源，再选择翻译模型，点击“使用此 API”。重新进入页面或重启应用，检查当前供应商和模型。使用未出现在配置中的模型时，可点击“读取模型列表”或选择“填写模型 ID…”。

开发环境安装仓库依赖后可执行下列专项；证据目录必须使用尚不存在的路径。所有测试使用隔离数据。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 scripts/verify-dsh-desktop.py --suite translation --evidence-dir /tmp/dravion-translation-check
```

## 参考

实现见[翻译设置](../../apps/desktop-client/renderer/translation-settings.tsx)、[来源解析](../../apps/desktop-client/host/translation-configuration.ts)与[原生来源](../../platforms/desktop/Sources/RelayCore/TranslationSources.swift)。复用既有 CC Switch 读取、模型发现和 SSE 解析，没有新增依赖或导入外部源码；[来源审查](assets/2026-11-25-translation-models/source-review.json)记录了依据。需求见[本轮需求](../requirements.md#translation-models-20261125)，架构见 ADR-075，[阶段完成记录](../milestones/U-universal-desktop.md#translation-models-20261125)保留完整命令与摘要。

保留当前分支与全部既有改动，没有提交或推送。
