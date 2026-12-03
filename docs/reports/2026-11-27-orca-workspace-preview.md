# Orca 工作台里的 Dravion 会话

2026-11-27，R97 桌面界面预览。

## 现在能看到什么

这版让 Orca 同时承载工作台和聊天。左栏先列项目与工作树，下方能直接找到员工、私人助手和项目群。聊天底部保留 Dravion 的输入区、权限、翻译和模型选择。[打开交互预览](assets/2026-11-27-orca-workspace-preview/index.html)

![浅色工作台，左侧为项目和员工，中间是会话与输入区，右侧为文件树](assets/2026-11-27-orca-workspace-preview/workspace-light.png)

## 可以怎么试

在 Codex 输入框写半句话，点回复里的文件，关闭文件标签，刚写的内容仍在。也可以切到 Claude 留另一条草稿，再回到 Codex。[文件标签截图](assets/2026-11-27-orca-workspace-preview/file-tab.png)

点输入区右下角的模型可以调推理等级，点菜单中的账号名称可以换示例账号。截图展示切换到个人账号后的深色窗口。[模型与账号截图](assets/2026-11-27-orca-workspace-preview/model-dark.png)

## 范围与验证

这是在浏览器里运行的本地交互原型。会话和账号是示例，文件内容来自构建时的仓库快照，草稿保存在页面内存中。正式桌面宿主和真实任务执行属于安装版集成工作。

Playwright 在离线 Chrome 中通过了 7 组检查，包括文件返回、员工草稿隔离、账号与模型切换、浅深色和 560 像素窄窗。桌面截图来自 1360 × 810 像素视口，浏览器记录到 0 次外部 HTTP 请求和 0 个页面错误。[验证记录](assets/2026-11-27-orca-workspace-preview/verification.json)

把此前已下载的两份上游源码归入项目校验脚本读取的许可登记表后，`npm run verify` 通过。仓库测试有 2123 项通过、10 项跳过。[仓库验证回执](assets/2026-11-27-orca-workspace-preview/repository.json) · [来源登记](../source-provenance.md#已有导入与依赖记录)

## 复核与来源

下载或直接打开上面的 HTML 就能试用。在已安装仓库依赖与 Google Chrome 的机器上，从仓库根目录运行以下命令，可以重建预览并重新截图。

```sh
node docs/reports/assets/2026-11-27-orca-workspace-preview/build.mjs
node docs/reports/assets/2026-11-27-orca-workspace-preview/verify.mjs
```

预览复用了 Orca 的用户消息气泡、执行时长格式和导航栏宽度，以及 Dravion 的输入区样式和可操作的模型选择器。窗口其余部分根据 Orca 已有布局制作。[Orca 消息气泡](../../platforms/orca/src/renderer/src/components/native-chat/messages/rows/NativeChatUserBubble.tsx) · [Dravion 模型选择器](../../apps/desktop-client/renderer/SourceModelMenu.tsx) · [预览源码](assets/2026-11-27-orca-workspace-preview/workspace.tsx) · [阶段记录](../milestones/OT-desktop.md#完成记录)
