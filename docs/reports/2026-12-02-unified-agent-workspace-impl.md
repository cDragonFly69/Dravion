# UA 统一「新建智能体」入口、按需建树与子工作区审查合并交付报告

日期：2026-12-02
范围：UA0 至 UA4（统一入口、草稿按需建树、待审查流转、子工作区本地合并与自动合并门控）
结论：核心代码、真实 Git 合并回归、组件浅深色截图、签名 macOS 安装包替换以及旧版清理均已完成，新版 `/Applications/Tavro.app` 已正常打开运行。

## 1. 一句话结论

统一「新建智能体」入口、先草稿后按需建树、智能体完成后自动转「待审查」，以及子工作区回并父工作区的审查和自动合并规则门控已经全部进入源码、打包签名并安装到正式应用目录。旧版应用已移入系统废纸篓，临时构建目录中的旧副本已清理，新版应用已经成功启动。目前仅剩配对远程主机的跨机联调尚未执行。

## 2. 做完了什么

改动全部建立在现有工作区与结构化会话底座之上，没有引入第二套目录或分支存储。

**统一「新建智能体」入口与四种代码使用方式。** 侧栏项目行右侧加号和工作区右键「新建子工作区」统一进入轻量会话草稿，顶部提供「继续当前任务」「开始独立任务」「加入任务协作」和「独立子工作区」四种方式，并保留「高级选项」直达原弹窗。非 Git 文件夹项目自动隐藏依赖 Git 分支的选项，避免误导。实现落在 `src/shared/workspace/creation/agent-launch-code-mode.ts`、`src/renderer/src/components/worktree-creation/DraftAgentLaunchBar.tsx`、`src/renderer/src/components/sidebar/worktree-list/rows/header-create-workspace-target.ts` 和 `src/renderer/src/components/sidebar/workspace-actions/context-menu/use-worktree-context-menu-commands.ts`。

**草稿按需建树与单飞防重。** 独立任务与独立子工作区打开时只建立本地草稿状态，不执行 Git 命令、不创建磁盘目录，关闭草稿零残留。用户在草稿里写完第一条消息并发送时，系统才以单飞锁自动创建分支与工作树，并在子工作区模式下自动绑定父工作区及其基准分支；若建树失败，保留草稿正文与附件并支持「返回草稿修改」或重试。共用已有工作区的两种模式在发送或点击「直接进入会话」时直接复用原工作区创建新会话。实现落在 `src/renderer/src/lib/workspace/creation/draft-agent-session-flow.ts`、`src/renderer/src/lib/workspace/creation/draft-agent-session-submit.ts`、`src/renderer/src/lib/workspace/creation/worktree-creation-flow.ts` 和 `src/renderer/src/components/worktree-creation/PendingNativeChatCreation.tsx`。

**完成转「待审查」与子工作区本地合并。** 智能体正常结束一轮回复、工作区存在改动且同工作区无其他活跃智能体时，自动将工作区状态更新为既有的 `in-review`（不覆盖手动标为已完成或失败中断的回合）。宿主侧新增子工作区合并回父工作区的 Git 操作，前置检查父子脏树与冲突态，支持普通合并、仅快进和压缩合并三种策略，并在源码控制面板提供「子工作区审查」操作条；远程主机缺少新接口时明确提示不支持，不静默回退本机。实现落在 `src/main/git/source-control/mutations/child-worktree-merge.ts`、`src/main/ipc/filesystem/source-control/filesystem-git-commit-handlers.ts`、`src/renderer/src/runtime/source-control/git/child-worktree-merge-client.ts`、`src/renderer/src/store/slices/agent-status/review/workspace-in-review-observer.ts` 和 `src/renderer/src/components/right-sidebar/source-control/child-merge/ChildWorktreeMergeBanner.tsx`。

**可配置自动合并规则与确定性门控。** 子工作区自动合并默认关闭，用户可在源码控制审查条的「自动合并规则」中按项目显式开启，配置是否要求验证测试通过以及父子工作树干净。规则触发时由确定性门控逐项核对，任意一项不满足（例如父工作区有未提交改动、父工作区有活跃智能体、缺少通过的测试结果或合并会产生冲突）都停留在「待审查」并展示具体阻塞原因，发生冲突时自动安全回滚。实现落在 `src/shared/workspace/review/child-worktree-merge-types.ts` 和 `src/renderer/src/lib/workspace/review/child-worktree-auto-merge-settings.ts`。

## 3. 没做完什么

**未执行配对远程主机的跨机实测。** 远程主机路由客户端已实现不支持旧版主机时的显式拒绝，但本次环境没有连接真实配对远程服务器，仅验证了本地 IPC 与 Web 降级分支。后续连接远程主机后需再跑一次远端冒烟。

**全仓 Node 类型检查存在三处既存报错。** 运行 `pnpm tc:node` 时，`src/main/updater/lifecycle/updater-install-execution.ts` 和 `src/main/updater/mac-install/updater-mac-install-preflight.ts` 报出三处既有更新器类型错误，与本次改动无关；本轮新增和修改的全部主进程与预加载文件均无类型报错。

**原生 Swift 辅助程序未重编 x86_64 目标。** 本机 macOS 工具链缺少 `x86_64` Swift 兼容库，执行多架构 Swift 辅助程序编译会在 `x86_64` 链接步骤报错，因此本次 ARM64 打包复用现有已验证的原生辅助程序二进制；不影响本机 Apple Silicon 使用。

## 4. 证据

### 测试与静态检查

3 个测试文件共 11 项测试全部通过，耗时 1.05 秒。其中 `agent-launch-code-mode.test.ts` 验证文件夹项目过滤、默认模式、跨主机/跨仓库父级校验、单飞物化防重与分支名安全清洗；`child-worktree-merge-types.test.ts` 验证待审查流转和自动合并门控；`child-worktree-merge-real-git.test.ts` 在真实临时 Git 仓库与真实 worktree 上验证快进合并、压缩合并、父子脏树拒绝、冲突自动回滚以及冲突现场保留。全部 34 个改动与新增文件的 `oxfmt`、`oxlint` 和 `pnpm tc:web` 均以退出码 0 通过。

```sh
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
timeout 60 pnpm test \
  src/shared/workspace/creation/agent-launch-code-mode.test.ts \
  src/shared/workspace/review/child-worktree-merge-types.test.ts \
  src/main/git/source-control/mutations/child-worktree-merge-real-git.test.ts \
  --maxWorkers=2
timeout 120 pnpm tc:web
```

### 构建与安装

`pnpm run build:desktop:assets` 与 `node config/scripts/desktop-distribution/macos/build-mac-local.mjs --arm64 --dir` 构建并签名通过。使用 `.dravion/macos-signing-identity.json` 固定的开发证书（`Apple Development: 8615085084938 (AMS33SRKPH)`，Team `GLW4LC32UW`）完成深度严格签名校验，并原子替换到 `/Applications/Tavro.app`。

- 新安装版本：`1.4.214-local.1796199996460.c276d0b22a8a`
- ASAR SHA-256：`3273ea6cb45d9dd23e28b7e3089cd38fd9e577128791193fb902599fc3cbc7c3`（已核对包内包含 `git:mergeChildWorktree`）
- 旧版清理：原 `/Applications/Tavro.app`（`1.4.214-local.1796199488713.c276d0b22a8a`）正常退出后已移至系统废纸篓 `/Users/dragonfly/.Trash/Tavro-old-1.4.214-local.1796199488713.app`，`dist/mac-arm64/Tavro.app` 临时构建副本已删除；保留上游 `/Applications/Orca.app` 与桌面快捷方式 `~/Desktop/Tavro.app`
- 启动确认：已打开 `/Applications/Tavro.app`，主进程（PID `35800`）和对应版本终端宿主进程（`1.4.214-local.1796199996460.c276d0b22a8a`）均正常运行；完整安装回执见 `docs/reports/assets/2026-12-02-unified-agent-workspace-impl/installation.json`

### 截图

以下截图由离屏生产组件夹具生成，位于 `docs/reports/assets/2026-12-02-unified-agent-workspace-impl/`（共 10 张浅深色图片）。这些截图证明真实 React 组件与主题令牌下的排版、对比度和状态展示正确，不替代打包后完整窗口的端到端点击验收。

![浅色主题下 Git 项目的统一新建智能体入口](assets/2026-12-02-unified-agent-workspace-impl/worktree-creation__DraftAgentLaunchBar--gitProjectIndependent.light.png)

![深色主题下独立子工作区模式及父分支基准](assets/2026-12-02-unified-agent-workspace-impl/worktree-creation__DraftAgentLaunchBar--childWorkspaceSolution.dark.png)

![浅色主题下非 Git 文件夹项目自动隐藏子分支选项](assets/2026-12-02-unified-agent-workspace-impl/worktree-creation__DraftAgentLaunchBar--folderProjectShared.light.png)

![浅色主题下子工作区待审查与合并回父工作区操作条](assets/2026-12-02-unified-agent-workspace-impl/right-sidebar__source-control__child-merge__ChildWorktreeMergeBanner--readyToMerge.light.png)

![深色主题下自动合并被脏父工作区和缺少测试结果阻塞](assets/2026-12-02-unified-agent-workspace-impl/right-sidebar__source-control__child-merge__ChildWorktreeMergeBanner--autoMergeBlocked.dark.png)

## 6. 怎么自己复核

在仓库根目录准备 Node 24、pnpm 12.18.0 与项目依赖后，执行以下命令即可复现 11 项测试、Web 类型检查、10 张组件截图与 Electron 生产构建。

```sh
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export TAVRO_BACKGROUND_LAUNCH=1
timeout 60 pnpm test \
  src/shared/workspace/creation/agent-launch-code-mode.test.ts \
  src/shared/workspace/review/child-worktree-merge-types.test.ts \
  src/main/git/source-control/mutations/child-worktree-merge-real-git.test.ts \
  --maxWorkers=2
timeout 120 pnpm tc:web
timeout 180 pnpm fixtures:shot worktree-creation/DraftAgentLaunchBar right-sidebar/source-control/child-merge/ChildWorktreeMergeBanner --theme both
pnpm fixtures:shot --stop
timeout 300 pnpm run build:electron-vite
```

## 7. 参考

- 阶段文档与完成记录：`docs/milestones/UA-unified-agent-workspace.md` 第 8 节
- 架构决策：`docs/decisions.md`（`ADR-083`）
- 需求追踪：`docs/requirements.md`（`r97-unified-agent-workspace-20261202`）
- 呈现规范：`docs/reporting.md`

---

本轮改动留在当前工作区分支 `desktop/scheduler-visuals`，未自动创建 Git 提交或替换系统安装版 App。
