# 模型、API 供应商与订阅账号自由切换

模型与调用来源已可以独立选择；可以输入目录外的模型 ID，并在同一个客户端的聊天里切换 API、订阅账号和客户端当前配置。所选模型和来源会用于实际请求，失败正常显示，不自动换模型或账号。

独立新版已构建并启动；当前 Mac 锁屏，尚未确认可见窗口，等待用户解锁后继续激活。

## 做完了什么

模型菜单合并内置和供应商目录，搜索框支持自填模型 ID。切换来源立即保存并保留模型；订阅账号排在来源列表前部。模型行点击高度至少 36px，窄窗允许文字换行，保留此前放大的聊天字体。

Codex 和 Claude 都支持在已有聊天里切换订阅账号。选择只影响当前聊天，不改全局账号或其他聊天；API 凭据不会被带进订阅调用。历史和未发送草稿在往返切换、重载后继续保留。

Codex 对已保存 thread 的跨来源续接会拒绝或忽略来源覆盖。现在通过原生 fork 续接上下文，核对返回来源再发送，并按真实继承关系去除重复历史。Claude 继续使用已有账号路由和共享历史机制。

## 验证边界

本轮没有发送真实外部模型请求。隐藏 App 使用隔离的合成账号及脚本 CLI，验证选择、启动参数、账号目录、保存和历史；安装的真实 Codex CLI 则请求本机 HTTP／SSE，验证发送路径、模型、成功、模型不存在与超时。真实订阅登录、额度和各供应商兼容性需要由实际请求确认。

模型自由选择不增加协议转换：Codex 发送 Responses 请求，Claude 使用原生 Messages 链路。切换 Codex／Claude 执行客户端仍另建聊天；同客户端内换模型、API 或账号不需要另建。当前工作和消息队列、删除的账号、变化的端点及覆盖路由的认证配置仍保留明确校验。

整仓 `check:changed` 本轮快照为 27／54 项失败，不能标为通过。大量未提交迁移文件触发静态规则基线、未跟踪资源、语言目录及测试入口问题，相关整仓测试在 60 秒终止。本轮新增的验收脚本 lint、行数和废弃文案已修复，最终定向格式、lint、类型和构建通过；没有修改 Git 索引或放宽门禁。

## 证据

截图来自最终独立 App 的真实隐藏窗口，展示的是临时项目和合成账号。这些截图证明界面和交互，不证明真实订阅授权。

![订阅账号与完整模型列表](assets/2026-11-28-free-model-routing/packaged-final/subscription-selected.png)

[自定义模型](assets/2026-11-28-free-model-routing/packaged-final/custom-model-and-subscriptions.png)、[Claude 账号](assets/2026-11-28-free-model-routing/packaged-final/claude-subscription-selected.png)及[360px 深色菜单](assets/2026-11-28-free-model-routing/picker-360-dark.png)均保存在本报告证据目录。

| 检查 | 结果与证据 |
| --- | --- |
| 最终定向测试 | [7 文件／22 项通过](assets/2026-11-28-free-model-routing/verification/target-tests-final.result.json)，单进程上限 60 秒 |
| `npm run verify` | [类型、导入边界、246 文件／1,410 项通过](assets/2026-11-28-free-model-routing/verification/migration-unrestricted/result.json)，13 批均未超时 |
| 最终类型／lint／格式 | [类型](assets/2026-11-28-free-model-routing/verification/types-final.result.json)、[产品 lint](assets/2026-11-28-free-model-routing/verification/target-lint-final.result.json)、[验收脚本 lint](assets/2026-11-28-free-model-routing/verification/evidence-lint.result.json)、[格式](assets/2026-11-28-free-model-routing/verification/format-check-final.result.json)通过 |
| 真实 Codex CLI，本机服务 | [5 次请求](assets/2026-11-28-free-model-routing/native-routing-summary.json)：3 次跨来源成功并保留上下文，模型不存在与超时各一次明确失败 |
| 明暗及窄窗交互 | [600／360px，共 4 组通过](assets/2026-11-28-free-model-routing/fixture-result.json)，无页面异常，浏览器关闭 |
| 最终源码隐藏应用 | [六组流程通过](assets/2026-11-28-free-model-routing/app-final-2/result.json)，包括 API 地址变化、Codex／Claude 订阅 A／B／A、重载和不重复历史 |
| 独立包验收 | [包内六组通过](assets/2026-11-28-free-model-routing/packaged-final/result.json)，零页面异常，测试进程和隔离资料清理 |
| 整仓增量门禁 | [27／54 项失败快照](assets/2026-11-28-free-model-routing/verification/changed-gate.txt)，与上述定向验证分别报告 |

早期失败记录保留：沙箱内回环端口被拒绝，获准执行后原回归通过；合成 CLI 的自定义命令、默认设置字段、`--session-id=…` 解析和不透明供应商 ID 断言已修正。新增自定义模型行原先偏矮，修复后明暗窄窗检查通过。没有通过跳过断言或模拟真实授权处理这些失败。

## 构建与打开

独立 App 位于 `.dravion/free-model-routing/package/mac-arm64/Dravion.app`，版本为 `1.4.214-local.20261128.free-model-routing`。本机打包耗时 39.155 秒，真实 PTY 自检通过；Dravion 名称、原图标、arm64、深度签名及 1,338 个界面、468 个主进程、1 个 preload 资源一致。[包身份及哈希](assets/2026-11-28-free-model-routing/package-result.json)

启动前只读确认旧版两条会话均为 done，然后正常退出旧版，启动准确的新包路径。新进程 PID 57429 正在运行且未隐藏；系统返回 `screenLocked: true`，窗口列表为空，故可见打开仍待用户解锁确认。[启动回执](assets/2026-11-28-free-model-routing/visible-app.json)与[旧版状态摘要](assets/2026-11-28-free-model-routing/app-before-open.json)不包含真实聊天内容。

这是本机签名构建，未公证，未替换系统安装版。构建包可随 `.dravion/` 清理，截图、检查结果、脚本与本轮补丁保留在报告目录。

## 自己复核

以下命令需要本仓已有 Node 24／pnpm 工具链和构建资源，隐藏验收需要本机 Electron 与回环 socket 权限。验收只使用新建的临时 HOME 和合成账号，结束清理自身进程，不修改用户 CC Switch 数据。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-28-free-model-routing/run-check.py --name review-package --timeout 90 -- python3 docs/reports/assets/2026-11-28-free-model-routing/verify-package.py .dravion/free-model-routing/package/mac-arm64/Dravion.app
python3 docs/reports/assets/2026-11-28-free-model-routing/run-check.py --name review-hidden --timeout 180 -- node_modules/.bin/tsx docs/reports/assets/2026-11-28-free-model-routing/verify-app.ts .dravion/free-model-routing/package/mac-arm64/Dravion.app /private/tmp/dravion-free-model-review
```

手动操作时，在聊天输入区打开模型菜单，第二列选择供应商或订阅，第三列直接选模型或输入新 ID。发送后按实际结果确认，停止当前工作并处理待发送队列后可切换来源。订阅账号需先在原有账号设置中添加并登录。

## 参考

需求见 [R97 增量](../requirements.md#r97-free-model-routing-20261128)，决策见 [ADR-079](../decisions.md#adr-079)，原始完成记录见 [OT 阶段](../milestones/OT-desktop.md#free-model-routing-20261128)。来源与复用边界见[登记](../source-provenance.md#free-model-routing-20261128)。

[本轮补丁](assets/2026-11-28-free-model-routing/task-changes.diff)与[源码指纹](assets/2026-11-28-free-model-routing/source-changes.json)以修改前快照为基准，不混入原有迁移差异。工作保留在 `desktop/scheduler-visuals`，未提交或推送。
