# 浏览器资料学习失败与 NAS MCP 接入说明

日期：2026-11-13。范围：R59／R82／R85／R91，E 数字员工与 U 通用桌面。

## 1. 一句话结论

已修复这次资料学习中正文选错、AVIF 读图失败和视频证据丢失的问题，新版已安装并打开，聊天与配置保持一致。NAS 可以承载供获授权用户使用的 MCP 服务；当前桌面版还没有完整的远程 NAS 配置和多人共享入口。

## 2. 做完了什么

### 这次为什么失败

截图中的调用已经进入 Dravion 浏览器工具，失败发生在读取图片时。现场核对发现，抖音把登录面板写成了 article 元素，旧代码优先选中了它，只读到约 80 字的登录内容，并把登录背景与内联二维码当成了正文配图。

原报错图片返回 HTTP 200，类型为 image/avif，大小为 11,203 字节。旧读图器只接受 PNG、JPEG、WebP 和 GIF，因此抛出 `Resource is not a supported raster image.`。这次错误不是 NAS 连接失败，也不是模型拒绝读图。

视频校验还有独立问题：空的预加载播放器被计入必读视频；先读取媒体或画面、后读取正文时，正文初始化又会清空同一页面已经取得的证据。原调用实际有九次成功取帧，仍可能被判定没有完成读取。脱敏记录见[失败原因](assets/2026-11-13-browser-source-learning-fix/diagnosis.json)。

### 现在如何读取

当前抖音视频页只从作品说明与当前播放器提取材料，登录界面、推荐、封面和控件不计为正文配图；缺少作品区域时明确失败。普通网页保留对正文容器外视频的识别，真正存在但尚未加载的视频仍阻止学习完成。

AVIF 使用浏览器实际解码，再交付完整尺寸的 PNG；尺寸和字节限制继续有效。SVG、HTML 等不支持的响应会显示实际类型，不再只给笼统报错。正文、媒体清单和画面共同使用页面身份，同页读取顺序不会丢失证据，新页面与替换后的播放器不能借用旧证据。

### NAS 能否供别人通过 Bot 使用

可以设计成别人向获授权的 Bot 发请求，由 Bot 调用 NAS 上的 MCP。使用者不必直接连 NAS，但运行 Bot 的服务必须能访问 NAS，NAS 服务要验证凭据，Bot 也要校验使用者能调用哪些工具。知道 Bot 名字或 MCP 地址本身不等于获得权限。

当前桌面执行器注入的是 Dravion 自身的能力、浏览器和媒体 MCP，内置服务仅监听回环地址，并按调用发放临时凭据。服务端 Tool Gateway 已有 Streamable HTTP 上游、任务／工作区令牌和 Pack 允许列表；这不等于桌面已经具备“填写任意 NAS 地址并共享给多人”的完整产品入口。

如果多人共用同一个 Bot 凭据，NAS 看到的可能都是这个 Bot 的身份。需要区分不同人的权限时，身份和授权须在服务端校验，不能只靠对话中的提示词约束。本次没有部署 NAS 或开放远程访问。

## 3. 没做完什么

本轮没有重新发送用户的视频学习请求，也没有把旧失败记录改为成功。真实页面复查已正确定位当前作品，但当时视频元数据尚未就绪；这份证据不能证明全片已分析或知识已经入库。用户若要重跑原任务，可以在新版 Bot 对原资料发送“继续学习”。

远程 NAS 接入与多人权限入口未在本轮实现，因为当前请求是询问可行性和诊断失败。实际部署还需要具体 MCP 地址、鉴权方式及共享范围；本地插件开发是另一个进行中的任务，不作为本次修复的交付内容。

## 4. 证据

### 修复前后验证

修复前的真实浏览器夹具选中 Sign in，而不是 Actual source；Swift 的九项资料学习测试有三项失败、五条断言不满足。修复后，相关 Swift 用例与真实浏览器回归全部通过。逐项结论保存在[测试记录](assets/2026-11-13-browser-source-learning-fix/tests.json)及[原始结论行](assets/2026-11-13-browser-source-learning-fix/test-conclusions.txt)。

| 验证范围 | 结果与口径 |
| --- | --- |
| SourceLearning／Browser | 17 项、2 套件通过，0.062 秒 |
| WebKit 浏览器与图表 | 6 项、2 套件通过，0.764 秒 |
| Electron 实际浏览器 | 17 项检查通过，包括 AVIF 实际解码、正文范围、三帧读取和清理 |
| 根仓库 verify | 55 个测试文件、632 项通过；测试阶段 15.79 秒 |
| 桌面类型检查 | 退出码 0 |
| 最终签名包启动验证 | 11 项检查通过，使用隔离数据；无真实模型调用，退出及夹具清理通过 |

后端测试进程硬上限为 60 秒，编译独立计时。上述数字覆盖不同范围，不能相加作为不重复用例总数；根仓库检查之后的最后调整仅涉及共享浏览器脚本和夹具，随后重新运行了相关 Swift 与真实浏览器测试。

浏览器证据使用仓内合成视频和本地生成的 12 × 8 AVIF，不调用真实模型。取帧请求为 0.5／2.5／4.5 秒，实际解码为 0／2／4 秒，符合原有一秒抽样范围。完整回执见[浏览器检查](assets/2026-11-13-browser-source-learning-fix/browser.json)与[视频帧记录](assets/2026-11-13-browser-source-learning-fix/browser.video.json)。

下面是夹具返回的一个真实解码帧，证明工具交付了图像字节，不代表模型分析了用户原视频。

![合成视频在实际解码时间两秒的画面](assets/2026-11-13-browser-source-learning-fix/browser.frame-2.jpg)

真实抖音页面的脱敏复查为：320 字、0 张正文配图、0 张不支持配图、1 个内容视频；正文与媒体页面身份一致，没有登录表单或其他系列条目。原失败资源确认为 AVIF；当时视频元数据未就绪。见[现场复查](assets/2026-11-13-browser-source-learning-fix/live-page.json)。

### 构建与安装

最终安装为 0.1.0／`20261113165355`，正式位置是 `/Applications/Dravion.app`。严格代码签名通过，安装包与已测试候选的前端和宿主摘要一致；主程序及原生宿主正在运行，没有调试参数。CUA 按正式路径只读核对，确认 Bot 聊天与输入框正常显示，历史失败仍保留。

安装前后均为 283 条消息和 118 个任务记录，消息摘要、角色／连接／模型／时段配置摘要一致，数据库完整性检查通过，运行中或未确认调用为零。旧正式版正常退出后移入废纸篓，废纸篓未清空，临时候选副本已删除。详见[安装记录](assets/2026-11-13-browser-source-learning-fix/installation.json)、[启动验收](assets/2026-11-13-browser-source-learning-fix/package-smoke.json)与[实际窗口核对](assets/2026-11-13-browser-source-learning-fix/installed-ui-check.json)。

本次独立构建目录、候选目录和测试资源已清理，正式应用保持打开。本轮四个源码／测试文件仍与验收版本一致；最后核对见[final-check.json](assets/2026-11-13-browser-source-learning-fix/final-check.json)。

| 构建产物 | SHA-256 |
| --- | --- |
| app.asar | `ba605b7b9e3c134042a42e80f16b71072cfd404c201a92ee7116a898a74263d1` |
| DravionDesktopHost | `edd74c5e0569449e51343d08f778c040620734f7169c7ddf88754cb036e18d64` |

原工作区有并行的本地插件开发。第一次候选因最后的通用网页视频范围修订被拒，第二次候选因并行源码变化被拒；两者均未安装。后续构建使用与已通过测试的 3,489 个输入完全一致的独立副本，源码摘要为 `922a28a0682f864786b55f6e1229c3dfbf4efc36be7eef8ac504eb1ec4cc7091`。恢复的文件均先核对原摘要，没有回退工作区文件或复用旧编译输出。

独立副本首次编译通过后，前端构建暴露了原清单外的共享模块依赖。按已有真实打包清单补齐后，额外记录 250 份共享代码、构建脚本及许可文件；最终 3,739 个输入在打包前后保持一致。核对了实际前端和宿主的模块清单，没有读到原工作区的并行源码。最终打包耗时 71.981 秒，独立目录首次原生编译另计 240.24 秒。

对应记录见[构建副本](assets/2026-11-13-browser-source-learning-fix/verified-source-copy.json)、[候选拒绝](assets/2026-11-13-browser-source-learning-fix/rejected-builds.json)、[依赖补齐](assets/2026-11-13-browser-source-learning-fix/isolated-build-retry.json)、[构建结果](assets/2026-11-13-browser-source-learning-fix/build.json)、[完整输入摘要](assets/2026-11-13-browser-source-learning-fix/source-inputs.json)与[实际模块核对](assets/2026-11-13-browser-source-learning-fix/bundle-input-audit.json)。

最终签名包的浅色与深色截图来自隔离测试，证明该包的聊天界面可以启动，不作为用户原视频学习成功的证据。

![最终签名包的浅色聊天界面](assets/2026-11-13-browser-source-learning-fix/app-light.png)

[深色界面截图](assets/2026-11-13-browser-source-learning-fix/app-dark.png)保留相同的隔离验证条件。原运行日志留在 `/tmp/dravion-source-reading-before/` 和 `/tmp/dravion-source-reading-after/`，随临时目录清理；本目录仅保存脱敏结果、测试结论和合成图像。

## 6. 怎么自己复核

在 macOS、已安装当前仓库依赖和 Xcode 的环境中执行以下命令。浏览器验证使用隔离夹具，不向真实员工发送消息。运行源码测试前应确认没有其他会话正在改动或构建同一工作区。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 platforms/desktop/Scripts/test.py --locked --filter 'SourceLearningTests|BrowserTests' --log /tmp/dravion-source-learning-recheck.log
env -u DRAVION_BROWSER_LIVE_ARTICLE -u DRAVION_BROWSER_LIVE_EXPECTATION DRAVION_BROWSER_EVIDENCE=/tmp/dravion-source-learning-recheck node apps/desktop-client/test/browser-electron.run.mjs
npm run typecheck -w @dravion/desktop-client
codesign --verify --deep --strict /Applications/Dravion.app
/usr/libexec/PlistBuddy -c 'Print :CFBundleVersion' /Applications/Dravion.app/Contents/Info.plist
```

独立补丁只包含本轮四个源码／测试文件，见[changes.patch](assets/2026-11-13-browser-source-learning-fix/changes.patch)。复用的打包、安装与构建副本脚本也保存于证据目录；它们会拒绝源码不一致、签名失效、应用并行变化以及运行中或未确认的业务调用。

## 7. 参考

需求来自 [R59／R82／R85／R91 的本轮细化](../requirements.md)，完成记录分别见 [E 数字员工](../milestones/E-digital-workforce.md#browser-source-learning-fix-20261113)与 [U 通用桌面](../milestones/U-universal-desktop.md#browser-source-learning-fix-20261113)。源码复用记录见[来源登记](../source-provenance.md)。

正文与图像读取位于 [RelayBrowserScript.swift](../../platforms/desktop/Sources/Relay/Browser/RelayBrowserScript.swift)，学习证据归属位于 [SourceLearning.swift](../../platforms/desktop/Sources/RelayCore/Knowledge/SourceLearning.swift)。NAS 边界依据为 [PiAgent.swift](../../platforms/desktop/Sources/RelayCore/PiAgent.swift)、[BrowserHTTP.swift](../../platforms/desktop/Sources/RelayCore/Browser/BrowserHTTP.swift)、[gateway.ts](../../apps/tool-gateway/src/gateway.ts)和 [upstreams.ts](../../apps/tool-gateway/src/upstreams.ts)。

工作区保留原分支 `desktop/scheduler-visuals` 及其他已有改动，本轮未提交或推送。
