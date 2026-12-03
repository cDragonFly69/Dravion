# R92 头像边缘空隙修复

日期：2026-11-12
范围：首页 Bot 圆形高亮的边缘贴合，不改变员工布局、头像资源或会话行为。

## 1. 一句话结论

头像与圆形高亮之间的额外空隙已消除，头像尺寸保持不变。源码和隔离界面验证已完成，没有替换已安装应用。

## 2. 做完了什么

原来的头像是 56px，高亮圆形却是 68px，每边额外外扩 6px；头像自己的圆角底板又与外圈分开着色，因此能看到一圈明显留白。

现在高亮与头像同为 56px，四边 inset 为 0。仅在 Bot 入口内去掉品牌、角色头像的独立底板，让背景由一个贴边圆形提供；没有放大头像内容，也没有修改全局头像样式。

键盘焦点改用零偏移轮廓，紧贴圆形边缘。按钮没有增加溢出裁切，状态点和工作标记仍可显示；Bot 点击区域保持 78×92px，员工行保持 16px 圆角，170ms 过渡和减少动态效果规则不变。

## 3. 没做完什么

本轮是外观修复，没有执行整包发布安装，因此已安装版本不会自动更新。Mac 原生宿主和 Windows 实机不计入本次验收；查看截图和测试记录不需要更改你的数据，也没有需要继续确认的外观分叉。

## 4. 证据

### 修复前后

下图由真实共享 React 前端的两次实测截图裁切并等比例放大得到，不是设计稿。前后头像本身大小一致，右侧去除了外扩留白和分离底板。

![头像边缘修复前后实测对比](assets/2026-11-12-avatar-edge-gap/avatar-before-after.png)

本轮使用显式 PortableRuntime／PortableFixtureRunner 隔离 Electron 窗口，只读写临时数据，不调用真实模型。截图证明前端外观和交互，不代表原生安装版验收。完整[浅色截图](assets/2026-11-12-avatar-edge-gap/sidebar-selected-light.png)、[深色截图](assets/2026-11-12-avatar-edge-gap/sidebar-selected-dark.png)和[键盘焦点截图](assets/2026-11-12-avatar-edge-gap/sidebar-keyboard-focus.png)均已保存在仓库中。

### 自动验证

先让更新后的断言检查旧样式，两项失败、26 项通过，确实能够抓住 6px 外扩和独立底板。修复后 28 项全部通过；随后保留另一项任务新增的项目卡片测试，重新执行侧栏专项，36 项全部通过。

桌面单元测试 320 项、桌面类型检查以及根仓 `npm run verify` 均通过。完整入口包括 568 项根仓测试、4 项架构审计测试、边界、许可、架构清单和根仓类型检查；测试进程均设置 60 秒硬超时。

Renderer 构建通过，用时 17.46 秒。界面专项 10 组检查通过，覆盖零 inset、零轮廓偏移、头像不缩放、员工样式不受影响、浅深色、稳定的选中悬浮状态、键盘焦点、减少动态效果、无页面异常和退出清理。

命令、退出码、测试前后计数及源码摘要见 [validation.json](assets/2026-11-12-avatar-edge-gap/validation.json)，具体界面检查见 [result.json](assets/2026-11-12-avatar-edge-gap/result.json)，实际尺寸与颜色见 [visual-states.json](assets/2026-11-12-avatar-edge-gap/visual-states.json)。调试端口 49378 已关闭，本次隔离数据、缓存和窗口均已清理。

## 6. 怎么自己复核

查看对比图即可复核边缘差异。代码验证需要 Node.js 22 及以上和已安装的仓库依赖；以下构建写入独立目录，不覆盖共享运行目录或安装版。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run test:sidebar --workspace @dravion/desktop-client
npm test --workspace @dravion/desktop-client
npm run typecheck --workspace @dravion/desktop-client
npm run verify
npm run build:ui --workspace @dravion/desktop-client -- --outDir .build/sidebar-rounded/edge-gap/dist/renderer
```

## 7. 参考

本轮属于 [R92 圆形 Bot 入口](../requirements.md)的边缘细化，完整记录在[统一桌面阶段文档](../milestones/U-universal-desktop.md)的“Bot 头像边缘贴合修复”小节。产品改动只涉及 `apps/desktop-client/renderer/sidebar-workspace.css` 与对应测试，未修改头像素材、共享头像组件或员工样式文件。

保留全部并行改动，没有提交、切换分支、创建 worktree 或替换 `/Applications/Dravion.app`。完整临时日志和验收工具位于 `apps/desktop-client/.build/sidebar-rounded/edge-gap-*`，随构建目录清理；关键证据已保存到本报告的 assets 目录。
