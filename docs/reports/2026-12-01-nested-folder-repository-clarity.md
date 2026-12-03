# R97 侧栏文件夹项目与 Git 仓库层级优化报告

日期：2026-12-01  
范围：OT 桌面阶段，侧栏项目组与仓库身份提示  
结论：文件夹项目组和其中的 Git 仓库能清楚区分，同时保留各自的工作区入口。

## 1. 一句话结论

侧栏现在用不同的类型标签和树形层级标明“pipinew1 是文件夹，pipinew 是其中的 Git 仓库”，不再把两者看成重复项目。

## 2. 做完了什么

**明确对象类型和层级。** 文件夹项目组显示“文件夹”标签，内层仓库显示“Git 存储库”标签，并用树形连接线和缩进标出从属关系。名称仍只显示目录名；悬浮时可查看完整路径。

**避免错误归类。** 只有同一执行主机、Git 仓库路径严格位于文件夹路径内时才显示仓库标签与连接线。同路径、跨主机、普通文件夹仓库和无匹配路径都不显示从属关系。父文件夹和仓库保留原来的独立折叠与打开行为；实现位于 `src/renderer/src/components/sidebar/worktree-list/rows/SectionHeader.tsx` 和 `project-header-identity.tsx`。

## 3. 没做完什么

本轮完成了源码和离屏组件夹具验证，没有重建、签名或更新已安装的 Tavro，因此当前安装版仍显示旧界面。要在应用中看到变化，需要基于当前源码重新构建并安装。

## 4. 证据

下面的夹具使用侧栏的真实分组行，复现外层文件夹、活动文件夹工作区、内层仓库和另一个独立项目。宽侧栏为 312 像素，窄侧栏为 252 像素；截图证明标签、缩进和连接线能在浅色、深色及窄宽度下看清，不代表已安装应用行为。

![宽侧栏中的文件夹、工作区和内层仓库](assets/2026-12-01-nested-folder-repository-clarity/nested-folder-repository-light.png)

![深色宽侧栏中的文件夹与仓库层级](assets/2026-12-01-nested-folder-repository-clarity/nested-folder-repository-dark.png)

![252 像素浅色窄侧栏仍显示类型和层级](assets/2026-12-01-nested-folder-repository-clarity/nested-folder-repository-narrow-light.png)

![252 像素深色窄侧栏仍显示类型和层级](assets/2026-12-01-nested-folder-repository-clarity/nested-folder-repository-narrow-dark.png)

四张夹具截图均成功渲染，宽窄布局都能看到文件夹与 Git 仓库的类型标签、树形连接线、活动文件夹工作区和独立项目。格式检查、Oxlint、`pnpm tc:web`、changed-code quality、设计系统类名和导入边界检查均通过。

完整增量门禁有 10/31 项失败，失败路径不涉及本次侧栏改动：主进程 updater 类型、layout-writer / legacy-relay / recurring-timer / main-blocking API ratchet、其他目录的本地化覆盖与目录检查、React compiler ratchet，以及临时索引上的 `:has()` CSS 扫描。隔离运行保留了真实 Git 索引（SHA-256 `a4481fa8527a5433a54ad68da75f946ffefe77f57ffb30c92cc34f13ece64bc0`）并清理了临时索引；具体诊断见[增量门禁输出](assets/2026-12-01-nested-folder-repository-clarity/scoped-gate-output.txt)和[结果记录](assets/2026-12-01-nested-folder-repository-clarity/scoped-gate-result.json)。

## 6. 怎么自己复核

在仓库根目录、Node 24 与 pnpm 12.18.0 环境中运行：

```sh
PATH="$PWD/.dravion/orca-toolchain/node_modules/node/bin:$PWD/node_modules/.bin:$PATH" \
TAVRO_BACKGROUND_LAUNCH=1 ORCA_BACKGROUND_LAUNCH=1 timeout 900 \
  .dravion/orca-toolchain/node_modules/node/bin/node \
  .dravion/orca-toolchain/node_modules/pnpm/bin/pnpm.mjs fixtures:shot \
  'sidebar/worktree-list/rows/ProjectHeaderIdentity:nestedFolderRepository*' \
  --theme both --out docs/reports/assets/2026-12-01-nested-folder-repository-clarity
```

该夹具复用真实侧栏分组构造器，并覆盖 312 像素和 252 像素宽度。命令会启动本地截图服务，完成后用同一运行时执行 `fixtures:shot --stop` 关闭服务。增量门禁的隔离运行入口、目标文件和原始输出分别见[门禁脚本](assets/2026-12-01-nested-folder-repository-clarity/scoped-gate.mjs)、[目标文件](assets/2026-12-01-nested-folder-repository-clarity/source-files.json)和[门禁输出](assets/2026-12-01-nested-folder-repository-clarity/scoped-gate-output.txt)。

停止截图服务：

```sh
PATH="$PWD/.dravion/orca-toolchain/node_modules/node/bin:$PWD/node_modules/.bin:$PATH" \
  .dravion/orca-toolchain/node_modules/node/bin/node \
  .dravion/orca-toolchain/node_modules/pnpm/bin/pnpm.mjs fixtures:shot --stop
```

## 7. 参考

- [OT 桌面完成记录](../milestones/OT-desktop.md#nested-folder-repository-clarity-20261201)
- [R97 侧栏层级辨识要求](../requirements.md#r97-nested-folder-repository-clarity-20261201)
- [项目标题目录名实现](../reports/2026-12-01-current-project-folder.md)

---

源码、截图和报告留在当前工作区，没有提交或推送，也没有更新已安装的 Tavro。
