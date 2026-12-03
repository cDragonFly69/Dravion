# Dravion 新应用构建与品牌资源

日期：2026-11-27。范围：R97／OT，构建包含名称、图标和 Code 模式的新 macOS App。

## 1. 一句话结论

新的 Dravion 应用已经构建完成，使用已确认的黑底银白 D 图标，可在本机 Apple Silicon Mac 运行。真实应用包的 Code 模式通过打开、编辑保存、全文搜索和外部修改同步检查。这是本地签名构建，尚未做 Apple 公证，也未替换系统安装版。

## 2. 做完了什么

**名称与图标进入应用包。** Finder 显示名、主程序名和运行时名称均为 Dravion。图标沿用 11 月 23 日正式资源，11 月 25 日两版尚未选定的候选图未采用。ICNS 和 ICO 从仓库历史恢复，摘要与原生成清单一致，运行时、开发版和打包资源通过 `pnpm build:icons` 同步。

**Code 工作台随生产版交付。** 包含真实 Monaco／VS Code Workbench 的 52 个文件，共 14,604,314 字节。已在打包应用中验证读写示例项目，生产 renderer 没有暴露测试用 `window.__store`。原 UI、菜单清理和迁入工具来自本次工作区生产构建。

**打包只收录运行文件。** 实际归档顶层只有许可证、NOTICE、out、resources 和 package.json，没有收录仓库源码、报告、本地缓存及旧用户数据。上游内部协议、CLI 和 bundle ID 保留，本轮没有进行用户凭据或历史数据迁移。

构建时修复翻译协议文件的 Zod 导入方式，避免移动网页包意外包含 63 份语言表。本机 Swift 工具链缺少 Intel 兼容库，CLI helpers 使用既有 `--single-arch`；最终交付 arm64 App，复用本地 Electron 45.4.1。

## 3. 没做完什么

**整个仓库门禁尚未通过。** 增量检查 54 项中 47 项通过，7 项失败：主进程同步文件操作、阻塞 API、阻塞辅助调用、周期定时器、React Compiler、路径清单和 README 链接。失败位置主要属于已迁入模块及临时 Git 元数据；没有放宽基线或覆盖并发工作。[完整门禁](assets/2026-11-27-dravion-app-build/verification/check-changed.txt)

路径检查最初也将新增品牌 JSON 报为未跟踪。在复制出的临时索引登记本轮新文件后，该条消失，剩余三条来自此前首条消息优化文件；实际仓库索引未修改。[定向复核](assets/2026-11-27-dravion-app-build/verification/path-reference-check.txt)

本次没有 Developer ID 公证、Intel／Windows／Linux 包或跨机器验收。远程部署模板按上游本地构建规则未随包提供，新远程主机部署未验收。系统安装版没有替换。

数据库浏览、语言服务器、完整扩展、调试器及逐像素一致性仍未完成，范围见[原型报告](2026-11-27-orca-code-workbench-prototype.md)。本轮没有登录账号、实际调用模型或执行生图。

## 4. 证据

### 应用和压缩包

可以直接打开 [Dravion.app](../../dist/Dravion-20261127/mac-arm64/Dravion.app)，或保存 [Dravion-macOS-arm64.zip](../../dist/Dravion-20261127/Dravion-macOS-arm64.zip)。应用约 701 MiB，ZIP 为 289,231,735 字节。产物位于可清理的 dist；验证摘要和截图永久保存在本报告旁。

版本为 `1.4.214-local.1795784655759.c276d0b22a8a`。ZIP SHA256 为 `5a11985ad2cc2a8ed63828424efd218d3c96dc6e382424bbece92492d5cd67ea`，压缩数据完整性检查通过。[产物清单](assets/2026-11-27-dravion-app-build/verification/artifact.json)

`codesign --verify --deep --strict` 在打包及界面验证后均返回 0，签名为 ad hoc。主程序是 arm64 Mach-O，包内终端宿主实际创建 PTY 并执行成功。[签名结果](assets/2026-11-27-dravion-app-build/verification/signature.txt) · [打包检查](assets/2026-11-27-dravion-app-build/verification/package.txt)

包内 ICNS SHA256 为 `80b0e4c3af2983f47f3a82b2beb90b3aa96bb3f53c19e39f5127c4e537b25166`，与已确认资源逐字节一致。未另外验收日常 Dock／启动器的缓存显示。[包内容检查](assets/2026-11-27-dravion-app-build/verification/package-contents.json)

### 代码和运行验证

`npm run verify` 通过四个桌面类型项目、导入边界以及 167 个文件中的 932 项用例。九批后端测试每进程硬超时 60 秒，最长一批 22.430 秒；之后仅修改 Zod 导入形式，最终增量检查的类型和受影响单测也通过。[完整验证](assets/2026-11-27-dravion-app-build/verification/verify-result.json)

最终生产构建的 sandbox preload 只导入 electron，renderer 为 433 chunks／11,178.9 KB。移动网页包 219 份资源通过摘要和可复现检查。[生产构建](assets/2026-11-27-dravion-app-build/verification/build-production.txt) · [配套资源](assets/2026-11-27-dravion-app-build/verification/mobile-build.txt)

真实 App 验证采用 1440×960 隐藏窗口、临时 HOME／profile 和合成 Git 项目。断言 packaged 状态、Dravion 名称、代码打开、保存到磁盘、外部同步和全文搜索均通过，pageerror 为零。首轮驱动在退出清理等待时提前结束；修复驱动保活后完整重放通过，两轮测试进程及临时数据均已清理。[运行回执](assets/2026-11-27-dravion-app-build/verification/packaged-smoke.json) · [清理回执](assets/2026-11-27-dravion-app-build/verification/process-cleanup.json)

以下截图来自生成的真实 App 中的合成项目，不是 HTML 概念稿。图标预览来自实际交付资源。

![打包应用的 Code 工作台](assets/2026-11-27-dravion-app-build/packaged-code-workbench.png)

![打包应用的全文搜索](assets/2026-11-27-dravion-app-build/packaged-code-search.png)

![实际交付图标](assets/2026-11-27-dravion-app-build/app-icon.png)

## 6. 怎么自己复核

本机可直接打开上面的 App。进入项目工作区后点击顶部“打开项目”，即可进入 Code 模式。在仓库根目录可验证产物：

```sh
codesign --verify --deep --strict dist/Dravion-20261127/mac-arm64/Dravion.app
unzip -tq dist/Dravion-20261127/Dravion-macOS-arm64.zip
shasum -a 256 dist/Dravion-20261127/Dravion-macOS-arm64.zip
```

重新构建需要 Node 24、pnpm 12.18.0、Swift 工具链及根／mobile／code-workbench 锁定依赖。以下命令使用基础版本；本次交付额外通过现有 `getLocalBuildIdentity()` 生成唯一版本，见[构建身份](assets/2026-11-27-dravion-app-build/verification/build-identity.json)。

```sh
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export ORCA_PNPM_GLOBAL_VIRTUAL_STORE=0
export PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false
export VITE_EXPOSE_STORE=false
export CSC_NAME=-
export CSC_IDENTITY_AUTO_DISCOVERY=false
export ORCA_COMPUTER_MACOS_SIGN_IDENTITY=-
export ORCA_BACKGROUND_LAUNCH=1
pnpm build:icons
pnpm -C mobile run postinstall
pnpm run build:desktop:assets
node config/scripts/native-build/macos/build-computer-macos.mjs
node config/scripts/native-build/macos/build-keyboard-layout-macos.mjs --single-arch
node config/scripts/native-build/macos/build-process-footprint-macos.mjs --single-arch
node config/scripts/native-build/macos/build-socket-owner-macos.mjs --single-arch
node config/scripts/native-build/macos/build-notification-status-macos.mjs --single-arch
pnpm exec electron-builder --config config/electron-builder.config.cjs --mac --arm64 --dir --publish never --config.mac.identity=- --config.electronDist=node_modules/electron/dist --config.directories.output=dist/Dravion-rebuild
```

隔离运行脚本保存在[验证源文件](assets/2026-11-27-dravion-app-build/verification/packaged-smoke.ts)，默认针对本机交付路径运行，也接受另一 App 的绝对路径。

## 7. 参考

本次归属 [R97](../requirements.md#r97) 和 [OT 完成记录](../milestones/OT-desktop.md#app-build-20261127)，沿用 [11 月 23 日图标](2026-11-23-refined-app-icon.md)。名称来自 `src/shared/product/product-identity.json`，图标同步入口为 `config/scripts/desktop-distribution/branding/sync-app-icons.mjs`。

修改前后摘要及文本差异见[源码清单](assets/2026-11-27-dravion-app-build/verification/source-changes.json)和[源码差异](assets/2026-11-27-dravion-app-build/verification/source-changes.diff)。工作保留在 `desktop/scheduler-visuals`，未提交或推送，系统安装版未替换。
