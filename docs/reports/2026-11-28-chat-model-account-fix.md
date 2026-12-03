# 聊天字号、模型选择与账号显示修复

聊天正文和输入框默认放大到 15px，代码文字为 13px。“客户端当前配置”下切换模型不再误触发 API 来源锁定，菜单显示该会话对应的 GPT 账号，并提供“选择账号”入口。

最终独立 App 已构建并完成隐藏验收。旧版已正常退出，新版进程已启动；当前 Mac 锁屏，尚未确认可见窗口，待用户解锁后继续。没有替换 `/Applications` 中的安装版，也没有提交或推送代码。

## 问题与修复

截图中的英文禁用提示来自“更换 API 来源”保护。原菜单把普通模型选择也交给了这一流程，因此正在工作的原生会话无法选模型。现在直接使用会话的原生模型接口，实际更换来源仍由原有后端规则校验。

菜单通过共享状态流更新可用性，停止后无需关闭重开。账号根据该会话正在运行的账号目录识别；没有运行进程时读取下一次启动的账号目录。匹配不到时明确显示未识别，不借用另一个全局账号；API key 配置也不会被显示为 ChatGPT 订阅账号。

正文默认由 13px 改为 15px，行高为 23px；代码由 12px 改为 13px。原有显式字号设置继续生效，虚拟列表估计行高同步调整，文字、图标与间距仍使用已有 appearance tokens。

## 实际效果

下面截图来自最终独立 App 的真实隐藏窗口，使用临时项目、合成账号与本地脚本。邮箱和模型名称是验收数据，没有真实模型调用。

![聊天正文和输入框](assets/2026-11-28-chat-model-account-fix/packaged-final/chat-readable-default.png)

![模型菜单中的当前账号](assets/2026-11-28-chat-model-account-fix/packaged-final/idle-native-model-account.png)

[账号设置入口](assets/2026-11-28-chat-model-account-fix/packaged-final/native-account-settings.png)、[窄窗口深色菜单](assets/2026-11-28-chat-model-account-fix/picker-360-dark.png)及[用户原始截图](assets/2026-11-28-chat-model-account-fix/user-reported.png)均保留在本报告目录。

## 验证与边界

最终包验证了保存后重载、忙碌状态下的原生模型切换、API 来源拒绝、停止后的菜单恢复、原历史和未发送草稿保留，以及账号设置入口。实测正文／输入框 15px、行高 23px、代码变量 13px；用户显式设置为 13px 后重载仍为 13px，重置并重载后恢复 15px。

| 验证 | 结果 |
| --- | --- |
| 账号身份、来源变更定向测试 | 3 文件／15 项通过 |
| `npm run verify` | 类型、导入边界、245 文件／1,409 项测试通过；每批硬超时 60 秒 |
| 最终定向格式、lint、前后端类型 | 通过 |
| 600／360px、明暗菜单交互 | 通过，零页面异常 |
| 最终 Electron 构建、Web 资源投影 | 通过 |
| 独立 App 打包 | 42.377 秒，真实 PTY 自检通过 |
| 包身份及资源 | 名称、原图标、arm64、签名通过；1,338 个 renderer、468 个 main、1 个 preload 文件一致 |
| 最终包隐藏交互 | 7 组检查通过，零页面异常、零真实模型请求；测试进程和隔离资料已清理 |
| 整仓 `check:changed` | 27／54 项失败，不能标为通过 |
| 用户可见启动 | 准确新包进程已启动；检测到 Mac 锁屏，窗口显示待确认 |

整仓门禁把大量尚未提交的迁移文件作为新改动，出现资源未跟踪、静态规则基线、格式、语言目录等失败，相关整仓测试在 60 秒被终止。本轮增加代码造成的两个文件行数超限已整理解决，定向 lint 与最终类型检查通过；没有通过改 Git 索引或放宽规则掩盖整仓失败。

验收早期的旧标签 ID、审批卡替代输入框、思考等级显示文字以及直写设置后未重载的问题属于验收脚本适配，已修正。沙箱内组件监听报 `EPERM`、签名检查报信任错误，允许本机检查后原验收通过；保留失败命令回执。真实外部模型服务、Windows／Linux、远程主机和系统账号重新登录不在本轮证据范围内。

## 构建与证据

新版位于 `.dravion/chat-model-account-fix/package/mac-arm64/Dravion.app`，版本为 `1.4.214-local.20261128.chat-model-account-fix`，采用本机签名，未做分发公证。构建目录可以清理；本报告内的截图、脚本和结果为永久证据。

关键回执为[目标测试](assets/2026-11-28-chat-model-account-fix/verification/target-tests.result.json)、[迁移验证](assets/2026-11-28-chat-model-account-fix/verification/migration/result.json)、[最终 lint](assets/2026-11-28-chat-model-account-fix/verification/target-lint-complete.result.json)、[最终类型](assets/2026-11-28-chat-model-account-fix/verification/types-complete.result.json)、[组件结果](assets/2026-11-28-chat-model-account-fix/fixture-result.json)、[包内容](assets/2026-11-28-chat-model-account-fix/package-result.json)和[包内交互](assets/2026-11-28-chat-model-account-fix/packaged-final/result.json)。[整仓门禁失败](assets/2026-11-28-chat-model-account-fix/verification/changed-gate-final.txt)单独保留。

启动前[状态摘要](assets/2026-11-28-chat-model-account-fix/app-before-open.json)确认旧版两条会话均已完成，不记录真实内容。[可见窗口检查](assets/2026-11-28-chat-model-account-fix/visible-app-observed.json)记录准确新包路径和进程，但窗口列表为空；随后系统状态检查确认 `screenLocked: true`，已请求用户解锁。

## 复核方式

以下命令使用仓库中已有工具链。隐藏验收会新建并删除临时 HOME，浏览器和测试 App 在结束时关闭；不要把隐藏验收进程当作用户可见打开的 App。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export ORCA_PNPM_GLOBAL_VIRTUAL_STORE=0
export PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false
export ORCA_BACKGROUND_LAUNCH=1
node docs/reports/assets/2026-11-28-chat-model-account-fix/verify-fixtures.mjs
node_modules/.bin/tsx docs/reports/assets/2026-11-28-chat-model-account-fix/verify-app.ts .dravion/chat-model-account-fix/package/mac-arm64/Dravion.app /private/tmp/dravion-chat-model-review
python3 docs/reports/assets/2026-11-28-chat-model-account-fix/verify-package.py .dravion/chat-model-account-fix/package/mac-arm64/Dravion.app
```

需求追溯至 [R97](../requirements.md#r97-chat-model-account-20261128)和 [OT 完成记录](../milestones/OT-desktop.md#chat-model-account-20261128)。复用来源见[来源登记](../source-provenance.md#chat-model-account-20261128)，本轮改动独立保存为[补丁](assets/2026-11-28-chat-model-account-fix/task-changes.diff)与[指纹清单](assets/2026-11-28-chat-model-account-fix/source-changes.json)，不混入已有迁移差异。
