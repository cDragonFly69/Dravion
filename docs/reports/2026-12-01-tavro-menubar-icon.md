# R97 Tavro 菜单栏图标修复报告

日期：2026-12-01  
范围：OT 桌面阶段，macOS 菜单栏模板图与品牌同步  
结论：源码资源已换成 Tavro T 字标；当前安装包仍含旧图，尚未替换。

## 1. 一句话结论

菜单栏资源已从 Orca 图形改为 Tavro T 字标，浅色和深色外观继续由 macOS 自动着色。你截图中的运行版本还没更新，安装包替换需要单独完成。

## 2. 做完了什么

**修正旧图原因。** 之前只把菜单栏 PNG 文件名改成了 Tavro，图形本身没有随品牌更新，所以应用仍显示旧标志。现在 1×与 Retina 模板图都从 Tavro 标准 T 字标生成，并接入现有图标同步命令。

**保留原生显示。** 图像保留透明蒙版，macOS 继续按系统浅色或深色外观着色。Windows 托盘图和菜单操作没有改动。

## 3. 没做完什么

**安装包还没替换。** `/Applications/Tavro.app` 中的两张菜单栏图与新资源哈希不同，因此运行中的应用仍会显示旧图。此前自动审查拒绝了使用有效签名身份构建并替换安装包的操作；此前授权没有包含本机签名构建。需要你明确授权后，我才能保留当前安装作回滚、构建签名 arm64 包并替换启动。

## 4. 证据

`pnpm build:menubar-icon` 依据 `assets/brand/tavro-mark.svg` 导出 22×14 和 44×28 PNG；`pnpm build:icons` 将两张图同步到 Electron 使用的菜单栏资源路径。像素检查确认尺寸、透明蒙版和资源拷贝一致。

限定变更门禁运行 53 项检查，32 项通过、21 项失败。失败来自已有更新器 TypeScript 冲突、迁移与阻塞操作 ratchet、过期本地化目录和旧 README 链接等，错误没有指向本轮图标脚本或资源；格式、Oxlint 与变更代码质量检查通过。临时索引验证后真实 Git 索引哈希未变，临时仓库已清理。[门禁摘要](assets/2026-12-01-tavro-menubar-icon/changed-gate-result.json) · [完整输出](assets/2026-12-01-tavro-menubar-icon/changed-gate-output.txt)

[资源校验回执](assets/2026-12-01-tavro-menubar-icon/asset-validation.json) · [浅深色外观预览](assets/2026-12-01-tavro-menubar-icon/appearance-preview.png)

预览以浅色和深色底色合成模板蒙版，说明标志形状与系统着色效果，不是实际 macOS 菜单栏截图。校验同时记录了当前安装文件与新资源哈希不同。

```sh
pnpm build:menubar-icon
pnpm build:icons
pnpm exec oxfmt --check config/scripts/desktop-distribution/branding/render-macos-menu-bar-icons.mjs config/scripts/desktop-distribution/branding/sync-app-icons.mjs package.json assets/brand/README.md docs/requirements.md docs/milestones/OT-desktop.md docs/reports/2026-12-01-tavro-menubar-icon.md
pnpm exec oxlint config/scripts/desktop-distribution/branding/render-macos-menu-bar-icons.mjs config/scripts/desktop-distribution/branding/sync-app-icons.mjs
```

## 5. 需要你决定的问题

是否授权我构建签名 arm64 版并替换、启动 `/Applications/Tavro.app`？保留现有安装作回滚后，新菜单栏图才会出现在你正在使用的 Tavro 中。

## 6. 怎么自己复核

在仓库根目录、使用 Node 24 与 pnpm 12.18.0，运行下面两条命令即可重新生成并同步菜单栏资源。应用本身须重建安装后才会采用这些资源。

```sh
cd /Users/dragonfly/codeproject/Dravion
pnpm build:menubar-icon
pnpm build:icons
```

## 7. 参考

- [OT 桌面完成记录](../milestones/OT-desktop.md#tavro-menubar-icon-20261201)
- [R97 需求](../requirements.md#r97-tavro-menubar-icon-20261201)
- [Tavro 品牌资产](../../assets/brand/README.md)
- [此前品牌统一报告](2026-11-29-tavro-brand.md)

---

源码和生成资源留在 `desktop/scheduler-visuals` 分支，没有提交或推送。本轮没有签名构建，也没有修改当前安装。
