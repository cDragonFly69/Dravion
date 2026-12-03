# 聊天链接悬停目标与订阅模型按钮

两处修复都已在 2026 年 12 月 2 日本机安装的 Tavro 版本上验证。悬停「9000 入口」可看到点击会打开的完整网址，文件链接则显示绝对路径及指定的行列。订阅账号在菜单中手选当前型号后，输入框会显示紫边胶囊。[安装版核验](./assets/2026-12-02-chat-link-hover-model-selection/checks/installation.json)

## 聊天里的链接

旧安装版能打开入口，却没有在悬停时显示目标。修复后，提示直接从链接的点击目标取值。下图使用本机临时服务，端口由系统分配。提示中可以读到协议、端口、路径、查询串和 `#section-2`。[旧版截图](./assets/2026-12-02-chat-link-hover-model-selection/links/before/01-web-hover.png) · [旧版实测](./assets/2026-12-02-chat-link-hover-model-selection/links/before/result.json)

![聊天正文中「9000 入口」上方显示完整的网址](./assets/2026-12-02-chat-link-hover-model-selection/links/fixed/01-web-hover.png)

在 1440 × 960 的隐藏 Electron 窗口中，长网址完整换为四行。三个链接都能用 Tab 显示提示、Esc 关闭，移出链接也能收起。直到在点击菜单里选择打开，测试服务都没有收到请求。打开后只收到一次 GET，浏览器地址与悬停文字一致。[长网址](./assets/2026-12-02-chat-link-hover-model-selection/links/fixed/03-long-hover.png) · [实际打开的网页](./assets/2026-12-02-chat-link-hover-model-selection/links/fixed/04-opened-web.png)

「本次验证报告」的目标是工作区内的相对路径。悬停会显示解析后的完整路径及 `:7`，点击打开后编辑器光标位于第 7 行。提示沿用「设置」中「聊天」的「链接预览」开关，默认开启。[文件提示](./assets/2026-12-02-chat-link-hover-model-selection/links/fixed/02-file-hover.png) · [编辑器位置](./assets/2026-12-02-chat-link-hover-model-selection/links/fixed/05-opened-file.png) · [桌面实测记录](./assets/2026-12-02-chat-link-hover-model-selection/links/fixed/result.json)

## 图二中的订阅型号

默认型号和只选账号时，输入框显示型号文字。在型号菜单里手选 `GPT-6.1-Sol` 后，将这次选择保存到当前会话。会话创建过程中选定的型号也会保存。账号自动带入其他型号时，输入框回到纯文字。

旧聊天有成功的手选操作记录，且记录与当前型号吻合时，升级可恢复选中态。其余旧聊天保留原有型号文字，在菜单里再点一次该型号即可。两个合成订阅账号的 SQLite 与 React 联合验证覆盖了这两种旧记录、只选账号、手选当前型号、同型换号、重开数据库和自动改型。[逐步记录](./assets/2026-12-02-chat-link-hover-model-selection/model/host-render.json)

签名版分别在两个合成订阅账号里只选账号，型号都保持纯文字。在与图二相同的输入栏里点当前型号，随即出现紫边。关闭并重新启动应用后，普通聊天和带 Monaco 编辑器的 Code 侧栏都保留选中态。[只选账号](./assets/2026-12-02-chat-link-hover-model-selection/model/after/source-only-toolbar.png) · [首次选择记录](./assets/2026-12-02-chat-link-hover-model-selection/model/after/result.json) · [重开记录](./assets/2026-12-02-chat-link-hover-model-selection/model/reopen/result.json) · [Code 侧栏](./assets/2026-12-02-chat-link-hover-model-selection/model/reopen/code-reopened.png)

![订阅账号在菜单里手选当前 GPT-6.1-Sol 后的实际输入栏](./assets/2026-12-02-chat-link-hover-model-selection/model/after/first-pick-same-model-toolbar.png)

模型按钮沿用上次实现的样式。参考胶囊为 214 × 36 像素。相同文案下，品牌、副标题、强度柱和箭头位置与参考图吻合。标题和闪电边缘实测最多相差 1 像素。桌面目录型号含连字符，标题右边缘多出 7 像素。[参考图对照](./assets/2026-12-02-model-button-t3-usage/model-button-comparison.png) · [桌面像素测量](./assets/2026-12-02-model-button-t3-usage/packaged/full-status/reference-bounds.json)

## 验证范围

安装位置为 `/Applications/Tavro.app`，版本 `1.4.214-local.1796196739314.c276d0b22a8a`。系统深度签名校验通过，Mac 应用签名、ASAR 哈希和六个包内文件与桌面实测副本一致。收尾复查时，安装目录已更新到该版本。[安装签名](./assets/2026-12-02-chat-link-hover-model-selection/checks/installation.json) · [六个文件的核对结果](./assets/2026-12-02-chat-link-hover-model-selection/checks/installed-content.json) · [资源构建](./assets/2026-12-02-chat-link-hover-model-selection/checks/desktop-assets.txt)

文件与网址通过真实聊天气泡打开，订阅模型通过真实型号菜单选择。旧版生成订阅手选记录的启动请求遇到审批超时，因此迁移用例植入了两条合成旧记录，其中一条带成功手选回执，另一条只有型号。最终签名应用打开了这两条会话。测试使用隔离资料，所有测试进程均已退出。[迁移输入](./assets/2026-12-02-chat-link-hover-model-selection/model/seed/result.json) · [清理记录](./assets/2026-12-02-chat-link-hover-model-selection/model/cleanup.json)

模型与恢复逻辑的 20 项测试、聊天 Markdown 的 4 项关联测试和 Web 类型检查通过。桌面资源构建生成了主进程、preload、renderer、Web 和移动 Web 资源。整仓增量检查在查找当前分支与 `origin/main` 的共同祖先时退出。Node 类型检查仍报更新器的三个既有错误。[模型检查](./assets/2026-12-02-chat-link-hover-model-selection/model/source-checks.json) · [聊天检查](./assets/2026-12-02-chat-link-hover-model-selection/checks/links-tests.txt) · [Web 类型检查](./assets/2026-12-02-chat-link-hover-model-selection/checks/web-typecheck.txt) · [整仓增量检查](./assets/2026-12-02-chat-link-hover-model-selection/checks/check-changed.txt) · [Node 类型检查](./assets/2026-12-02-chat-link-hover-model-selection/checks/node-typecheck.txt)

「设置」里的用量总览继续使用 T3 Code 提交 `34846ca8d66b90e6da7323c447e24c2631e50cf9` 的源码，保留 MIT 许可证。此前的桌面实测使用合成的四日账单核对了 112,000 Token 和 12.50 美元。[源码登记](../source-provenance.md#t3-usage-source-20261202) · [用量交付记录](./2026-12-02-model-button-t3-usage.md)

## 自己复核

在聊天里悬停一个带端口或查询串的入口，再点击并打开，比较地址。悬停带行号的报告链接后打开文件，比较光标行。在模型菜单里选当前订阅型号，重开同一聊天，再查看 Code 输入框。

在已安装项目依赖、使用 Node 24 的 macOS 仓库根目录，可核对本次安装包内容和桌面实测记录。如果之后换了版本，哈希也会发生变化。

```sh
evidence=docs/reports/assets/2026-12-02-chat-link-hover-model-selection/checks
node "$evidence/verify-content.mjs" /Applications/Tavro.app "$evidence/package-content.json"
codesign --verify --deep --strict /Applications/Tavro.app
```

需求和阶段记录均可从仓库追溯，工作分支为 `desktop/scheduler-visuals`。[R97 需求](../requirements.md#r97-chat-link-hover-model-selection-20261202) · [OT 完成记录](../milestones/OT-desktop.md#chat-link-hover-model-selection-20261202)
