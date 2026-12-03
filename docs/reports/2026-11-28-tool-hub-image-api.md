# 知识库、账号管理与 API 生图

日期：2026-11-28。范围：R97 的工具入口和生图来源补充要求。

## 1. 一句话结论

知识库、生图区和账号管理已加入主导航，生图区可以切换账号生成与多组 API 配置。新版独立 App 已生成，并通过隐藏运行验收；真实供应商的图片生成权限与额度尚未实测。

## 2. 做完了什么

知识库可以直接进入，继续使用原有阅读、搜索、新增、编辑、来源和修订记录。新增及编辑表单修正了标签与输入框的关联，主要操作的字体和点击范围同步扩大。

账号管理直接打开原生 AI 提供商设置，复用已有供应商分页、多账号添加、登录和 CC Switch 来源。入口没有建立第二份登录配置。三个导航按钮使用 24px 图标和 44px 点击范围；较短窗口沿用原菜单折叠和键盘导航。

生图区顶部增加“账号生成／API 生成”切换。API 可以添加多组配置、选择和编辑，填写基础地址及图片模型 ID；凭据可以手动保存，也可以只读引用 CC Switch。手动密钥通过原安全存储加密，编辑时留空保留原密钥，变更地址必须重新填写。

图片批次继续使用原任务记录、图片校验、预览和下载。草稿及来源在当前窗口切页后保留；配置更新有修订校验，删除配置保留已生成图片。请求发出后无法确认的结果不会自动重发。窄窗口的设置和作品可以滚动，底部输入框仍可操作。

## 3. 验证边界

本轮没有使用真实账号发送图片请求，也没有消耗供应商额度。账号模式保留原 Codex Free-only 资格与图片能力检查，不代表所有已登录账号均能生图。真实调用需要所选账号具备图片能力，或所配 API 密钥及模型已经开通图片权限。

API 当前支持 Images API 的单张 base64 响应，提供 GPT Image 和 OpenAI 兼容格式选择；不支持仅返回图片 URL 的接口或其他供应商专有协议。CC Switch 引用复用凭据与基础地址，图片模型仍由用户单独填写，不把普通聊天模型当作生图能力。

隐藏验收使用隔离 AES 安全存储测试接口，因此没有证明这台电脑上的真实 macOS Keychain 可用。实际运行中，安全存储不可用会明确阻止保存密钥。远程主机、移动端及其他桌面平台未进行实机验收。

整仓增量门禁未全部通过：本次扫描包含 79,810 个迁移及并行改动，54 项中有 27 项失败，涉及全仓格式、lint、迁移检查及关联测试等。本轮目标文件随后通过格式、lint、类型和功能检查；这不能替代整仓通过，也未进行提交或推送。

## 4. 证据

证据按验证范围保留。图中的绿色纹理由本机验收服务生成，用于检查图片传输、保存与显示，不是模型生成质量示例；账号与 CC Switch 数据也均为合成测试数据。

- 3 个定向测试文件的 10 项测试通过，覆盖配置加密、修订、来源变化、批次冻结、重复提交、大图片校验和取消。[定向结果](assets/2026-11-28-tool-hub-image-api/verification/final-targeted-tests.result.json)
- `npm run verify` 的 245 个测试文件、13 批共 1,409 项测试通过，包含上述定向范围；每个测试进程硬超时 60 秒，类型与导入边界也通过。[批次摘要](assets/2026-11-28-tool-hub-image-api/verification/migration/batch-summary.json)
- 5 个导航场景通过，覆盖深浅主题、短窗口菜单、方向键和 Esc 焦点恢复、旧侧栏与桌面能力门控。[导航结果](assets/2026-11-28-tool-hub-image-api/fixture-result.json)
- 隐藏完整应用通过知识库新增／修改／搜索、账号页入口、API 增改删及重载、图片文件读取、401 失败提示和停止操作；本机 HTTP 共 5 次请求，页面异常为空，进程与临时资料已清理。[应用结果](assets/2026-11-28-tool-hub-image-api/app-result.json)

最终生产构建和网页投影通过。[构建回执](assets/2026-11-28-tool-hub-image-api/verification/electron-build-final.result.json)、[类型检查](assets/2026-11-28-tool-hub-image-api/verification/final-types.result.json)、[格式](assets/2026-11-28-tool-hub-image-api/verification/final-format.result.json)、[lint](assets/2026-11-28-tool-hub-image-api/verification/final-lint.result.json)与[整仓门禁失败原文](assets/2026-11-28-tool-hub-image-api/verification/changed-gate.txt)均可复核。

独立 App 版本为 `1.4.214-local.20261128.tool-hub-image-api`，位于 `.dravion/tool-hub/package/mac-arm64/Dravion.app`。Dravion 名称、原 D 图标、arm64 架构和深度签名检查通过；1,339 个界面资源、468 个主进程运行时文件、1 个 preload 文件及 3 份来源声明与构建字节一致。[包检查](assets/2026-11-28-tool-hub-image-api/package-verification.json)

最终包再次通过同一套隔离隐藏流程，使用 5 次本机 HTTP 请求验证全部步骤，进程与临时资料均已清理。[包内运行结果](assets/2026-11-28-tool-hub-image-api/packaged-app-result.json) · [包内生图区截图](assets/2026-11-28-tool-hub-image-api/packaged-image-api-light.png)

包采用本机临时签名，未公证，系统安装版未替换。打包时的原生终端实际 PTY 自检通过；沙箱中的签名信任错误在系统级只读复核中消失，初次内容脚本错误要求源映射文件的问题也已修正。[打包结果](assets/2026-11-28-tool-hub-image-api/verification/package-build.result.json) · [检查过程说明](assets/2026-11-28-tool-hub-image-api/verification/package-check-diagnostics.json)。App 会随构建目录清理，截图、脚本和结果保存在本报告的证据目录。

下图展示 API 来源选择、批次历史、图片切换与下载。

![生图区 API 模式](assets/2026-11-28-tool-hub-image-api/image-api-light.png)

API 配置使用原生侧边表单，密钥不回填到界面。

![API 配置](assets/2026-11-28-tool-hub-image-api/api-settings-light.png)

其他截图包括[知识库](assets/2026-11-28-tool-hub-image-api/knowledge-light.png)、[账号管理](assets/2026-11-28-tool-hub-image-api/accounts-light.png)、[深色模式](assets/2026-11-28-tool-hub-image-api/image-api-dark.png)、[窄窗口滚动查看作品](assets/2026-11-28-tool-hub-image-api/image-api-narrow.png)和[旧侧栏的三个入口](assets/2026-11-28-tool-hub-image-api/navigation-legacy.png)。

## 6. 怎么自己复核

在本机仓库使用已有 Node 24、pnpm 12.18.0、项目依赖和 Chrome。隐藏应用脚本需要允许本机回环端口与隐藏 Electron，使用临时 HOME 和合成数据，结束会清理；不会向真实模型发送请求。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export ORCA_PNPM_GLOBAL_VIRTUAL_STORE=0
export PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false
export ORCA_BACKGROUND_LAUNCH=1

python3 docs/reports/assets/2026-11-28-tool-hub-image-api/run-check.py \
  --name review-navigation --timeout 150 -- \
  node docs/reports/assets/2026-11-28-tool-hub-image-api/verify-fixtures.mjs
pnpm run ensure:electron-runtime
python3 docs/reports/assets/2026-11-28-tool-hub-image-api/run-check.py \
  --name review-app --timeout 240 -- \
  node_modules/.bin/tsx docs/reports/assets/2026-11-28-tool-hub-image-api/verify-app.ts

python3 docs/reports/assets/2026-11-28-tool-hub-image-api/verify-package.py \
  "$PWD/.dravion/tool-hub/package/mac-arm64/Dravion.app"
python3 docs/reports/assets/2026-11-28-tool-hub-image-api/run-check.py \
  --name review-packaged-app --timeout 240 -- \
  node_modules/.bin/tsx docs/reports/assets/2026-11-28-tool-hub-image-api/verify-app.ts \
  --app "$PWD/.dravion/tool-hub/package/mac-arm64/Dravion.app"
```

重建独立包需先完成 Electron 构建与网页投影，并具备原生构建缓存。最后执行以下打包入口；保留原有 afterPack 校验，不跳过原生终端检查。

```sh
ORCA_LOCAL_BUILD_VERSION=1.4.214-local.20261128.tool-hub-image-api \
  pnpm exec electron-builder --config config/electron-builder.config.cjs \
  --mac dir --arm64 --config.directories.output=.dravion/tool-hub/package \
  --config.electronDist=node_modules/electron/dist \
  --config.mac.identity=- --config.mac.timestamp=none
```

## 7. 参考

需求、来源和实施记录使用同一任务锚点；产品差异单独对照本轮开始时的文件快照，避免混入先前迁移工作。

- [R97 补充要求](../requirements.md#r97-tool-hub-image-api-20261128)
- [OT 完成记录](../milestones/OT-desktop.md#tool-hub-image-api-20261128)
- [来源与许可证登记](../source-provenance.md#tool-hub-image-api-20261128)
- [27 个产品文件的摘要](assets/2026-11-28-tool-hub-image-api/source-changes.json)与[本轮差异](assets/2026-11-28-tool-hub-image-api/task.diff)

当前分支为 `desktop/scheduler-visuals`。保留既有未提交改动，本轮未创建分支、提交或推送。
