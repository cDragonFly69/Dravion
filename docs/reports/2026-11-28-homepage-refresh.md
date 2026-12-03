# 首页布局与 Dravion 品牌优化

日期：2026-11-28。范围：R97 的首页体验补充。

## 1. 一句话结论

首页已改为清晰的 Dravion 项目入口，完成独立构建和真实隐藏窗口验证。项目操作、快捷键与配置提示的层级已整理，深浅主题和窄窗口均可使用。后续应用户“打开最新的 app”要求生成了新生产包；启动被 macOS 钥匙串授权阻塞，尚未确认可操作的新版窗口。系统安装版没有替换。

## 2. 做完了什么

首页使用共享产品名 Dravion 和已确认的 D 图标，保留原有单色界面、字体和组件。宽窗口将项目操作与快捷键分成两列，窄窗口变为可滚动的单列；“添加项目”使用主按钮，“创建工作区／工作树”使用次按钮。

GitHub CLI 提示移到操作区下方，改为中性信息提示，保留安装链接和关闭能力。缺少 Git 的必要提醒仍然保留。删除首页上游 GitHub 推广按钮及其查询状态代码，并从各语言目录清理失去引用的文案。

首页提示现在随界面语言更新。项目与工作区按钮继续调用原有流程，快捷键来自用户的真实键位配置，没有另建项目、权限或运行时状态。

## 3. 没做完什么

新生产包位于 `dist/Dravion-20261128-home/mac-arm64/Dravion.app`，版本为 `1.4.214-local.1795800643652.c276d0b22a8a`，已包含首页修改并通过签名检查。它没有替换 `/Applications` 中的旧安装包。最初打包因本机 Electron 缓存文件只读而失败，复制到可写的构建目录后重新打包成功。

可见启动时先正常退出了旧窗口，再从 Finder 打开新包。主进程和 renderer 均已启动，但主线程停在 macOS `SecItemCopyMatching`／`SecurityServer decrypt`，同时存在系统 SecurityAgent 进程。计算机控制工具禁止操作 `com.apple.SecurityAgent`，需要用户完成系统钥匙串授权后才能继续确认界面；不能把进程存在视为窗口验收通过。

增量门禁 43 项中有 37 项通过。六项未通过分别涉及现有同步文件读取、阻塞 SQLite、阻塞 helper、过时路径基线、生图页定时器和其他组件的 React Compiler 基线，均不在首页修改范围内。本轮没有提高质量基线或修改其他会话正在开发的 Code 模式代码。

## 4. 证据

下面是实际 Electron 窗口截图。使用隔离的已完成引导 profile，窗口始终隐藏，没有调用真实模型，也没有访问用户项目。添加项目和创建工作区均实际打开原有对话框，键盘 Enter／Escape 可用。

![深色首页](assets/2026-11-28-homepage-refresh/home-dark.png)

![浅色首页](assets/2026-11-28-homepage-refresh/home-light.png)

窄窗口验证为 900 × 640。另用真实首页组件生成 10 张截图，覆盖深浅主题、已有 GitHub 项目、空项目、缺少 Git、中英文及 390 像素窄容器；这些项目与检测状态是明确的测试夹具，不代表用户本机的 GitHub 配置。

![带 GitHub 配置提示的首页组件](assets/2026-11-28-homepage-refresh/fixture-projects-dark.png)

组件检查确认无横向溢出、图标加载正常、可选提示关闭后按项目身份保存、必要 Git 提示不能关闭。独立 fixture 页面自身的 favicon 请求返回 404，已记录具体地址；应用资源正常，真实 Electron 页面无运行异常。

完整结果集中在[验证记录](assets/2026-11-28-homepage-refresh/verification.json)，并附[窗口结果](assets/2026-11-28-homepage-refresh/ui-result.json)、[组件结果](assets/2026-11-28-homepage-refresh/fixture-result.json)、[门禁摘要](assets/2026-11-28-homepage-refresh/gate-summary.txt)、[全量验证](assets/2026-11-28-homepage-refresh/verify-summary.txt)和[源码差异](assets/2026-11-28-homepage-refresh/source.diff)。构建摘要与源码哈希也保存在验证记录中。

后续生产构建与启动记录见[生产构建日志](assets/2026-11-28-homepage-refresh/build-visible-app.log)、[打包日志](assets/2026-11-28-homepage-refresh/package-visible-app-writable.log)、[应用身份](assets/2026-11-28-homepage-refresh/visible-app-package.json)和[启动状态](assets/2026-11-28-homepage-refresh/visible-app-launch.json)。`codesign --verify --deep --strict` 返回 0；打包内置的 daemon、网页资源及终端 PTY 检查通过。以下既有隐藏窗口测试与这次用户 profile 的可见启动属于两次独立验证，后者仍等待授权。

`npm run verify` 已通过桌面四组类型检查、导入边界与 173 个测试文件，共 989 个用例；九批测试均在每个进程 60 秒的限制内结束。首次沙箱运行因回环端口监听报 EPERM，获准在沙箱外运行后通过，没有调整测试期待或绕过检查。增量门禁的格式、lint、类型、变更代码质量、设计系统与多语言检查均通过。

## 5. 怎么自己复核

在已安装仓库依赖的本机使用 Node 24 工具链。以下命令生成隔离构建并复跑隐藏桌面验收；脚本会关闭测试窗口、清理测试 daemon 和临时 profile。需要允许测试进程监听本机回环端口。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export ORCA_PNPM_GLOBAL_VIRTUAL_STORE=0
export PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false
export ORCA_BACKGROUND_LAUNCH=1
export ORCA_E2E_HEADLESS=1
node node_modules/electron-vite/bin/electron-vite.js build --mode e2e --outDir .dravion/landing-home/out
node node_modules/esbuild/bin/esbuild docs/reports/assets/2026-11-28-homepage-refresh/verify-ui.ts --bundle --platform=node --format=cjs --packages=external --outfile=.dravion/landing-home/verify-ui.cjs
node config/scripts/native-build/node-addons/ensure-native-runtime.mjs --runtime=electron
node .dravion/landing-home/verify-ui.cjs
node docs/reports/assets/2026-11-28-homepage-refresh/verify-fixtures.mjs
```

组件复核脚本使用已安装的 Chrome，以无头模式启动并在结束时关闭，不占用日常浏览器会话。构建文件和完整临时日志位于 `.dravion/landing-home/`，可随构建目录清理；本报告引用的截图、结果和脚本均保存在仓库内。

## 6. 参考

本轮在已有 Orca 首页上修改，复用仓库的 `Button`、`Tooltip`、`ShortcutKeyCombo` 和 Dravion 图标，没有引入新的第三方源码或依赖。

- 需求：[R97](../requirements.md#r97)；阶段：[首页优化完成记录](../milestones/OT-desktop.md#homepage-refresh-20261128)。
- 源码：`src/renderer/src/components/onboarding/landing/`；中英文文案：`src/renderer/src/i18n/locales/`。
- 验收脚本：[隐藏窗口](assets/2026-11-28-homepage-refresh/verify-ui.ts)与[组件状态](assets/2026-11-28-homepage-refresh/verify-fixtures.mjs)。

修改保留在当前 `desktop/scheduler-visuals` 工作区，没有提交或推送。门禁使用独立临时 Git 元数据记录本轮差异，真实分支和索引未改动；其他会话已有修改继续保留。
