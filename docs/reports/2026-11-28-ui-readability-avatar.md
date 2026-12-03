# 截图区域字号、点击范围与账户头像

日期：2026-11-28。范围：R97 的截图可读性与 GitHub 登录头像补充要求。

## 1. 一句话结论

截图中的导航、侧栏、Git 列表、底栏和账户菜单已放大，并生成了新版 App。账户头像的接收、保存和显示链路已完成；你的真实 GitHub 头像是否能同步，仍取决于登录服务返回的账户资料，目前尚未验证成功。

## 2. 做完了什么

文字、图形和实际点击区域一起调整，父容器和列表行也同步加高，避免只把图画大却仍难以点击。保留现有 Orca 布局、明暗主题和交互方式。

| 区域             | 本轮尺寸与行为                                                                   |
| ---------------- | -------------------------------------------------------------------------------- |
| 最左导航         | 图标 24px，按钮 44 × 44px；短窗口的溢出菜单按新高度计算                          |
| Bots、项目与会话 | 主要文字 14px，次级文字 12–13px；会话行至少 36px，更多和折叠按钮各自保留空间     |
| 侧栏底部         | 图标 20px，按钮 36 × 36px；折叠操作的外层预留空间也同步扩大                      |
| Git 文件与工具条 | 文件名 14px、文件图标 18px，行高至少 36px；操作按钮至少 32px，批量操作不遮住末行 |
| 状态栏           | 13px 字体、40px 栏高、36px 操作区                                                |
| 账户菜单         | 14px 菜单文字、至少 40px 行高；导航头像 32px，菜单头像 40px                      |

触控指针下，上述操作目标至少 44px。四个 Git 虚拟列表与侧栏列表的高度估算同步调整，长列表仍可滚动到末行。

账户按钮和账户菜单共用登录服务返回的头像地址。登录、资料刷新、持久化和重载保持一致；头像变化会通知界面，退出登录清除头像。地址必须为不含凭据的绝对 HTTPS 地址，图片加载失败时保留账户首字母。项目图标继续表示项目，不用于推断登录身份。

## 3. 没做完什么

真实账户头像尚未验收。当前本地缓存没有头像字段，登录服务源码不在本仓库。只读检查实际服务响应时，本机加密会话解密报错；使用原应用身份的有界重试没有返回，已终止，没有改写账户数据。因此合成账号截图不能证明你的 GitHub 头像已同步。

继续条件是现有登录服务通过原登录或资料刷新接口返回头像；如果服务不提供该字段，需要服务端补充。客户端沿用已有刷新时机，个人账户的周期检查为一小时，本轮没有增加打开菜单即联网的刷新行为。

新包尚未完成包内隐藏窗口验收：自动权限审核连续两次超时，启动命令均未执行。已有用户授权仍有效，本轮不再重复申请。包内资源、签名和终端自检已经通过；当前系统安装版未替换。

整仓增量门禁没有全部通过。它包含 79,609 个既有迁移改动，出现格式、lint、迁移基线和其他检查失败；关联测试阶段已定向终止。本轮引入的翻译键已修复，随后提取检查通过；再跑翻译目录检查时，仍有并行修改的 Bot 设置文案缺失，详情保存在证据中。

## 4. 证据

自动化结果按实际范围记录。单元测试证明解析和状态逻辑，隐藏 Electron 验证真实 IPC、临时 Git 数据与界面操作；合成认证服务不代表真实 GitHub 登录服务。

- 5 个目标测试文件、54 项测试通过；迁移回归 244 个测试文件、1,406 项测试通过，总耗时约 169 秒，每批硬超时 60 秒。类型与依赖边界检查通过。[验证摘要](assets/2026-11-28-ui-readability-avatar/verification-summary.json)
- 29 张组件截图通过，覆盖深浅主题、短窗口、窄侧栏、长名称、头像替换和加载失败、退出清空、菜单滚动、边缘点击、Esc 焦点恢复及触控尺寸。[组件结果](assets/2026-11-28-ui-readability-avatar/fixture-result.json)
- 隐藏完整应用验证了合成头像刷新、落盘、重载与退出，实际暂存及键盘取消暂存，以及 72 个修改文件的末行滚动；页面无异常，进程退出，隔离资料已删除。[应用结果](assets/2026-11-28-ui-readability-avatar/app-result.json)
- Electron 与网页资源构建通过。新包为 `1.4.214-local.20261128.ui-readability-avatar`；名称、原图标内容指纹、arm64 架构和深度签名通过，1,341 个界面资源与构建字节一致。[包检查](assets/2026-11-28-ui-readability-avatar/package-verification.json)

新版 App 位于 `.dravion/ui-readability/package/mac-arm64/Dravion.app`，为本机临时签名，未公证。包和原始构建日志会随构建目录清理；本节结果、脚本和截图保存在版本目录中。

下图是隐藏完整应用的临时 Git 项目，展示左侧导航、右侧文件列表和底部工具条的新尺寸。

![放大后的工作区与 Git 列表](assets/2026-11-28-ui-readability-avatar/electron-workspace-light.png)

下图是合成测试账户，用于确认两个位置的头像一致，以及菜单字体、行高和点击范围；并非用户真实 GitHub 头像。

![合成账户的头像与菜单](assets/2026-11-28-ui-readability-avatar/electron-account-light.png)

## 6. 怎么自己复核

在本机仓库执行以下命令，需要现有 Node／pnpm 工具链、已安装依赖与 Chrome。组件和应用脚本需要系统允许隐藏浏览器及本机回环端口；脚本使用临时资料并在结束时清理。不要把未启动的检查当作通过。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export ORCA_PNPM_GLOBAL_VIRTUAL_STORE=0
export PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false
export ORCA_BACKGROUND_LAUNCH=1

timeout 240 node docs/reports/assets/2026-11-28-ui-readability-avatar/verify-fixtures.mjs
timeout 240 pnpm exec tsx docs/reports/assets/2026-11-28-ui-readability-avatar/verify-app.ts
python3 docs/reports/assets/2026-11-28-ui-readability-avatar/verify-package.py \
  "$PWD/.dravion/ui-readability/package/mac-arm64/Dravion.app"
```

包内隐藏检查使用同一个 `verify-app.ts`，追加 `--app "$PWD/.dravion/ui-readability/package/mac-arm64/Dravion.app"`。生产包禁止测试用明文认证，因此该模式只验证临时 Git 操作及界面，不验证合成账号登录。本轮包内命令被自动审批超时挡住；源码运行模式已有通过记录。

## 7. 参考

需求、实现来源和完整完成记录可以沿下列入口查看；本轮未提交、未推送，保留当前分支与并行改动。

- [R97 补充要求](../requirements.md#ui-readability-avatar-20261128)
- [OT 阶段完成记录](../milestones/OT-desktop.md#ui-readability-avatar-20261128)
- [源码复用登记](../source-provenance.md#ui-readability-avatar-20261128)
- [UI 尺寸规范](../styleguide/components.md)
- 账户实现：`src/renderer/src/components/app-rail/AppRailAccountMenu.tsx`；共享地址校验：`src/shared/orca-profiles/profile-avatar-url.ts`；资料归一化：`src/main/orca-profiles/cloud-auth/profile-cloud-client.ts`。
