# 知识库 Linear 风格 UI 优化

日期：2026-11-20。范围为 R35／R82／R87／R89 的统一桌面知识库展示层。

## 1. 结论

知识库界面已改成紧凑的查找与阅读工作台，浅色、深色和窄窗口交互均已通过隔离浏览器验收。改动保存在源码中，尚未替换日常安装的应用。最新共享工作区的全量检查有两处无关阻塞，下面单独列明。

## 2. 做完了什么

**查找更集中。** 标题旁保留一个准确总数，搜索、类型筛选和载入范围在同一工具栏。列表改成细分隔行，标题、摘要、类型、标签与更新时间有明确层级；选中行使用浅中性底色与侧边标记。概览保留类型入口和最近更新，删除重复大数字与实现说明。

**阅读空间更完整。** 列表和正文分别滚动，阅读操作固定在上方。正文使用更清晰的字号、行距和段落层次，支持原有 Markdown、表格、代码块、编辑、删除和聊天旁阅读。新建知识也在同一个阅读区域完成，不挤压整页布局。

**窄窗口可直接阅读。** 内容区域不足 640 像素时，列表和正文切换显示；返回列表后恢复原来的滚动位置与焦点。较小视口的主要按钮至少 44 像素高，减少动态设置沿用应用现有规则。

**状态更准确。** 65 条知识仍只载入最近 60 条，局部搜索范围始终明确。没有匹配结果与真正空库分别显示；过滤不会卸载正在编辑的正文。保存失败显示实际错误并保留草稿。

代码复用现有 KnowledgePage、Form、Action、ReactMarkdown、图标和主题变量，没有引入新依赖或另建知识 Store。样式从通用文件移到知识库专用文件，同时移除旧知识库样式；原有员工页面样式保留。

## 3. 验证限制

最新桌面完整类型检查停在其他任务的 `apps/desktop-client/test/workspace-opencode-quality.live.test.ts:94`：测试读取 `changes.files`，当前契约字段为 `edits`。本轮没有修改该文件；针对 renderer、shared 及既有声明文件的独立类型检查通过。此项由对应任务修复后复跑，用户无需补充信息。

最新 `npm run verify` 通过边界和许可证检查后，因共享工作区的架构清单过期而停止。错误指向 `docs/architecture/evidence/p0-source-inventory.json`。本轮较早的全仓验证曾有 1,152 项通过、6 项跳过，但那是其他任务继续改动前的结果，不能代替最新检查。应由相关架构变更更新清单后再跑总验证。

这次使用真实 Chrome、HTTP、WorkspaceRuntime 和临时 SQLite，全部资料为隔离样例。没有调用真实模型、修改个人知识数据或替换日常安装包；未验收 Windows、Linux 以及安装后的桌面壳。来源、历史、合并与撤销等后端扩展没有作为本次 UI 新增功能申报。

## 4. 证据

以下截图来自实际构建的前端，通过真实宿主读取和保存隔离数据，能够证明页面布局与交互，不代表日常安装包已经更新。

浅色阅读区：

![浅色知识库阅读区](assets/2026-11-20-knowledge-linear-ui/knowledge-reader-light.png)

深色阅读区：

![深色知识库阅读区](assets/2026-11-20-knowledge-linear-ui/knowledge-reader-dark.png)

窄窗口从列表进入正文后，保留顶部返回和编辑入口：

![窄窗口阅读](assets/2026-11-20-knowledge-linear-ui/knowledge-reader-narrow.png)

验证记录区分本次通过的项目与共享工作区的失败项。知识相关 3 个测试文件、16 项测试通过；7 组浏览器验收通过；18 处浅深色文字对比度最低为 5.23:1，页面异常为零。

| 检查 | 结果与范围 |
| --- | --- |
| 知识库针对性测试 | 16 项通过，覆盖展示辅助、知识保存及回执 |
| Renderer 类型检查 | 通过；包含共享契约和既有供应商声明 |
| 独立 Vite 构建 | 通过，15.94 秒；仍有既有 Zod 注解和大 chunk 提示 |
| 浏览器验收 | 7 组通过；1440、1024、768、414、375 像素视口 |
| 完整桌面类型检查 | 被无关 OpenCode 测试字段错误阻塞 |
| 最新全仓验证 | 被架构清单过期阻塞 |

[验证汇总](assets/2026-11-20-knowledge-linear-ui/validation.json)、[原始检查输出](assets/2026-11-20-knowledge-linear-ui/validation-output.txt)、[浏览器检查与源码指纹](assets/2026-11-20-knowledge-linear-ui/ui-smoke.json)、[清理结果](assets/2026-11-20-knowledge-linear-ui/cleanup.json)均保存在报告目录。

还保留了[概览](assets/2026-11-20-knowledge-linear-ui/knowledge-overview-light.png)、[空库](assets/2026-11-20-knowledge-linear-ui/knowledge-empty.png)、[无搜索结果](assets/2026-11-20-knowledge-linear-ui/knowledge-no-results.png)、[编辑](assets/2026-11-20-knowledge-linear-ui/knowledge-edit.png)、[保存失败](assets/2026-11-20-knowledge-linear-ui/knowledge-save-error.png)和[窄窗口列表](assets/2026-11-20-knowledge-linear-ui/knowledge-list-narrow.png)截图。

验收前后 HTML／JS／CSS 整体指纹一致：`5aa5c60e24b99f34e09eabe31cd64f3667d610ca4d2ef84f15c8986066c62372`。浏览器、宿主、Runtime 和临时目录已清理。失败尝试保留在本机 `.build/knowledge-linear/`，随构建目录清理，不作为永久成功证据。

## 5. 自己复核

前置条件为仓库依赖已安装、Node.js 22 以上以及本机 Chrome。以下命令只使用隔离数据，浏览器结束后自动关闭并删除临时工作区；重复运行会覆盖本报告目录里的验收截图，也可通过 `DRAVION_SMOKE_OUTPUT` 指定其他目录。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run build:ui --workspace @dravion/desktop-client -- --outDir .build/knowledge-linear/renderer
DRAVION_SMOKE_RENDERER=/Users/dragonfly/codeproject/Dravion/apps/desktop-client/.build/knowledge-linear/renderer \
  node --import tsx apps/desktop-client/scripts/smoke-knowledge-linear.ts
```

独立类型检查配置也已保存在证据目录，可复制回预期路径后重跑：

```sh
mkdir -p .build/knowledge-linear
cp docs/reports/assets/2026-11-20-knowledge-linear-ui/renderer-typecheck-config.json .build/knowledge-linear/tsconfig.renderer.json
npm exec -- tsc --noEmit -p .build/knowledge-linear/tsconfig.renderer.json
```

## 6. 参考

本次沿用[此前的简洁设计记录](../research/2026-11-18-independent-app-design.md)、[R87 总数边界](2026-11-12-knowledge-summary-count.md)和现有 WorkspaceRuntime 权威。完成记录见 [K 知识库阶段](../milestones/K-knowledge-base.md)与 [U 统一桌面阶段](../milestones/U-universal-desktop.md)。

主要实现为 `apps/desktop-client/renderer/knowledge.tsx`、`apps/desktop-client/renderer/knowledge.css`；`DravionExtension.tsx` 引入专用样式。验收脚本为 `apps/desktop-client/scripts/smoke-knowledge-linear.ts`。本次局部前后差异另存为 [knowledge-ui.diff](assets/2026-11-20-knowledge-linear-ui/knowledge-ui.diff)，避免把共享工作区其他任务的改动算入本轮成果。
