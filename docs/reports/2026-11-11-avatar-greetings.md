# 头像与切换动作续作报告

日期：2026-11-11。范围为 R82、ADR-061 的 Q 版头像和员工切换反馈。

## 1. 一句话结论

五种 Q 版头像已统一显示比例，切换员工时会短暂抬身、挥手或摆尾并眨眼，随后自动结束。浅深色、快速切换和减少动态效果已通过隔离窗口验证；工作光环与最终安装包随后已合并安装，复验记录见[合并安装报告](2026-11-11-merged-desktop-install.md)。

## 2. 做完了什么

沿用中断前的 Q 版草稿，完成正式头像的接线与检查。五种头像共用 256×256 画布，主体宽度约占 81%–82%；相同员工列表均为 42 px，置顶助手保留原布局的 56 px。16、24、32、44、64、112 px 的预览用于检查小尺寸识别，不强行把顶栏、列表和资料页改成同一大小。

切换反馈复用原有 mascotMotion 事件，增加统一开始时间并传给侧栏、顶栏、置顶卡片和资料头像。一次动作持续 1080 毫秒；重复选择同一员工不重播，晚打开资料页不补播旧动作，快速切换会取消前一个头像的动作。

窗口失焦、页面隐藏、组件卸载或开启减少动态效果时，一次性动作立即停止。Dravion 助手同时归位并停止后台无效轮询，恢复焦点后才继续轻微呼吸；关闭鼠标跟随时也会清除旧视线位置。

工作状态增加明确的 working 属性，仅接收真实 bot.busy。上游会根据 Developer 等简介推断 working 表情，这种表情不会点亮工作光环；统一动效层通过 data-avatar-working 读取真实运行状态，避免把空闲员工显示成工作中。

## 3. 没做完什么

最终工作光环、对话特效与打包安装已在主线完成，不能把本报告的头像隔离验证单独当作它们已经交付的证据。头像工作没有改调度、真实用户数据或原生宿主；合并安装没有要求用户迁移数据。

## 4. 证据

35 项定向检查通过，其中 14 项验证动作控制器生命周期、13 项验证品牌映射与旧头像偏好、8 项直接渲染组件验证真实工作状态、独立 SVG 标识和标签转义。类型检查通过；界面构建用时 17.22 秒。精确命令、结果与证据摘要见 [verification.json](assets/2026-11-11-avatar-greetings/verification.json)。

真实 Electron 窗口的 12 组检查通过，包括五种头像切换、事件同步、快速切换、晚挂载、浅深色、减少动态效果、无 renderer 异常和进程退出清理。使用临时 fixture，没有调用真实模型；失焦一项通过 renderer 事件驱动，原生窗口生命周期由主线另外验证。原始结果见 [result.json](assets/2026-11-11-avatar-greetings/result.json)，动作记录见 [avatar-checks.json](assets/2026-11-11-avatar-greetings/avatar-checks.json)。

系统 AppKit 实测 Reduce Motion 与 Reduce Transparency 均为 false。未覆盖媒体偏好前的 Electron 页面也返回两项 false，未设置 data-reduced-motion，且页面可见、已获焦点，详见 [initial-media.json](assets/2026-11-11-avatar-greetings/initial-media.json)。这些读数排除了本次隔离环境中全局减少动态效果导致动画全无的情况，没有修改系统偏好。

下图为直接渲染共用组件的浅深色与小尺寸总览，用来检查素材清晰度；[六档尺寸矩阵](assets/2026-11-11-avatar-greetings/avatar-matrix.png)提供更多实际尺寸。

![浅深色与小尺寸头像](assets/2026-11-11-avatar-greetings/avatar-lineup.png)

下方动图由同一 BrandAvatar 组件的 20 张连续截图合成，显示放大的动作与收尾。它不是安装包录屏；实际员工切换由上面的 Electron 用例证明。时间戳、SVG 标识唯一性和减少动态效果静止检查见 [motion-preview-checks.json](assets/2026-11-11-avatar-greetings/motion-preview-checks.json)。

![切换打招呼动作预览](assets/2026-11-11-avatar-greetings/avatar-greetings.gif)

真实窗口截图保留在仓库，分别为[浅色](assets/2026-11-11-avatar-greetings/avatars-light.png)、[深色](assets/2026-11-11-avatar-greetings/avatars-dark.png)、[头像资料](assets/2026-11-11-avatar-greetings/avatar-editor.png)和[减少动态效果](assets/2026-11-11-avatar-greetings/avatars-reduced-motion.png)。完整临时日志位于构建目录，随构建缓存清理，不作为唯一交付证据。

## 6. 怎么自己复核

前置条件为仓库依赖已安装；Electron smoke 还需要原生 Debug 宿主已经构建。命令从仓库根目录运行，不连接用户日常应用。

```sh
npm run test -w @dravion/desktop-client -- test/avatar-greeting.test.ts test/brand-avatars.test.ts
npm exec -w @dravion/desktop-client -- vitest run --config vite.config.ts test/brand-avatar-rendering.spec.ts
npm run typecheck -w @dravion/desktop-client
npm run build:ui -w @dravion/desktop-client
node apps/desktop-client/scripts/smoke-electron.mjs --avatar-greetings
node apps/desktop-client/scripts/preview-avatars.mjs
```

最后一条生成的 index.html 是尺寸总览，greetings.html 可点击播放共用组件的动作。它们位于 apps/desktop-client/.build/avatar-preview，属于可重新生成的本机预览；上文正式证据已经另存进仓库。

## 7. 参考

需求与完成记录由主线统一追加到 [U 阶段文档](../milestones/U-universal-desktop.md)，安装后的窗口复验见[合并安装报告](2026-11-11-merged-desktop-install.md)。原素材归属与 Q 版绘制记录见 [品牌 NOTICE](../../assets/brand/providers/NOTICE.md)，上游修改说明见 [DRAVION-PATCHES.md](../../third_party/openmausbot-ui/DRAVION-PATCHES.md)。

正式组件位于 apps/desktop-client/renderer/BrandAvatar.tsx、ProviderMascot.tsx、DravionMascot.tsx；有限动作控制器位于 avatar-greeting.ts。独立验收模块为 apps/desktop-client/scripts/smoke-avatar-greetings.mjs。品牌文件摘要和上游 patch-manifest 已刷新本任务涉及的条目；原始上游摘要保持不变。

保留工作区全部既有修改，未创建分支或 worktree，未提交或推送。Muse 仅参考本机角色的小幅反馈，没有复制其视频、图片或源码，也没有调用图像生成 API。
