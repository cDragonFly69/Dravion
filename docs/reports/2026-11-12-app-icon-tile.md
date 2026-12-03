# 侧栏应用图标看不清修复

日期：2026-11-12
范围：侧边栏底部“应用”胶囊（`SidebarConnectApps`）的悬停底色，不改变胶囊文案、图标尺寸与浅色配色
结论：深色主题下白底座里的图标不再消失，安装版已更新到构建 `20261112205240`

## 1. 一句话结论

深色主题里把鼠标停在侧栏的“应用”（没连过应用时显示“连接应用”）胶囊上，每个应用图标会被画一块白色底座，而图标本身用的仍是深色皮肤的浅色墨水，于是白底上只剩一个空白白方块。现在白底座上的图形固定用深色，图标重新看得见。

## 2. 做完了什么

**找到了成因，不是图标素材缺失。** 胶囊在悬停和键盘聚焦时会给每个应用图标铺一块 `bg-white` 底座，目的是让彩色品牌标在深色侧栏上恢复颜色。但底座的图形颜色仍然继承胶囊的 `--color-ink`，深色皮肤下这个值是 `#f5f5f5`。实测同一个 18px 底座里，底座是 `rgb(255, 255, 255)`、图形是 `rgb(245, 245, 245)`，对比度 1.09，等于看不见；这也解释了截图里那个白方块内部还有一层几乎同色的痕迹。

**改在 Dravion 自己的样式表，没有动上游组件。** 规则加在 `apps/desktop-client/renderer/sidebar-workspace.css`：胶囊处于悬停或键盘聚焦时，把图标底座的前景色固定为 `#404040`。白色底座上的图形在两种皮肤下都该是深色，所以这条规则不区分主题；浅色皮肤本来就是深色图形，肉眼上只是从 `#1c1c1c` 变成 `#404040`，对比度 17.04 降到 10.37，仍远高于正文要求。图像类品牌标（`<img>`）保留自己的颜色，不受影响。

**补了一条回归断言。** `renderer/sidebar-workspace.test.tsx` 新增用例，要求这条规则存在，并且不能使用 `var(--color-ink)`，避免以后有人把它改回继承皮肤墨水。

**已经打进安装版。** 重建渲染层后重新打包签名，构建号 `20261112205240` 替换了 `/Applications/Dravion.app`，旧版留在 `release/previous/` 备用；原生宿主和小组件沿用上一轮已经签名好的产物，只更新了渲染层和资源。

## 3. 没做完什么

本轮只处理这一个白底座问题，没有顺带改其他图标。图标底座只在悬停和聚焦时出现，静止状态下没有白底，这是原设计（“侧栏最响的颜色不能是广告”），本轮没有改。`Dravion 功能`行右端那个 13px、50% 透明度的网络图标是刻意的弱化处理，也不是本次反馈的白方块，没有一并调整。

桌面单元测试里有一个与本次改动无关的既有问题：`test/server.test.ts` 在“超大 JSON”用例之后会抛一次未处理的 EPIPE，单独跑这个文件同样复现，本轮没有处理。

## 4. 证据

### 修复前后

下面两张图由真实隔离窗口的两次截图裁切后等比例放大三倍，鼠标悬停状态用 CDP 强制 `:hover` 固定在胶囊上，不是设计稿。上图修复前，白色底座里只有一片空白；下图修复后，GitHub 标记清晰地落在白底上。

![应用胶囊深色主题修复前后](assets/2026-11-12-app-icon-tile/apps-pill-dark-before-after.png)

浅色主题的同一位置见[浅色截图](assets/2026-11-12-app-icon-tile/apps-pill-light-after.png)，静止（未悬停）状态见[静止截图](assets/2026-11-12-app-icon-tile/apps-pill-dark-idle.png)。原始分辨率的单张图分别是[修复前](assets/2026-11-12-app-icon-tile/apps-pill-dark-before.png)和[修复后](assets/2026-11-12-app-icon-tile/apps-pill-dark-after.png)。

### 自动验证

侧栏专项 2 个文件、44 项通过；桌面端单测 22 个文件、328 项通过（另有一次与本改动无关的 EPIPE，见上一节）；`tsc --noEmit` 通过；渲染层重建 20.85 秒、写出 276 个资源文件。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run test:sidebar --workspace @dravion/desktop-client
npm test --workspace @dravion/desktop-client
npm run typecheck --workspace @dravion/desktop-client
unset NODE_OPTIONS && npm run build:ui --workspace @dravion/desktop-client
```

颜色读数、对比度、测试计数和证据清单见 [validation.json](assets/2026-11-12-app-icon-tile/validation.json)。

### 安装版

构建号 `20261112205240` 已替换 `/Applications/Dravion.app`，上一版 `20261112195641` 备份在 `apps/desktop-client/release/previous/`。深度签名校验通过，主程序与原生宿主正常启动，没有带调试参数。

下面这张图是安装版的真实截图：鼠标停在“应用”胶囊上，白色底座里的 GitHub 标记清晰可见。用户的原始反馈就发生在同一个位置，只是当时底座上的图形是近白色。

![安装版悬停状态](assets/2026-11-12-app-icon-tile/installed-hover-dark.png)

同一位置静止时的对照见[安装版静止状态](assets/2026-11-12-app-icon-tile/installed-idle-dark.png)，整个窗口见[安装版窗口截图](assets/2026-11-12-app-icon-tile/installed-window-dark.png)。包内 `app.asar` 里能直接读到 `[data-sidebar-nav=apps]:is(:hover,:focus-visible) [data-app-face]{color:#404040}`，说明修复确实进了这个安装包。

## 5. 怎么自己复核

打开客户端，切到深色主题，把鼠标停在侧栏底部的“应用”或“连接应用”胶囊上。白色底座里应该能看清应用图标，不再是空白方块；移开鼠标后底座消失，胶囊回到原来的样子，浅色主题下外观基本不变。

## 6. 参考

改动文件为 `apps/desktop-client/renderer/sidebar-workspace.css` 与 `apps/desktop-client/renderer/sidebar-workspace.test.tsx`。相关组件是 `third_party/openmausbot-ui/src/components/SidebarConnectApps.tsx`（`AppFaceIcon` 的白底座与 `group-hover/apps:bg-white`），本轮未修改上游文件，也没有更新它的补丁清单。
