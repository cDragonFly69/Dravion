# Codex 与 Claude 显示完整账号

日期：2026-11-26。范围：R67／R82／R88／R96，完整账号显示修订。

## 1. 当前结论

Codex 和 Claude 的账号已改为显示完整邮箱；Claude 只有官方账号 ID 时显示完整 ID。账号管理与额度浮卡的长名称会换行，客户端已更新并正常启动。账号显示验证通过，隔离窗口退出超时作为既有验证限制保留。

## 2. 做完了什么

原问题发生在宿主解析阶段：官方邮箱被主动改为首字母加星号，Claude 没有邮箱时还会只保留 ID 尾六位。现在保留官方返回的完整身份，显示组件继续使用同一字段；旧身份哈希和冻结会话绑定版本不变。

账号管理中的旧缩写记录，会在账号空闲时通过原“检查登录状态”入口刷新一次。运行中、认证中、未确认退出和隔离样例不自动检查；失败直接显示错误，可手动重试。Codex 刷新额度时也会更新已确认属于同一身份的完整名称。

额度浮卡去掉账号文字的单行省略，长邮箱在原宽度内换行。账号结构和会话绑定同步支持已验证邮箱的 254 字符上限，避免显示改完后被持久化校验拒绝。没有读取或显示令牌、密钥；非结构化错误日志仍沿用原清理逻辑。

## 3. 验证限制

候选包与安装版的完整邮箱、长名称换行、浅深色和窄窗断言均完成，但窗口测试最后的“五秒内正常退出”断言失败，脚本强制清理了本次测试实例。因此这些包内测试的总结果仍为失败，不能写成整套通过。

原安装版也在相同隔离探针中复现退出超时，两个版本均已触发 `will-quit` 和 `quit`，尚未确定进程未结束的底层原因。没有修改退出逻辑或放宽断言；正式安装器的签名、数据保护和启动检查通过，用户无需为账号显示修复追加操作。

## 4. 证据

账号后端专项 5 文件 93 项通过，覆盖完整邮箱、完整 ID、254 字符、旧记录刷新、身份不变、会话绑定、登录隔离和凭据清理，见[账号测试](assets/2026-11-26-complete-account-names/accounts-final/result.json)。账号面板32项、额度组件49项通过，见[界面测试](assets/2026-11-26-complete-account-names/ui/result.json)。

桌面类型检查2.319秒、生产构建19.431秒通过，见[构建记录](assets/2026-11-26-complete-account-names/build/verification.json)。完整 verify 通过既有分组入口执行，边界、许可、架构、清理与类型检查通过；最后两组共2,018项通过、1项按原配置跳过，耗时34.147秒和48.772秒，见[整库回执](assets/2026-11-26-complete-account-names/repository-final/verification.json)。每个测试进程组仍有60秒硬上限。

实际 Electron 窗口用合成长邮箱检查两种账号的管理卡片与额度浮卡，覆盖浅深色、760px账号页、900px浮卡及键盘切换。完整文本与几何断言通过，见[窗口结果](assets/2026-11-26-complete-account-names/window-r2/result.json)、[账号测量](assets/2026-11-26-complete-account-names/window-r2/full-account-names.json)和[资源清理](assets/2026-11-26-complete-account-names/window-r2/fixture-cleanup.json)。截图不包含真实账号，不证明实际登录或额度。

安装版的八组完整账号文本与几何数据见[安装版测量](assets/2026-11-26-complete-account-names/installed/full-account-names.json)。以下截图来自安装版的合成账号场景，长邮箱完整换行，没有首字母掩码或末尾省略。

![完整 Codex 账号](assets/2026-11-26-complete-account-names/installed/full-codex-account-light.png)

![完整 Claude 账号浮卡](assets/2026-11-26-complete-account-names/installed/full-claude-quota-dark-narrow.png)

最终复用同工作区的签名包 `20261126113055`，4,356个构建输入前后一致；本轮12个实现、测试与验收文件的摘要均与包内来源吻合，见[来源核对](assets/2026-11-26-complete-account-names/shared-package.json)与[构建回执](assets/2026-11-26-workspace-files/package/build.json)。

保护安装器已更新并启动客户端，392条消息、176条分工和全部十项业务状态校验保持一致；旧应用保留在废纸篓，额外候选副本已删除。见[安装记录](assets/2026-11-26-complete-account-names/installation.json)与[交付核对](assets/2026-11-26-complete-account-names/delivery-review.json)。安装前旧正式进程已不在运行，安装记录不证明其退出耗时。

包内两轮与安装版的总体验收退出失败分别见[首轮](assets/2026-11-26-complete-account-names/packaged/bundle-verification.json)、[复验](assets/2026-11-26-complete-account-names/packaged-r2/bundle-verification.json)、[安装版](assets/2026-11-26-complete-account-names/installed/bundle-verification.json)。原版[退出探针](assets/2026-11-26-complete-account-names/quit-probe-installed/result.json)与候选版[退出探针](assets/2026-11-26-complete-account-names/quit-probe-candidate-r2/result.json)保留；所有本轮调试进程、端口和临时数据已回收，验收未改写安装包。

首次后端测试的旧记录夹具遗漏数据库事务，按已有 atomic 入口补齐后通过；原[失败记录](assets/2026-11-26-complete-account-names/accounts/result.json)保留。首次窗口在760px隐藏侧栏后点击离屏账号按钮超时；改为先打开设置再缩窄，未修改产品导航，原[失败诊断](assets/2026-11-26-complete-account-names/window/failure-diagnostics.json)与清理记录保留。

首次打包期间五个共享源码输入发生变化，被一致性检查拒绝；第二次在资源准备阶段缺少连接组件字段，现场另有共享工作区打包进程，符合并发覆盖构建记录的表现。两次[源码变化记录](assets/2026-11-26-complete-account-names/package/rejected.json)和[资源准备失败](assets/2026-11-26-complete-account-names/package-final/rejected.json)均保留，未安装失败候选。

## 5. 自行复核

打开左下账号菜单，进入“账号与用量”，再打开“管理账号与连接”。Codex 和 Claude 应显示完整邮箱；旧缩写记录在空闲时更新，若官方检测失败，卡片会显示原因并保留“检查登录状态”按钮。悬停侧栏 Codex／Claude 图标，完整账号同样可在额度浮卡中读取。

如果官方没有提供邮箱或账号 ID，界面仍保留真实可用的本机登录标记，不猜测身份。已结束的历史调用与历史错误文本保持原记录。

本机已有构建依赖与原生宿主时，可运行以下窗口验收；脚本使用隔离数据和合成身份，并自动清理测试资源。当前环境可能在退出断言处失败，完整账号测量保存在输出目录的 `full-account-names.json`，不能将截图成功视为整套通过。

```sh
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion \
DRAVION_SMOKE_OUTPUT=/private/tmp/dravion-full-accounts-review \
node apps/desktop-client/scripts/smoke-electron.mjs --provider-quota
```

## 6. 参考

需求见[完整账号显示约定](../requirements.md#complete-account-names-20261126)，阶段证据见[U 完成记录](../milestones/U-universal-desktop.md#complete-account-names-20261126)。实现复用 `apps/desktop-client/host/claude-launch.ts`、`codex-launch.ts`、`workspace-codex-accounts.ts`、`shared/claude-accounts.ts` 和 `renderer/SubscriptionAccountsPanel.tsx`；浮卡样式在 `renderer/provider-quota-rail.css`，没有新增运行依赖。
