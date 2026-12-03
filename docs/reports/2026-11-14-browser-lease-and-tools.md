# U 浏览器误撤权、读取超时与外部工具接入

日期：2026-11-14。范围：R59／R82／R91／R95，继续「排查并修复员工回复缓慢问题」中的浏览器报错反馈。

## 1. 一句话结论

已修复并安装导致页面工具误报 401、正文已出现却仍等待超时的本机缺陷。修复版已重新打开，聊天、员工和模型配置保留；REA 与 Craft Anything 的接入方式已核实，本次没有安装这两个外部工具。

## 2. 做完了什么

**iframe 更新不再撤销主页面授权。** 原事件处理没有检查 `isMainFrame`，嵌入播放器或其他 iframe 更新地址时，会清空主页面工具租约。原生 MCP 又把失效租约统一返回为 HTTP 401，所以截图中的错误不一定代表模型账户或 API key 过期。

现在只在主页面导航时触发该撤权。用户接管、关闭、切换会话、隐藏页面和停用插件继续撤权。已知页面撤权返回带原因的 MCP 工具错误；未知或已释放的凭据继续返回 401。原因跟随原调用保存，不会被下一轮“员工已连接”的状态覆盖。

**正文就绪后即可读取。** 原 `loadURL` 等待整页及子资源加载，10 秒后统一失败。Electron 的 `executeJavaScriptInIsolatedWorld` 也会等待 `did-stop-loading`，因此只调整导航等待仍然不够；这一机制已核对[官方源码](https://github.com/electron/electron/blob/main/lib/browser/api/web-contents.ts#L44)。

现在以主文档就绪为准，在现有页面的隔离执行环境运行固定脚本，不另开浏览器或远程调试端口。图片、视频仍由对应工具真实读取；正文可读不代表学习完成。接管时取消未完成导航，旧导航迟到的结果不能覆盖新页面。

**两个外部工具应作为受管 MCP 进程接入。** 员工继续使用 Dravion 原有模型和调度，宿主按本轮目录、工具白名单和权限注入工具。只运行上游 setup 或修改全局 Codex／Pi 配置，不会自动进入 Dravion 每轮生成的隔离配置。

| 工具 | 建议运行方式 | 当前缺口 |
| --- | --- | --- |
| REA | 固定版本 Node 进程：`node /绝对路径/scripts/rea.mjs mcp` | 已有 6.8.0 源码，缺 Pack 清单、runner 和桌面注入适配 |
| Craft Anything | 独立 CLI：`craft-anything-cli mcp --all-tools --restricted`，再由宿主筛选允许工具 | 用户指定的 `storytold/craft-anything` 尚未导入；当前七类本地插件不接受任意外部 MCP 命令 |

REA 继续放在 `packs/rea/upstream/`，Craft 源码应放入 `packs/craft-anything/upstream/`。无需为了分析工具启动 Craft 的 rebuild 或第二套 Agent 流程。构建命令、依赖、许可和验收方式见[接入调研](../research/rea-craft-anything-2026-11-14.md)，依据为[REA 安装文档](https://github.com/morluto/rea/blob/main/docs/getting-started/installation.md)和[Craft CLI 源码](https://github.com/storytold/craft-anything/blob/main/apps/craft-anything-cli/src/main.rs)。

## 3. 验证边界

修复针对已复现的本机缺陷，不能保证外站断网、登录失效、主页面跳转或用户主动接管永远不发生。截图没有完整导航事件记录，不能断言当时每一次 401 都由 iframe 导致。旧失败记录保留，新一轮调用使用修复后的行为。

没有向真实模型发送测试消息，也没有重放私人网页学习。速度数字来自本地页面，不是在线模型首字速度；没有降低模型、思考等级或权限。REA 与 Craft 本次是安装方式调研，没有实际注册进员工工具目录。

全仓 `npm run verify` 的测试阶段仍触及 60 秒上限。此前遇到架构清单过期，已用既有 `architecture:snapshot` 更新；边界、许可、架构、脚本检查和类型检查通过。完整测试不记为通过；无需用户改账号或配置，本次没有修改无关后端测试逻辑。

## 4. 证据

以下结果来自最终源码或最终签名包。长日志留在 `/tmp/dravion-browser-*-20261114.log`，可随临时目录清理；关键结果、准确差异和指纹已保存到本报告资产目录。

| 验证 | 结果 |
| --- | --- |
| [浏览器实际执行](assets/2026-11-14-browser-lease-and-tools/browser.json) | 23 项通过；慢图片样例主文档 5 ms 就绪、学习授权 62 ms；真实无响应文档在 10009 ms 失败 |
| [测试与验证摘要](assets/2026-11-14-browser-lease-and-tools/validation.json) | 原生 90 项、桌面 403 项通过；全仓测试超时保留 |
| 原生 MCP HTTP 测试 | 已知撤权返回 HTTP 200 + `isError=true`；旧 token 不恢复执行；未知及释放后的 token 返回 401 |
| [最终包验收](assets/2026-11-14-browser-lease-and-tools/packaged-flows.json) | 聊天基线 15.89 秒通过，浅深色浏览器遮挡与恢复 7.68 秒通过 |
| [实际取帧](assets/2026-11-14-browser-lease-and-tools/video.json) | 三个时间点的真实 JPEG 与内容指纹，证明取帧，不证明模型理解 |
| [安装与数据核对](assets/2026-11-14-browser-lease-and-tools/installation.json) | 前后 295 条消息、125 个 assignment，消息、模型配置及插件设置摘要一致；活动调用为 0 |

正式安装为 `/Applications/Dravion.app`，版本 `0.1.0`、构建 `20261114134819`。严格签名校验通过，安装包与候选包一致；app.asar SHA-256 为 `72ad6d1597e9a9a8dc80dda9ead69a53bc9f5c200eeee1a374f448837a563222`。旧版移入废纸篓，未清空废纸篓。

下面是真实 Electron 页面截图。图片请求故意保持未完成，正文与截图工具仍能返回；自动化断言同时确认页面仍处于资源加载状态。

![慢图片未阻挡主文档读取](assets/2026-11-14-browser-lease-and-tools/slow-image.png)

## 6. 怎么自己复核

在修复版原会话发送“继续学习”，会建立新的页面租约。页面确实跳转、被接管或插件停用时，应显示明确撤权原因；旧消息中的失败不会被改写。

开发复现要求 macOS、本仓依赖及 Xcode。以下命令从仓库根执行；浏览器脚本只访问隔离本地页面，不调用模型，并在结束后关闭页面和进程。

```sh
DRAVION_BROWSER_EVIDENCE=/tmp/dravion-browser-review node apps/desktop-client/test/browser-electron.run.mjs
node apps/desktop-client/scripts/test-native-unit.mjs
npm test -w @dravion/desktop-client
npm run typecheck -w @dravion/desktop-client
```

## 7. 参考

需求见[需求记录](../requirements.md)，完成记录见[U 阶段文档](../milestones/U-universal-desktop.md#browser-lease-20261114)。固定脚本执行顺序复用仓内 REA 的 MIT 样例，已更新[来源登记](../source-provenance.md)，许可证随安装包交付。

主要代码在 `apps/desktop-client/electron/browser.ts`、`electron/browser-script.ts` 和 `native/Sources/DravionDesktopHost/DesktopBrowser.swift`。准确变更见[源码差异](assets/2026-11-14-browser-lease-and-tools/changes.patch)与[最终指纹](assets/2026-11-14-browser-lease-and-tools/source-fingerprints.json)。保留原分支及既有改动，未提交或推送。
