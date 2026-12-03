# 思考强度区域布局压缩

## 当前结论

模型菜单中的思考强度区域已变得更紧凑，原滑杆交互与特效动画保留。源码与组件验证完成，尚未替换本机安装包。

## 做完了什么

将原本独占一行的“更快／更深入”移到滑杆下方，与“推荐”共用底行。标题、滑杆和底部提示之间的间距从 10px 缩到 4px；去掉菜单内额外的 288px 限宽，改为跟随列表宽度并保留 12px 内边距。

仅修改 `effort-slider.tsx` 的布局属性及 `effort-slider.module.css` 的 embedded 规则。独立卡片布局、滑杆轨道尺寸、拖动提交、键盘、弹簧、像素尾迹、闪光、光环和减少动态效果逻辑没有修改。

## 验证与限制

复用现有离线组件验证脚本，15 组检查通过，覆盖深浅色、拖动松手提交、取消不保存、父层拒绝、保存延迟、键盘、动画、减少动态效果、320–1440px 菜单及 300px 高短窗口。页面异常与失败资源均为 0，验证浏览器和本地服务已关闭。

最初复用脚本选中了夹具里已隐藏的旧触发按钮，改为当前可见的模型触发按钮后通过。没有为布局变更新增产品单元测试。

`pnpm run build:electron-vite` 生产构建通过，预加载校验通过，renderer 启动图为 444 个 chunk。[构建输出](assets/2026-12-01-effort-slider-layout/build-output.txt)和[本轮源码差异](assets/2026-12-01-effort-slider-layout/source-changes.diff)已保存。

增量门禁 31 项通过 22 项、失败 9 项。格式、lint、变更代码质量及设计系统检查通过；失败来自既有更新器类型、迁移和计时基线、其他页面本地化与 React Compiler，详情保留在原始输出中。完整 Electron 用户流程未验收，没有声称整仓检查通过。

## 证据

以下为真实组件夹具截图，模型数据是验证数据，不代表线上目录。它们证明布局及交互，不证明真实模型调用或已安装包更新。

![紧凑菜单](assets/2026-12-01-effort-slider-layout/menu-663.png)

![320px 窄窗口](assets/2026-12-01-effort-slider-layout/menu-320.png)

[15 组验证回执](assets/2026-12-01-effort-slider-layout/verification.json)、[深色菜单](assets/2026-12-01-effort-slider-layout/menu-1440.png)、[短窗口](assets/2026-12-01-effort-slider-layout/menu-short.png)及[门禁输出](assets/2026-12-01-effort-slider-layout/scoped-gate-output.txt)可逐项复核。

## 如何复核

使用 Node 24、pnpm 12.18.0 和本机 Chrome，在仓库根执行；脚本仅访问本地夹具，并在结束时清理自行创建的浏览器和服务。

```sh
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
TAVRO_BACKGROUND_LAUNCH=1 TAVRO_FIXTURES_BROWSER='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' timeout 180 node docs/reports/assets/2026-12-01-effort-slider-layout/verify-slider.mjs
```

## 参考

需求归属 [R97 布局压缩](../requirements.md#effort-slider-layout-20261201)，原[滑杆集成报告](2026-12-01-effort-slider-component.md)保留原动画与交互说明。本次直接调整现有组件，没有引入依赖或外部源码。
