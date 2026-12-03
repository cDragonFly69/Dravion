# Codex 多账号与生图区

日期：2026-11-20。范围：R19／R29／R69／R82／R93／R96，CA、U 与 DSH 阶段。

## 1. 一句话结论

Codex 多账号登录管理和生图区已实现，并已安装到本机新版应用，原 Claude 多账号继续可用。已通过离线整链路与界面验收；真实账号免费生图资格、真实额度耗尽响应和图片质量尚未验证。

## 2. 做完了什么

**账号分别管理。** 在“模型与连接”添加 Codex 或 Claude 账号，分别通过官方登录、检测、暂停和退出。Codex 使用独立配置目录，员工选择对应连接；身份变化会使旧任务失效，同一身份的多个档案共享占用限制，避免串号和同时改认证。

**生图批次。** 侧边栏新增“生图区”。填写画面要求、画幅及 1–12 张图片，按勾选顺序选账号。当前通过已绑定这些账号的员工执行，逐张新会话；A 明确额度耗尽才用 B，B 仍可用时继续 B，所有所选账号耗尽后暂停。

**可核对的结果。** 图片来自官方原生生图回执，保留独立文件与摘要，支持预览和下载。进度读取失败可以重新读取，重复提交同一请求不会重复派发；取消和结果不明分别呈现。预览按 Esc 只关闭图片，900×640 窗口可滚动到生成按钮。

**实际参考调查。** REA 执行一次容器检查，Craft 执行十次有界分析，核对 Muyu 的十九个资源。借鉴独立账号目录、显式选择与会话身份绑定；没有导入 Muyu 私有源码，也没有读取账号、凭据、聊天或钥匙串。Muyu 的部分 Claude 数据共享被明确记录，没有将它描述为完全隔离。

## 3. 没做完什么

**真实双账号与模型验收。** 本轮没有在 Dravion 完成你的官方账号授权，所有账号和图片调用均为离线协议夹具。需要你在设置中分别登录并检测账号，才能验收真实生成、额度耗尽响应和最终图片质量；没有用现有其他应用的凭据代替此流程。

**免费额度的适用范围。** 当前只允许官方同时确认 Free 套餐且无付费 credits 的账号。Plus／Pro 的订阅内含额度、套餐未知或 credits 信息缺失均不会加入本轮免费池；也不显示估算剩余张数。官方 `usageLimitExceeded` 是使用限额信号，未验证所有图片专用额度耗尽都会返回它；仅文字报错不会触发自动换号。

**其他平台。** 本轮没有 Windows／Linux 实机或远程服务器验收。此前机器连接信息待你以后提供，此状态没有提高；macOS 的构建与安装另列证据。

## 4. 证据

### 自动验证

[专项验收](assets/2026-11-20-account-image-studio/targeted-final/verification.json)覆盖账号 27 项、生图 12 项、Claude／连接／HTTP 回归 159 项及界面 5 项，共 203 项通过。每组进程硬上限 60 秒；[最后界面与类型检查](assets/2026-11-20-account-image-studio/ui-final.json)另确认下载错误可见及最新类型检查。

[整仓验收](assets/2026-11-20-account-image-studio/repository-final/verification.json)等价执行 `npm run verify`，分四组运行测试以保持 60 秒上限：1,546 项通过、1 项既有跳过，边界、许可、架构及类型检查通过。首轮旧导航断言遗漏生图区，已更新；[失败记录](assets/2026-11-20-account-image-studio/repository/verification.json)保留，不以跳过代替修复。

真实本地子进程、HTTP、Workspace 和 SQLite 证明账号轮换、会话隔离、持久化与文件权限边界；它们不证明真实服务支持或真实图像质量。HTTP 验证包括缺少授权、跨任务 ID、错误摘要、文件被改写和符号链接重定向拒绝。

### 构建与包内验收

[构建记录](assets/2026-11-20-account-image-studio/package/build.json)对应 Dravion 0.1.0，构建号 `20261120204101`，严格签名通过。4,068 个输入前后不变，组合 SHA-256 为 `73701402ea28a356b0f23acf9a9c47b51528863586ab616f11852c2d1dc901e1`；打包耗时 158.117 秒。

[最终包界面验收](assets/2026-11-20-account-image-studio/packaged-browser/checks.json)使用包内 renderer，重跑登录表单、生图换号、下载预览、浅深色、小窗口、历史和停止。实际 [Electron／Swift 宿主验收](assets/2026-11-20-account-image-studio/packaged-electron/result.json)有十二项检查通过，包含唯一 Workspace 权威、发送、历史重载、取消、技能、文件产物和临时数据清理；模型及 DSH 执行器为隔离夹具。

[安装记录](assets/2026-11-20-account-image-studio/installation.json)确认新版替换 `20261120190957` 后已重新打开，主进程与原生宿主运行、无调试参数，包身份与验收候选一致。消息、配置、任务数、知识及产物摘要全部保持，安装器没有写入业务数据。

[清理记录](assets/2026-11-20-account-image-studio/cleanup.json)确认本轮 renderer、提取包、候选副本和遗留临时夹具删除，调试浏览器与合成 CLI 均已退出。旧 App 移入废纸篓，未清空废纸篓；共享构建缓存保留。4,068 个源码输入安装后再次核对无变化。

### 界面

[开发浏览器记录](assets/2026-11-20-account-image-studio/browser/checks.json)与上面的最终包界面验收使用真实 Chrome 和离线 Codex 子进程。下方截图来自最终签名包 renderer；白色图片是固定像素夹具，不是模型生成效果。

![生图区浅色界面](assets/2026-11-20-account-image-studio/packaged-browser/studio-light.png)

![小窗口可滚动到生成按钮](assets/2026-11-20-account-image-studio/packaged-browser/studio-small.png)

### 调查与实现

[Muyu 调查摘要](assets/2026-11-20-account-image-studio/muyu-account-reference.json)保留实际工具命令、版本、十九个资源摘要和覆盖限制；临时提取文件与工具项目已清理。生图和账号实现文件的[摘要清单](assets/2026-11-20-account-image-studio/implementation-inputs.json)便于对应本轮代码。

[官方协议核对摘要](assets/2026-11-20-account-image-studio/official-protocol-reference.json)记录本机 CLI 0.167.0、隔离 schema 生成命令和采用字段。它是已观察到的协议摘要，没有保留完整临时 schema 输出，也不是线上生图验收。

## 5. 自己复核

已安装依赖并具备 Node、Python 3 和 Chrome 的本机，可运行专项脚本。证据输出目录必须是一个新目录；该命令不访问真实账号或模型。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 scripts/verify-dsh-desktop.py --suite image-studio --evidence-dir /tmp/dravion-account-image-check-new
```

在应用中进入“模型与连接”，添加独立账号并完成官方登录检测；给员工选择对应账号连接。打开“生图区”，填写描述并勾选账号即可提交。认证、套餐或额度状态未知时，页面会显示具体原因。

## 6. 参考

本轮沿用现有 Workspace 权威与队列，账号凭据仍由官方 CLI 保存，没有增加第二套调度或业务数据库。普通聊天使用 Codex exec；生图区使用 app-server 的原生图片事件和结构化终态。

- [需求细化](../requirements.md#account-image-studio-requirements-20261120)、[来源登记](../source-provenance.md#account-image-studio-reuse-20261120)、[架构实施细则](../decisions.md)。
- [CA 完成记录](../milestones/CA-claude-accounts.md#account-image-studio-20261120)、[U 完成记录](../milestones/U-universal-desktop.md#account-image-studio-20261120)、[DSH 完成记录](../milestones/DSH-local-first.md#account-image-studio-20261120)。

代码留在原 `desktop/scheduler-visuals` 工作区，保留其他未提交工作，未提交、推送或更改分支。
