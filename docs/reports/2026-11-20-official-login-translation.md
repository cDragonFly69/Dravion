# 官方账号授权与自动中英翻译

日期：2026-11-20。范围为 R06／R19／R29／R78／R82／R96、U 与 CA 阶段。

## 结论

账号误拦截与双向翻译交互已修复，并通过隔离界面验证。新账号可直接进入官方授权；开启翻译后，发送前译成英文，完成回复译回中文。签名包已于 2026-11-21 随生图区续作安装，后续界面更新保留了这些修复；安装证据已补记在下方。

## 做完了什么

**官方账号授权。** Codex 创建失败的原因是配置检查一直扫到用户主目录，把日常 Codex 配置当成项目覆盖。现在认证在账号自身目录运行，项目检查限制在固定的项目边界；独立账号、身份版本、认证冲突和未知调用保护继续有效。新建 Codex、Claude 后直接启动官方 CLI 授权，已有目录接入后检测身份。

Codex 默认采用浏览器授权，并保留单独的设备码按钮。Claude 使用官方订阅登录命令。链接只在本次认证期间保存在内存中，取消后清除；网页登录完成后仍核对身份。正在授权时显示“认证处理中”，认证成功后清除已解决的旧错误。

**输入与回复翻译。** 之前的翻译默认关闭，设置藏在模型连接页，输入还必须手动“预览／采用”。现在聊天输入框常显“中英翻译”入口，选定员工并开启后，原发送按钮会先翻译、成功后发送。用户原文始终保留，回复译文可切回原文。

连续发送、修改草稿或切换会话不会让旧翻译误发。翻译失败明确提示消息尚未发送并保留草稿。代码、链接、路径、提及、粘贴附件与文件／图片标记保持原样；不需要语言转换的内容跳过模型调用。翻译继续使用原 Workspace 队列、120 秒上限及用量记录，可用 Claude、Codex 独立账号或本地 DSH 员工执行。

## 验证边界

本轮未替用户完成真实官方账号授权，也未调用真实模型。用户需要在官方浏览器页面选择自己的账号并确认授权；隔离测试证明流程和状态控制，不能代替真实订阅可用性、额度、翻译质量或 Windows 实机验证。语言转换不提供避免封禁的保证。

在线 OpenAI 文档返回 Forbidden，GitHub 原文连接失败。接口依据来自本机 CLI 帮助、无账号配置探针及 Muyu 安装包的静态核对，没有把失败的在线查询写成最新官方文档验证。

## 证据

测试和界面验证使用合成账号、隔离 SQLite 与合成 CLI。界面在真实 Chromium 渲染器中执行，未修改日常账号或消息。

| 验证 | 结果 |
| --- | --- |
| 账号与翻译宿主 | [72 项通过](assets/2026-11-20-official-login-translation/host-tests.json)，含目录隔离、浏览器／设备码、取消、URL 校验、无工具翻译 |
| 翻译与草稿 UI | [31 项通过](assets/2026-11-20-official-login-translation/translation-ui.json)，含发送前翻译、防重复、失败保留和旧响应失效 |
| Claude 账号 UI | [12 项通过](assets/2026-11-20-official-login-translation/accounts-ui.json) |
| 桌面类型检查 | [通过](assets/2026-11-20-official-login-translation/desktop-types.json) |
| 整仓 verify | [1,562 项通过、10 项条件跳过](assets/2026-11-20-official-login-translation/verify-final.json)，含边界、来源、架构与类型检查 |
| 完整界面流程 | [四组通过](assets/2026-11-20-official-login-translation/ui/ui-smoke.json)，涵盖两种账号、自动双向翻译、失败保留、浅深色及窄窗口 |

本轮实际运行 REA 6.8.0 inspect-artifact 与 Craft Anything 0.6.1 js-app-map，核对 Muyu 2.0.1 授权状态及语言检测模块，并复用此前完整账号和翻译控制流调查。工具只做有界静态分析，未执行目标代码、读取用户资料或复制 Muyu 私有源码；[命令与摘要](assets/2026-11-20-official-login-translation/reference-tools.json)可复核来源和覆盖。

以下截图来自隔离界面。授权页面只展示合成链接，没有真实账号信息。

![Codex 官方授权入口](assets/2026-11-20-official-login-translation/ui/codex-official-login.png)

![中英翻译及原文切换](assets/2026-11-20-official-login-translation/ui/translation-chat-light.png)

![深色窄窗口翻译设置](assets/2026-11-20-official-login-translation/ui/translation-settings-narrow-dark.png)

首次安装包被源码稳定性守卫拒绝：构建期间另一个任务修改了菜单和输入框样式两个文件，记录见[拒绝原因](assets/2026-11-20-official-login-translation/package/rejected-build.json)。该包没有安装，最终版本重新按稳定源码构建。

### 安装补记（2026-11-21）
原聊天中断时，签名构建 `20261120230532` 已完成，[包内授权与翻译四组检查](assets/2026-11-20-official-login-translation/packaged-ui/ui-smoke.json)通过。之后生图区续作复用同一包并完成安装，构建号、归档、原生宿主和源码输入四项摘要均一致，见[构建回执](assets/2026-11-20-official-login-translation/package-final/build.json)与[安装回执](assets/2026-11-21-image-studio-completion/installation.json)。

2026-11-21 归档核查确认，当前安装版为 `20261121161859`，前端修订时间为北京时间 17:34:38。当前包的 Electron 主程序与上述官方授权构建逐字节一致，275 个前端文件符合已验收冻结清单，严格签名通过；安装过程的数据保持检查全部通过。完整链路见[核查记录](assets/2026-11-21-three-thread-audit/verification.json)。

原两次 Electron 账号菜单检查的超时记录保留。后续续作修正快照夹具并在当前签名包通过[九项账号与状态检查](assets/2026-11-21-employee-status-and-account/gui-packaged/result.json)；本次仅核对证据与包摘要，没有重新登录或调用模型。真实双账号与模型质量验收仍按 CA4 保留未完成状态。

## 怎么自己复核

在 Dravion 侧栏“账号管理”打开“模型与连接”，添加 Codex 或 Claude 账号，点击“添加并登录”。在浏览器完成官方授权后，返回检查身份；Codex 也可改用设备码。

在聊天输入框点击“中英翻译”，选定已配置的翻译员工并保存。输入中文后直接发送，聊天保留原文；回复完成后可查看译文、切回原文。翻译失败时应保留输入且不出现新的已发送消息。

复跑自动验收需要本机 Node、仓库依赖及 Chrome，命令会自行关闭测试浏览器并删除隔离数据。先构建 UI，然后运行专用流程：

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run build --workspace @dravion/desktop-client
DRAVION_SMOKE_OUTPUT=/Users/dragonfly/codeproject/Dravion/apps/desktop-client/.build/official-login-recheck \
  ./node_modules/.bin/tsx apps/desktop-client/scripts/smoke-official-login-translation.ts
```

## 参考

实现沿用现有账号、翻译与草稿管线，来源与上游改动均已登记。

- [需求记录](../requirements.md)、[U 阶段](../milestones/U-universal-desktop.md)与[CA 阶段](../milestones/CA-claude-accounts.md)。
- [账号启动校验](../../apps/desktop-client/host/codex-launch.ts)、[Codex 账号](../../apps/desktop-client/host/workspace-codex-accounts.ts)与[Claude 账号](../../apps/desktop-client/host/workspace-claude-accounts.ts)。
- [翻译宿主](../../apps/desktop-client/host/workspace-translation.ts)、[翻译界面](../../apps/desktop-client/renderer/translation.tsx)与[原发送入口](../../third_party/openmausbot-ui/src/components/Composer.tsx)。
- [来源登记](../source-provenance.md)与[上游适配说明](../../third_party/openmausbot-ui/DRAVION-PATCHES.md)。

未提交或推送，保留原分支和工作区已有改动。并发任务的输入框配色与菜单调整随最终源码构建，未计作本轮新增功能。
