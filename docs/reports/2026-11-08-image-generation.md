# 图片生成统一展示报告

日期：2026-11-08。范围：R69、FE 会话与任务结果、Windows React 客户端。

## 1. 一句话结论

图片生成展示已接入 Bot、员工会话和项目任务，并已安装新版。生成时显示流光文字，结果返回后逐步揭示图片；失败、取消和没有可显示结果分别提示。整个过程使用真实工具状态，历史图片打开即显示。

## 2. 做完了什么

**统一会话展示。** Bot、员工私聊、常驻群、项目任务群、任务过程和交付结果复用同一套原生卡片。点击图片继续打开已有大图预览。用户上传的图片保持附件语义，正文和工具结果中的同一图片去重。

**接上真实结果。** Codex 原生图片事件、图片 MCP 工具与已识别的生图命令由工具 ID 配对。图片结果保存在消息中，重新打开会话仍可查看；运行中记录只存在当前调用。不会因为一句“生成图片”或普通截图工具就制造生成状态，也不会按示例的 30 秒计时自动显示完成。

**处理图片内容。** macOS 将原生或 MCP 返回的 PNG、JPEG、WebP 编码保存为当前调用的图片产物，再交给日志与界面。单图上限 20 MB，目录和文件权限分别为 0700、0600；目录跳转、内容被改动或无效编码会明确失败。图片缩略图在后台解码，最大边为 1200 像素。

**接入用户提供的 React 组件。** Windows 客户端已有 React 与 TypeScript，现已补齐 motion、Tailwind v4、shadcn 配置及工具函数。组件位于 `platforms/desktop-windows/src/components/ui/ai-chat-image-generation-1.tsx`，在现有任务的实时过程和最终结果中复用。实现保留流光和模糊揭示效果，改用调用方传入的真实状态，并在减少动态效果、离屏和窗口非活动时停止持续动画。

**目录与依赖已经配置。** 该客户端的 `/components/ui` 对应 `src/components/ui`；`@/*` 在 TypeScript 和 Vite 中都指向 `src/*`。`components.json` 告诉 shadcn CLI 将后续组件放进同一目录，避免生成到无人引用的位置。Tailwind 入口为 `src/tailwind.css`，原页面样式继续保留。完整开发与 CLI 说明见 [Windows README](../../platforms/desktop-windows/README.md#图片生成组件与-shadcn-目录)。

**新版已替换。** 当前安装为 1.1.0，构建号 `20261108165601`；已正常打开主窗口。旧正式版及本轮五个测试或重复应用包移入可恢复的废纸篓，没有清理用户会话、员工记忆或项目数据。

## 3. 未验证与适用边界

本次没有调用真实云端生图服务。验证使用隔离工具事件、本地绘制图片和实际生产组件，证明事件、状态、保存及展示的连接；不证明某个账号的生图权限、额度、速度或所有工具的输出格式。无需用户为本次交付补充数据；实际使用时仍由所选员工已配置的生图工具返回结果。

Windows 组件通过了浏览器交互、类型检查、测试和构建，但未在 Windows 机器安装验收。该客户端目前接入已有任务页面，只读取工具返回的本地结果路径；macOS 额外支持内联图片内容落盘。Windows 原生文件预览及内联图片支持不能据此宣称与 Mac 完全一致。

仅有远程 URL、供应商文件 ID，或执行器完全不提供图片事件和本地结果时，界面不能直接显示图片。本轮不会猜测完成或自动下载远程内容，需工具提供本地图片产物才能预览。

## 4. 证据

### 自动验证

最终桌面全量回归登记 588 项，其中 586 项通过、2 项按原有条件跳过，失败为 0。包含 12 项图片状态与文件测试，以及任务消息／过程共用卡片测试。测试进程组设 60 秒硬上限，编译单独进行。

仓库 `npm run verify` 的边界、许可、类型检查及 28 个文件的 231 项测试通过。Windows `npm run verify` 为 22 项通过、1 项 Windows 条件跳过，TypeScript 和生产构建通过；Vite 保留主包 552.04 kB 超过 500 kB 阈值的体积警告。

详细用例和结论保存在 [验证记录](assets/2026-11-08-image-generation/validation.json) 与 [测试摘要](assets/2026-11-08-image-generation/test-summary.txt)。原始长输出位于 `platforms/desktop/.build/image-generation-full-tests-final.log`、`/tmp/dravion-image-generation-root-verify.log`、`/tmp/dravion-image-generation-react-verify.log`，只作本机调试，随构建或临时目录清理。

中途发现 Foundation 不允许合用 `atomic` 与 `withoutOverwriting`，会触发致命错误；已改为排他写入，新增文件内容与符号链接回归。此前一次全量中的 Codex 超时中断断言失败，单独复跑及最终全量均通过；没有为绕过测试修改无关超时逻辑。

### 原生与浏览器检查

浅色隔离窗口实点完成、打开大图、失败、取消与减少动态效果；深色窗口检查生成及结果。交互使用构建 `20261108163012`，其 UI 与最终包一致。最终包补齐图片内容保存检查后经过完整回归、签名校验和正式启动验证。

React 开发演示实点生成中、完成、失败、取消，浏览器控制台错误为 0。演示使用本地 SVG，验证页面、Vite 服务和两个原生 QA 窗口均已关闭。

以下是生产组件的离屏渲染，覆盖浅深色和 400／740 像素宽度。它们证明布局与状态文字，不代表真实模型生成、动画时间序列或 Windows 实机效果。

![浅色 400 像素图片生成状态](assets/2026-11-08-image-generation/light-images-400.png)

![深色 740 像素图片生成状态](assets/2026-11-08-image-generation/dark-images-740.png)

另有 [浅色宽图](assets/2026-11-08-image-generation/light-images-740.png)、[深色窄图](assets/2026-11-08-image-generation/dark-images-400.png)，文件摘要见 [图片哈希](assets/2026-11-08-image-generation/image-hashes.json)。

### 安装与清理

安装位置为 `/Applications/Dravion.app`，构建号 `20261108165601`；`codesign --verify --deep --strict` 通过。可执行文件 SHA-256 为 `5032154a1ff885a989fca2d1ce8fb4b3e7cec6ea717d1b7ba456225f07e67190`。原生主窗口已打开，原项目与任务列表可见，没有发出模型请求。

版本、哈希、原版本位置和启动记录见 [安装记录](assets/2026-11-08-image-generation/install.json)；测试应用与重复包的可恢复清理见 [清理记录](assets/2026-11-08-image-generation/cleanup.json)。

## 6. 怎么自己复核

原生验证需要本机完整 Xcode、Swift 依赖与已准备的桌面环境；测试脚本先编译，再对测试进程执行 60 秒硬超时。以下命令不调用生图模型。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py
```

React 验证需要 Node.js 22.12 或更新的受支持版本。在该客户端目录安装锁定依赖，再运行测试和构建。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop-windows
npm ci
npm run verify
```

交互演示可用 `npx vite --host 127.0.0.1 --port 5186` 启动，访问 `http://127.0.0.1:5186/?image-generation-demo` 后切换状态按钮。仅开发模式提供这个入口，结束后关闭页面并按 Ctrl+C 停止服务。

## 7. 参考

需求为 [R69](../requirements.md)，完整完成记录见 [FE 阶段文档](../milestones/E-frontend-integration.md#2026-11-08r69-图片生成统一展示)。源码来源与许可依据见 [来源登记](../source-provenance.md#图片生成统一展示2026-11-08r69)。

原生共享组件位于 `platforms/desktop/Sources/Relay/RelayImageGeneration.swift`，事件与文件处理位于 `platforms/desktop/Sources/RelayCore/ImageGeneration.swift`、`ImageGenerationOutput.swift`。React 组件、调用层和事件归约分别位于 `platforms/desktop-windows/src/components/ui/ai-chat-image-generation-1.tsx`、`src/components/generated-images.tsx`、`src/lib/image-generation.ts`。

保留工作区此前及其他会话的改动；未提交、未推送，分支仍为 `desktop/scheduler-visuals`。
