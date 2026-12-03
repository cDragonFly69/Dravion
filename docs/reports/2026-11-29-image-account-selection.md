# 生图区账号选择与 Kernex API

## 1. 当前结论

账号无法选择的问题已修复，客户端当前登录和已添加的账号均可显示并选择，Plus 不再被旧的 Free-only 规则禁用。独立 App 已完成打包、签名复核与隐藏验收，支持账号和兼容 API 两种生图来源。

## 2. 做完了什么

截图中的空列表来自生图区只读取托管账号，遗漏了原账号服务已返回的客户端默认登录。现在复用这两类账号来源，菜单显示来源与套餐，选中单个账号后直接显示其名称；“管理账号”仍进入原生设置。

用户已明确允许 Free、Plus 等订阅账号。账号检测只验证登录身份，图片能力在实际提交时检查；不支持时显示具体错误，不用其他账号补发。打开菜单重新检测，登录身份变化后旧选择失效，防止用新登录身份执行旧选择。

强化包内验收还发现一个实际问题：原生历史共享会把托管账号的图片目录链接到系统 Codex 目录，原生图区却将它误判为越界。现在仅接受这条已知共享路径，并保持本次会话、生成时间和普通文件校验；其他目录、其他会话及文件链接仍拒绝。

API 模式复用已有配置、模型自由输入和加密密钥存储。Kernex 号池使用其基础地址、Key 和图片模型，接口格式选“OpenAI 兼容（base64）”；配置页补充了地址前缀及格式说明。API 与订阅账号的来源互斥，调用回执绑定所选来源。

下图来自最终独立 App 的真实隐藏窗口，邮箱与套餐均为合成验收数据。

![可选择的 Plus 与 Free 账号](assets/2026-11-29-image-account-selection/packaged-accounts-dark.png)

Kernex 配置图使用本机兼容服务，不是用户的线上号池。

![Kernex API 配置](assets/2026-11-29-image-account-selection/packaged-kernex-settings.png)

最终验收等待图片显示、解码成功并出现下载按钮后才截图；下图是本机服务返回的测试图，不是模型生成的作品。

![API 图片已完成并可下载](assets/2026-11-29-image-account-selection/packaged-kernex-result.png)

## 3. 尚未完成与验证边界

没有向真实 Codex 或用户部署的 Kernex 发送图片请求，没有使用真实生图额度。原生账号使用 scripted CLI，API 使用本机 HTTP 服务；它们证明选择、路由、请求格式、保存与界面反馈，不能证明真实账户权限或号池模型可用。验收密钥使用隔离 AES 存储接口，不证明系统 Keychain 已完成实测。

用户前台 App 和系统安装版没有替换或重启。新包使用本机临时签名，未公证；其他桌面平台、WSL 账号、移动端和远程主机未做实机验证。

本轮先前的整仓 `check:changed` 有 27／54 项失败，涉及迁移静态规则、未跟踪资源链接、本地化、参数长度和关联测试等问题。本轮目标文件检查及最终 `verify` 通过；没有重新运行全仓增量门禁，不能宣称整仓全绿。[原始门禁输出](assets/2026-11-29-image-account-selection/verification/changed-gate.txt)

## 4. 验证证据

本轮代码的类型、导入边界、定向测试、格式、lint、生产构建及网页资源投影均已通过。整仓增量门禁单独记录，不能将定向通过写成整仓全绿。

| 检查                                        | 结果                                                                                           |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| 账号身份、图片目录、生图存储与 API 定向测试 | 5 个文件、22 项通过，含 9 项图片路径与边界用例                                                 |
| 项目迁移回归                                | 250 个文件、1,425 项通过，每个测试进程硬超时 60 秒                                             |
| 最终包隐藏窗口                              | 账号选择与切换、共享目录、图片显示及下载入口、登录变化、能力失败、账号设置、API 保存及重载通过 |
| API 请求                                    | 4 次本机请求，检查路径、Bearer Key、模型、base64 格式、401 和取消后不重发                      |
| 窗口与数据清理                              | 全程隐藏，零页面异常，测试进程退出、隔离资料删除                                               |
| 独立 App                                    | 标准完整打包、真实 PTY 自检及本机深度签名检查通过，名称与图标为 Dravion                        |
| 资源一致性                                  | 1,339 个 renderer、468 个 main、1 个 preload 和 3 个许可文件与构建一致                         |
| 整仓增量门禁                                | 先前 27／54 项失败，未以定向结果替代该门禁                                                     |

原始回执包括[最终定向测试](assets/2026-11-29-image-account-selection/verification/shared-path-tests.result.json)、[最终类型、导入与迁移回归](assets/2026-11-29-image-account-selection/verification/migration-final/result.json)、[生产构建](assets/2026-11-29-image-account-selection/verification/final-electron-build.result.json)、[网页投影](assets/2026-11-29-image-account-selection/verification/final-web-projection.result.json)、[完整打包](assets/2026-11-29-image-account-selection/verification/final-package-build.result.json)、[签名与资源复核](assets/2026-11-29-image-account-selection/package-result.json)和[最终包内验收](assets/2026-11-29-image-account-selection/packaged-app-result.json)。新增路径修复的[格式检查](assets/2026-11-29-image-account-selection/verification/final-asset-format.result.json)与[lint](assets/2026-11-29-image-account-selection/verification/shared-path-lint.result.json)也通过。

最终版本为 `1.4.214-local.20261129.image-account-selection`，macOS ARM64 包位于 `.dravion/image-account-selection/package/mac-arm64/Dravion.app`。归档 `app.asar` 的 SHA256 为 `32f7636ba8a8de7950501dafc30b0857798c100e7482f47bd4f32ff5280ed54d`。完整打包耗时 50.461 秒，包内隐藏验收耗时 21.376 秒。

首次隐藏检查因两个同名“管理账号”按钮造成脚本定位歧义，已限定到弹出菜单；[原始失败](assets/2026-11-29-image-account-selection/first-attempt.json)仍保留。首次整仓回归因本机监听权限失败，沙箱外按原规则重跑通过；无代码掩盖或跳过断言。

首次包内检查通过后，补充图片展示断言暴露了共享目录问题；[原始诊断](assets/2026-11-29-image-account-selection/packaged-shared-path-diagnosis.json)记录了托管路径与系统路径的实际差异。修复后重新完成定向测试、完整迁移回归、生产构建、标准打包和包内验收，最终脚本明确等待共享目录建立。

早期整包运行申请多次审核超时，沙箱构建在 Unix socket 自检处失败；中途曾分步完成测试包签名。最终已重新执行标准完整打包，不依赖该中间产物。最终包的沙箱签名复核返回 `CSSMERR_TP_NOT_TRUSTED`，同一只读检查在本机环境通过，未修改系统信任设置。[构建阻塞的解决记录](assets/2026-11-29-image-account-selection/package-blocker.json)

## 5. 如何复核

在修复后的生图区，账号模式打开“选择账号”，点击所需账号，再填写描述生成。没有生图能力时应出现明确失败原因。API 模式点击“添加 API”，填写含 `/v1` 的 Kernex 基础地址、Key 和号池支持的模型，选择“OpenAI 兼容（base64）”后保存并生成。

自动复核使用本机仓库已有 Node 24、pnpm 12.18.0 和 Electron 依赖。以下隐藏检查需要本机回环与进程权限，使用隔离 HOME/profile，结束清理；不会调用真实模型。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-29-image-account-selection/run-check.py \
  --name review-packaged-app --timeout 240 -- \
  node_modules/.bin/tsx docs/reports/assets/2026-11-29-image-account-selection/verify-app.ts \
  .dravion/image-account-selection/package/mac-arm64/Dravion.app
```

报告资产中的脚本、截图和结论会保留，`.dravion/image-account-selection/` 中的临时构建与源码基线可能随清理删除。

## 6. 参考

需求见 [R97](../requirements.md#r97-image-account-selection-20261129)，决策见 [ADR-076](../decisions.md#adr-076)，复用与 Kernex 协议依据见[来源登记](../source-provenance.md#image-account-selection-20261129)。本轮产品改动独立保存为[补丁](assets/2026-11-29-image-account-selection/task-changes.diff)和[文件指纹](assets/2026-11-29-image-account-selection/source-changes.json)，没有提交、推送或清理其他会话的修改。
