# Codex 添加账号与重新登录修复

日期：2026-11-29（Asia/Shanghai）。范围：R97 账号配置与本机 CLI 登录。

## 1. 当前结论

添加账号时报错的问题已修复，最终独立包已通过隐藏窗口验收。系统使用自定义 API 时也能进入订阅账号登录流程，取消和失败重登会保留原账号；真实授权仍需用户完成。

## 2. 做完了什么

**添加账号。** 原流程把系统的自定义 provider 当作禁止新增 OAuth 的条件。现在新增账号使用私有目录和独立登录参数，清除登录子进程继承的 API Key／端点环境，不要求先修改系统 Codex 或 CC Switch。

**登录后使用。** 后台配置同步保留账号的官方默认来源及私有文件凭据，避免被系统 API 设置覆盖。强制 ChatGPT 登录只作用于登录命令，不持久写入认证模式限制，因此保留之后显式切换 API 的能力；组织工作区约束继续保留。

**重新登录。** 沿用原暂存目录，成功后才替换选定账号的凭据；失败显示真实错误，旧身份仍在。取消新增会清理候选账号，成功添加会保存并选中，重载后仍可读取。

最终独立包为 [Dravion.app](../../.dravion/codex-account-add/package/mac-arm64/Dravion.app)，版本 `1.4.214-local.20261129.codex-account-add`。本轮未替换系统安装版或启动日常 profile。

## 3. 验证限制

**真实授权未执行。** 本机真实 CLI 验证了参数和离线登录状态，包内流程使用合成身份，不证明远端 OAuth 或模型权限。用户需在最终包内点击添加账户，并亲自完成官方授权。Windows／WSL 复用公共登录参数和既有回归，本轮没有跨平台实机验收。

**整仓门禁未全部通过。** 最终 changed gate 有 27／54 项失败，包含迁移格式、本地化、静态性能和沙箱相关测试；另一会话的增量门禁也保留 8 类失败。本修复增加的 marker 同步读取与迁出的 spawn helper 影响了 blocking-helper 基线，不能全部归为历史问题。定向测试、类型、lint、构建及功能验收通过；未放宽基线。

**安装版与最终包不同。** 另一会话已安装的 `1.4.214-local.20261129.orca-refresh` 包包含早期修复，但仍持久设置 `forced_login_method`。本报告链接的独立包已去掉该限制。两次包内验收证据分别保留；没有用早期回执替代最终包验收。

## 4. 证据

### 测试与构建

最终代码通过 4 文件／20 项定向测试，覆盖新增、取消、失败重登、凭据替换、ownership、配置镜像、profile 和 WSL 同步。本轮较早的完整迁移回归通过 250 文件／1,425 项，包含四工程类型与导入边界；最后移除持久认证限制后，复跑定向测试并完成生产构建及包内验收。

| 检查 | 结果 | 证据 |
| --- | --- | --- |
| 最终定向测试 | 20 项通过，3.719 秒 | [原始输出](assets/2026-11-29-codex-account-add/verification/final-targets.txt) |
| 完整迁移回归 | 1,425 项通过，152.804 秒，每批硬超时 60 秒 | [原始命令](assets/2026-11-29-codex-account-add/verification/regression-native.txt) |
| 最终产品 lint | 退出 0 | [回执](assets/2026-11-29-codex-account-add/verification/final-lint.result.json) |
| 真实 CLI 离线检查 | 新参数被接受；合成凭据被识别，未发送网络请求 | [结果](assets/2026-11-29-codex-account-add/native-cli-result.json) |
| 生产构建与打包 | 桌面／Web 构建、标准打包、PTY 自检通过 | [桌面](assets/2026-11-29-codex-account-add/verification/final-electron-build.txt) · [Web](assets/2026-11-29-codex-account-add/verification/final-web-build.txt) · [打包](assets/2026-11-29-codex-account-add/verification/final-package-local-headers.txt) |
| 名称、图标、资源和签名 | ARM64、严格深度签名通过，包资源与构建一致 | [包回执](assets/2026-11-29-codex-account-add/package-result.json) |
| 最终包内验收 | 5 个流程通过，12.318 秒；无持久登录模式锁定 | [结果](assets/2026-11-29-codex-account-add/final-packaged-app-result.json) |
| 整仓 changed gate | 27／54 项失败，保留原输出 | [失败记录](assets/2026-11-29-codex-account-add/verification/changed-gate-final.txt) |

最终包的 ASAR SHA256 为 `caff3c6b20a9837beb845fc259c936fc8daa08da7140f295cd643eb73e01d49f`。首次最终打包因下载 Node 头文件超时失败，改用本机同版本缓存后成功；[首次失败](assets/2026-11-29-codex-account-add/verification/final-package-build.txt)保留。

### 隐藏窗口截图

截图来自最终独立包的 1440×960 隐藏 Electron 窗口，使用真实界面、IPC、登录子进程、文件操作和 SQLite 持久化；CLI 身份为合成数据。测试未读取个人凭据，未发送真实登录或模型请求，结束后 App、登录进程与临时 profile 均清理完成。

![进入官方登录流程](assets/2026-11-29-codex-account-add/final-packaged-pending-login.png)

![添加后显示并选中合成账号](assets/2026-11-29-codex-account-add/final-packaged-account-added.png)

![重新登录失败时保留原账号](assets/2026-11-29-codex-account-add/final-packaged-failed-reauth-preserved.png)

## 5. 自己复核

先保存正在运行的 Dravion 中的工作并正常退出，再打开本报告的独立包，避免单实例机制继续转到旧进程。在账号页选择 Codex 后点击添加账户，完成官方授权；取消不应留下候选账号，失败重登不应清空旧凭据。

开发验收需要本仓库已有 Node／pnpm 依赖及本机窗口服务；下面命令仅用临时 HOME 和合成身份，不访问个人账号。输出保存在报告资产目录。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-29-codex-account-add/run-check.py --name review-packaged-acceptance --timeout 120 --isolate -- node --import tsx docs/reports/assets/2026-11-29-codex-account-add/verify-app.ts .dravion/codex-account-add/package/mac-arm64/Dravion.app review-packaged-
```

## 6. 参考

需求与完成记录分别见 [R97](../requirements.md#r97-codex-account-add-20261129)和 [OT](../milestones/OT-desktop.md#codex-account-add-20261129)。[来源登记](../source-provenance.md#codex-account-add-20261129)及 [ADR-079](../decisions.md#adr-079)记录复用范围和模型／来源选择边界。

[13 文件源码差异](assets/2026-11-29-codex-account-add/source-changes.diff)与[源码指纹](assets/2026-11-29-codex-account-add/source-changes.json)只包含本任务变更。[最终交付核对](assets/2026-11-29-codex-account-add/final-delivery-check.json)记录源码、构建映射、包指纹、证据链接和清理状态。

保留 `desktop/scheduler-visuals` 分支与原有迁移改动，未提交、推送或创建 worktree。构建包随构建目录清理；截图、验证回执和差异保存在报告资产目录。
