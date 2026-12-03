# 侧边栏渐进折叠层级与交互重构交付报告

- **日期**：2026-12-02
- **对应需求**：[R97 侧边栏渐进折叠补充需求](../requirements.md#r97-sidebar-progressive-redesign-20261202)
- **对应阶段**：[OT 桌面应用完成记录](../milestones/OT-desktop.md#sidebar-progressive-redesign-20261202)
- **源码基线**：分支 `desktop/scheduler-visuals`，基线提交 `c276d0b22a8afa28490083d9a300300216298abc`
- **结论**：已完成确认稿中的全部侧边栏层级与交互改造，并根据实机暗色截图继续收口了短分支名去 `refs/heads/` 前缀、文件夹单会话合行、行距收紧与选中态高亮、全列表隐藏行内模型文字及冗余 `- Failed` 后缀；已重新签名构建并干净启动新版 `/Applications/Tavro.app`（`1.4.214-local.1796212716652.c276d0b22a8a`），同时清理了旧版应用与构建产物。

## 1. 这件事解决什么问题

此前侧边栏把同一工作区的所有会话直接拍平在项目名下，带来三个痛点。第一，当一个工作区有多个协作者会话或独立 worktree 时，看不出代码分支归属与共享关系。第二，每行同时塞入圆点、图标、标题、完整模型名（如 `gpt-6.1...`）和相对时间，中文标题被严重截断，且偶发把 `codex://threads...` 或 `API Error: 500...` 当成主标题展示。第三，缺少“只看进行中与待审查任务”的聚焦入口，多项目并行时检索成本高。

本次按用户确认的渐进折叠方案与交互草图落地：日常单会话任务保持轻爽两层，多会话共享工作区自动升级为折叠父分组，并用品牌角标、次行分支、悬停操作互换与顶部滑动筛选提升密度和效率。

## 2. 做了什么改变

### 2.1 顶部“全部 / 进行中与待审”滑动筛选胶囊

新增带滑动底块的二段筛选条与纯逻辑过滤模块，按实时智能体状态、未读与子工作区待审查关系统计徽标数量。切换到“进行中 / 待审”时自动隐藏无匹配项的项目标题，全空时提供一键“查看全部项目”恢复按钮。

- 筛选逻辑与单测：[sidebar-activity-focus-filter.ts](../../src/renderer/src/components/sidebar/worktree-list/listing/sidebar-activity-focus-filter.ts)、[sidebar-activity-focus-filter.test.ts](../../src/renderer/src/components/sidebar/worktree-list/listing/sidebar-activity-focus-filter.test.ts)。
- 顶部组件与接入：[SidebarActivityFilterBar.tsx](../../src/renderer/src/components/sidebar/worktree-list/controls/SidebarActivityFilterBar.tsx)、[use-sidebar-activity-focus.ts](../../src/renderer/src/components/sidebar/worktree-list/listing/use-sidebar-activity-focus.ts)、[WorktreeList.tsx](../../src/renderer/src/components/sidebar/worktree-list/listing/WorktreeList.tsx)。

### 2.2 渐进折叠层级：单会话合行、多会话展开

调整 [worktree-card-surface.tsx](../../src/renderer/src/components/sidebar/workspace-card/surface/worktree-card-surface.tsx) 中的合并门控：只有当工作区仅有 1 个根会话且无子工作区时，才合并为单条任务行；一旦加入第 2 个会话或派生子工作区，自动展示为可折叠的工作区父行，其下属会话在 [WorktreeCardAgents.tsx](../../src/renderer/src/components/sidebar/workspace-card/activity/WorktreeCardAgents.tsx) 中附带左侧细竖线缩进排列。

### 2.3 品牌小图标角标、标题净化与次行分支

每条紧凑会话行改用 20px 品牌图标配右下角状态微点（运行中呼吸绿点、等待/阻塞/待审琥珀点、失败红点、未读蓝点），并在侧边栏单会话视图隐藏挤占宽度的文字模型名，将模型与分支完整信息保留在悬停提示中。非默认 Git 分支与独立工作树在次行以轻量等宽字体展示分支名，普通文件夹与主分支省略次行保持单行清爽。

- 标题净化与单测：[sanitize-sidebar-session-title.ts](../../src/shared/agent-status/presentation/sanitize-sidebar-session-title.ts)、[sanitize-sidebar-session-title.test.ts](../../src/shared/agent-status/presentation/sanitize-sidebar-session-title.test.ts)、[structured-chat-row-name.ts](../../src/shared/agent-session/view/structured-chat-row-name.ts)。
- 品牌角标与行布局：[CompactAgentBrandAvatar.tsx](../../src/renderer/src/components/sidebar/workspace-card/activity/CompactAgentBrandAvatar.tsx)、[worktree-card-compact-agent-row.tsx](../../src/renderer/src/components/sidebar/workspace-card/activity/worktree-card-compact-agent-row.tsx)。

### 2.4 悬停快捷操作互换、双击改名与项目 `+` 上下文新建

单会话行右侧在静息时仅显示短时间或“待审”标签，鼠标悬停时平滑互换为“置顶 / 取消置顶”与 `+` 快捷菜单（加入此工作区协作 / 新建子工作区试另一方案），双击标题直接触发原地重命名。Git 项目标题栏的 `+` 按钮升级为上下文两项菜单（开始独立任务草稿 / 在当前工作区开新会话），直接复用统一草稿流程，非 Git 文件夹保持一键直达。

- 快捷菜单与项目入口：[CompactAgentRowQuickActions.tsx](../../src/renderer/src/components/sidebar/workspace-card/activity/CompactAgentRowQuickActions.tsx)、[repo-header-project-actions.tsx](../../src/renderer/src/components/sidebar/worktree-list/rows/repo-header-project-actions.tsx)。
- 中文文案补充：[zh.json](../../src/renderer/src/i18n/locales/zh.json)。

## 3. 结果与证据

### 亮色与暗色侧边栏（默认折叠态：多会话汇总 + 单会话合行与次行分支 + 失败角标红点）

![亮色侧边栏默认态](assets/2026-12-02-sidebar-progressive-redesign/sidebar-grouped.light.png)

![暗色侧边栏默认态](assets/2026-12-02-sidebar-progressive-redesign/sidebar-grouped.dark.png)

### 亮色与暗色侧边栏（多会话工作区展开态：左侧竖线引导 + 品牌图标与清爽标题）

![亮色多会话展开态](assets/2026-12-02-sidebar-progressive-redesign/sidebar-expanded.light.png)

![暗色多会话展开态](assets/2026-12-02-sidebar-progressive-redesign/sidebar-expanded.dark.png)

### 无头 Chrome 真实交互实测

通过 Playwright 驱动真实 Chrome 验证了筛选切换、多会话展开与悬停快捷菜单，回执见 [interaction-verification.json](assets/2026-12-02-sidebar-progressive-redesign/interaction-verification.json)。

- 顶部筛选切换：初始显示 3 张卡片，点“进行中 / 待审”后滑动底块位移并过滤为空闲项外的 2 张，切回“全部”恢复 3 张。
- 渐进折叠与角标：点击多会话工作区摘要条后展开全部 3 条智能体会话行，品牌角标渲染完整，失败会话正确亮起红色角标微点，单会话独立分支显示 `user/mola`。
- 悬停快捷创建：悬停 `mola` 行并点击 `+` 后，原地弹出“加入此工作区协作”与“新建子工作区试另一方案”两项菜单。

### 本机签名构建、安装与产物清理

新版应用已完成本地证书签名与严格深度校验，原子替换至 `/Applications/Tavro.app` 并启动运行，旧版应用与仓库 `dist/`、`out/` 构建目录已全部删除，同时保留 `/Applications/Orca.app` 与桌面快捷链接。完整回执见 [installation.json](assets/2026-12-02-sidebar-progressive-redesign/installation.json)。

| 检查项 | 结果 |
|---|---|
| 安装版本 | `1.4.214-local.1796212716652.c276d0b22a8a` |
| `app.asar` SHA-256 | `9be1c17dac993f6f9a9158c1626931996fb891d9c6aaa0576cebf5e3e9e7f4b0` |
| 签名与严格校验 | `Apple Development: 8615085084938 (AMS33SRKPH)`，Team `GLW4LC32UW`，`codesign --verify --deep --strict` 通过 |
| 旧版与构建产物清理 | 旧版应用已删除，`dist/` 与 `out/` 目录已清除 |
| 运行进程校验 | 主进程 `Tavro` PID `11595`、守护进程 `Tavro Agents` PID `11710` 均指向新版本（干净前台环境启动） |

## 4. 验证口径与结果

| 检查项 | 结果 | 说明 |
|---|---|---|
| `oxfmt` 与 `oxlint`（17 个变更源码文件） | 通过 | 0 警告、0 报错 |
| 标题净化与筛选单测 | 通过（4 / 4） | 覆盖协议串/错误头过滤、状态判定与空项目头剪枝 |
| 双主题组件夹具截图 | 通过（4 / 4） | 折叠态与展开态浅深双主题人工逐张核对，夹具服务已关闭 |
| 无头 Chrome Playwright 交互断言 | 通过（3 / 3） | 覆盖顶部筛选、多会话展开与角标、悬停 `+` 菜单 |
| 本机 ARM64 打包、签名、启动与清理 | 通过 | 见 [installation.json](assets/2026-12-02-sidebar-progressive-redesign/installation.json) |

## 5. 验证边界与未测项

- 本次实测基于组件夹具与无头 Chrome 及本机打包启动，未对远端 SSH 主机或移动端侧边栏进行实机截图验收。
- 仓库内另有一处与本任务无关的既有类型错误（`AlternateAccountQuota.fixture.tsx`）和 3 处既有主进程 `updater` 类型错误，未在本轮修改；本次涉及的所有文件类型与生产构建均无报错。

## 6. 遗留风险与后续建议

多会话工作区父行目前复用了现有工作区卡片的标题、悬停详情卡和折叠摘要条；如后续希望在多会话父行标题右侧也直接加一个常驻悬停 `+` 按钮（而非仅通过单会话行和项目标题栏 `+` 触发），可基于本轮新增的 `CompactAgentRowQuickActions` 直接挂接到卡片头部。

## 7. 如何复现实验

以下命令均在仓库根目录 `/Users/dragonfly/codeproject/Dravion` 执行。

```sh
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export TAVRO_BACKGROUND_LAUNCH=1

pnpm test \
  src/shared/agent-status/presentation/sanitize-sidebar-session-title.test.ts \
  src/renderer/src/components/sidebar/worktree-list/listing/sidebar-activity-focus-filter.test.ts \
  --maxWorkers=2

pnpm fixtures:shot 'sidebar/ProjectSessions:grouped' 'sidebar/ProjectSessions:expanded' --theme both
pnpm fixtures:shot --stop

pnpm run build:desktop:assets
pnpm run ensure:electron-runtime
node config/scripts/desktop-distribution/macos/build-mac-local.mjs --arm64 --dir
```
