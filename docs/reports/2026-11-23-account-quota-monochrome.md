# 账号额度、底部账号入口与黑白主题

日期：2026-11-23。范围：R53／R65／R82／R89，通用桌面的账号、额度与外观。

## 1. 一句话结论

账号、额度与用量已合并到同一页面，账号入口移到左下角，主题只保留黑白两套。有效额度以进度条显示，可开启自动同步；旧读数和读取失败有明确提示。

## 2. 做完了什么

**账号额度。** 顶部显示当前员工使用的账号与真实套餐，下方显示对应的额度窗口、重置时间及该账号在 Dravion 中报告的 Token。账号切换按稳定 ID 匹配，未上报的调用单独注明。登录、连接与额度绑定保留在同页的“管理账号与连接”。

客户端 Token 和会话统计继续复用原账本。原账本没有账号标识，因此明确注明可能包含多个账号，不将客户端总量算给所选账号。过期、认证异常、未启用或身份冲突的额度不显示有效进度，不补零或补满。

**自动同步。** 开关默认关闭，开启后每 30 秒串行读取；隐藏或离开页面时暂停。手动同步一直可用，失败保留上次读数。Codex 独立账号只读取官方身份与额度接口，不将额度轮询变成反复登录检查；账号忙碌时等待空闲。

页面可见性与原生额度加速轮询已分开，避免两套计时器重复请求。Electron 桌面命令经当前 Workspace 权威处理，再把显示所需数据投影给系统进程，沿用原身份和权限边界。

**底部账号入口。** 左侧图标栏最底部只显示圆形头像，删除原账号文字行和相邻电脑按钮。姓名及设置保留在点击后的菜单中。导航选中块、按压和悬停动画改用小幅位移；提示文字延迟为 60 毫秒，支持减少动态效果。

**黑白主题。** 仅保留浅色与深色，按 Codex 风格使用白色、炭黑与中性灰区分层级。旧彩色主题按明暗迁移，旧“跟随系统”解析后保存为其中一套。主题的强调、状态、边框与选择色均改为灰阶；头像、品牌图片和代码差异内容保留原素材。

## 3. 验证边界

额度界面与自动同步使用隔离账号、合成读数和本机原生宿主验证，没有调用真实模型，也没有读取或更改真实账号登录状态。真实在线额度仍以服务商返回及账号可用性为准。

本轮验证 macOS。Windows 未做实机验收；已有平台能力提示保留。正式安装、重启用户当前应用不属于本轮操作，当前业务数据未迁移或替换。

## 4. 证据

针对性测试覆盖账号切换、过期和认证状态、轮询开关、隐藏与卸载、请求互斥、异步错误归属、官方额度失败及身份变化。前端账号页 13 项、账号管理 27 项、主题 26 项、员工额度 10 项通过；后端账号与协议 53 项通过。

路由修复另有 18 项协议与路由测试及 1 项真实原生往返验证，部分协议测试与上述 53 项重复，不能相加。Swift 的 7 项用量测试确认关闭额度轮询仍保留 Token 首读和手动刷新。后端测试进程均设置 60 秒硬上限。

整仓验证按原 verify 链分片执行，包含边界、许可、架构库存、脚本测试、类型检查及业务测试，最终 1,757 项通过、1 项既有跳过。摘要保存在[整仓验证回执](assets/2026-11-23-account-quota-monochrome/repository-verification.json)，后端结果见[账号测试](assets/2026-11-23-account-quota-monochrome/accounts-backend-tests.json)，前端结果见[验证摘要](assets/2026-11-23-account-quota-monochrome/validation-summary.json)。

macOS 候选包为 0.1.0／20261123191629，4,160 个输入在构建前后一致，严格签名校验通过，用时 218.952 秒。[打包回执](assets/2026-11-23-account-quota-monochrome/package-final/build.json)及[输入清单](assets/2026-11-23-account-quota-monochrome/package-final/source-after-build.json)已保存在仓库；候选位于 `apps/desktop-client/.build/account-quota-package-final/mac-arm64/Dravion.app`，可随构建目录清理。

候选包内的实际 Electron 窗口在 Workspace 模式通过 10 项检查，见[窗口回执](assets/2026-11-23-account-quota-monochrome/packaged/result.json)。主题专项通过 18 项检查，包含 AA 文字对比度、键盘、旧偏好迁移及 900×640 布局，见[主题回执](assets/2026-11-23-account-quota-monochrome/packaged-appearance/result.json)。这些是可运行界面的证据，不能代替真实服务商额度测试。

补充运行的旧侧栏脚本在员工工具栏状态定位器处超时，其[失败回执](assets/2026-11-23-account-quota-monochrome/sidebar/result.json)保留，未计作通过。新账号专项独立覆盖本轮入口、菜单与额度行为；旧脚本剩余员工状态断言没有作为本轮验证依据。

浅色与深色账号页使用同一组样例，66% 与 82% 表示剩余额度，进度条表示已用比例。

![浅色账号额度](assets/2026-11-23-account-quota-monochrome/packaged/account-quota-daylight.png)

![深色账号额度](assets/2026-11-23-account-quota-monochrome/packaged/account-quota-midnight.png)

底部菜单保留账号身份及管理功能，圆形入口位于最左列底部。

![底部账号入口](assets/2026-11-23-account-quota-monochrome/packaged/account-menu-midnight.png)

## 5. 怎么自己复核

需要本仓库依赖、macOS 及 Xcode。先构建，再运行隔离窗口验收；脚本会自动关闭本次窗口、进程并清理样例数据。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run build:native -w @dravion/desktop-client
npm run build -w @dravion/desktop-client
DRAVION_WORKSPACE_FIXTURE=1 \
DRAVION_NATIVE_HOST="$PWD/platforms/desktop/.build/out/Products/Release/DravionDesktopHost" \
DRAVION_SMOKE_OUTPUT=/tmp/dravion-account-quota-review \
node apps/desktop-client/scripts/smoke-electron.mjs --account-quota
```

打开左下圆形头像，选择“账号额度”。切换账号、开启再关闭自动同步，查看账号窗口与客户端统计说明。进入“外观与主题”，应只看到浅色、深色；回到导航栏悬停图标，提示应快速出现。

## 6. 参考

本轮复用既有 OpenMausBot 菜单、主题状态、账号管理及 Relay 用量账本，没有引入新的第三方依赖。实现与需求记录如下。

- [需求修订](../requirements.md#account-quota-monochrome-20261123)
- [U 阶段完成记录](../milestones/U-universal-desktop.md#account-quota-monochrome-20261123)
- [源码来源](../source-provenance.md)
- [账号额度页面](../../apps/desktop-client/renderer/AccountQuotaPage.tsx)、[同步逻辑](../../apps/desktop-client/renderer/use-quota-sync.ts)
- [主题令牌](../../apps/desktop-client/renderer/interaction-palette.css)、[底部菜单](../../apps/desktop-client/renderer/DravionSidebarFooter.tsx)

改动留在已有 `desktop/scheduler-visuals` 分支，没有提交、推送或覆盖其他聊天的改动。
