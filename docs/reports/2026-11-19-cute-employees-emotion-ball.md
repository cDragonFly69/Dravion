# 经典球球、Q 版员工头像与界面设计学习

## 结论

经典球球和十二个动物员工头像已安装到 Mac 的 Dravion 并正常启动，设计建议已保存到正式知识库，可以直接使用。

## 做完了什么

私人助手采用第一条作品介绍的经典球球。它在侧栏待机时呼吸、转动视线，处理任务时显示忙碌表情，保留原版睡眠粒子与庆祝效果。工作状态读取实际任务，员工简介里写着工程师或调研也不会被当成正在执行。

球球复用 sam70361 的 Emotion Ball 固定版本。窗口失焦、离屏、减弱动态与卸载都会停止持续更新。此次启用了完整效果，并让主侧栏入口在待机时保持动画。许可和出处随个人学习版一起提供。

员工头像换成一套原创动物画稿。十二个旧保存编号继续有效，因此原有员工会显示对应的新图；上传头像和裁切信息仍可继续使用。旧内置原图、裁切图及四张旧伙伴 SVG 已移除。连接设置保留客户端品牌标志。

![十二个新员工头像](assets/2026-11-19-cute-employees-emotion-ball/employee-overview.png)

头像依次为栗栗狐、麦芽熊、米粒兔、墨墨猫、小海獭、薄荷蛙、枝枝鹿、信使鸽、卷卷羊、点点企鹅、泡泡水母和星图浣熊。Claude Code、OpenAI、DeepSeek、WorkBuddy 默认采用其中的狐、猫、企鹅和蛙。更多尺寸及深色效果见[完整图鉴](assets/2026-11-19-cute-employees-emotion-ball/character-lineup.png)。

第二条作品《给做网站app独立开发的朋友一些建议》已核对原图，学习结果写入[开发准则](../development-guidelines.md#6-其他工程约定)和[学习笔记](../research/2026-11-18-independent-app-design.md)。主操作依靠布局、名称与反馈表达用途；评审同时检查用户操作、代码维护和智能体可访问性，并回归已有功能。

正式知识库中已有《独立开发中的界面取舍》，卡片 ID 为 `kc_01M7QB2R3GTRWF2ABASPJPG9PK`，修订为 1。此前通过「记入知识」保存，本轮再次只读核对文件、索引摘要及来源链接，未重复入库。安装后还从实际应用的知识库打开了这张卡片，确认正文与来源可见。正文与仓库笔记一致，见[回读证据](assets/2026-11-19-cute-employees-emotion-ball/knowledge-readback.json)。

## 尚未通过的检查与范围

仓库总验证没有通过。边界、许可、架构清单、十四项脚本测试及根目录类型检查已完成，完整测试在六十秒硬上限处终止。其中两项工作区测试已单独复现：员工删除用例的测试代理未取得调用；未确认调用用例触发「同一命令身份不能提交不同内容」。详情和命令保存在[根验证记录](assets/2026-11-19-cute-employees-emotion-ball/root-verification.json)。

这两项属于并行开发中的工作区路径，未在头像任务内修改。当前正式数据没有工作区权威标记，继续采用原有宿主模式。无需用户补充资料，但仓库全量通过仍需要工作区任务修复上述失败。本报告不把头像专项通过写成仓库整体通过。

原生窗口恢复专项两次未通过初始焦点条件：窗口可见但 `focused=false`、`motion=paused`，返回 `Timed out: reset window`。第二次通过系统接口把指定夹具进程设为前台仍未满足条件。这项需要在能取得系统焦点的桌面会话中复测，不能用已经通过的渲染器焦点事件检查替代。[窗口检查记录](assets/2026-11-19-cute-employees-emotion-ball/native-window-check.json)

本次交付范围为 macOS 个人学习使用。Windows 共用前端改动，但没有本轮 Windows 实机验收；应用未公证。球形视觉及上游许可保留在[来源目录](../../third_party/aora-emotion-ball/README.md)，不将个人学习许可扩大为商业授权。

## 证据

头像与状态判断的四个测试文件共五十一项通过，桌面类型检查、UI 与宿主构建通过。浏览器图鉴验收有八项通过，覆盖十二个角色、尺寸、主题与动态效果；图鉴是实际 React 组件预览，不代替 Electron 保存与宿主验收。[专项验证](assets/2026-11-19-cute-employees-emotion-ball/targeted-verification.json) · [图鉴验证](assets/2026-11-19-cute-employees-emotion-ball/artwork-preview-checks.json)

球球检查连续读取实际 SVG 帧。活动时几何变化，失焦、离屏、减弱动态和卸载后连续五帧相同。尺寸只测可见主体，排除透明睡眠粒子，确认主体完整落在画布内及主入口为五十六像素圆形。

直接从签名应用包运行球球专项，十八项通过；十二头像逐个选择、保存、重载、实际执行与结束专项，七项通过。两组均为 `packaged=true`、`fixture=true`、`usedRealModel=false`，采用真实 Electron 和宿主，执行器为夹具。[球球回执](assets/2026-11-19-cute-employees-emotion-ball/ball/result.json) · [头像回执](assets/2026-11-19-cute-employees-emotion-ball/characters/result.json)

实际界面截图保存在[球球](assets/2026-11-19-cute-employees-emotion-ball/ball/ball-restored.png)、[睡眠效果](assets/2026-11-19-cute-employees-emotion-ball/ball/ball-sleeping.png)、[浅色头像选择](assets/2026-11-19-cute-employees-emotion-ball/characters/electron-avatar-picker-light.png)和[深色头像选择](assets/2026-11-19-cute-employees-emotion-ball/characters/electron-avatar-picker-dark.png)。球球的[连续帧结果](assets/2026-11-19-cute-employees-emotion-ball/ball/ball-checks.json)和[可见尺寸](assets/2026-11-19-cute-employees-emotion-ball/ball/avatar-sizes.json)可以复查。两组没有 renderer exception；打开原资料页会请求尚未接入的 Slack 管理接口并得到 501，已保留在诊断回执。

安装版本为 **0.1.0 / 20261119184709**，位置是 `/Applications/Dravion.app`。严格深度验签通过，四份 Emotion Ball 许可与出处文件逐一匹配源码。构建期间 3,634 个登记输入保持一致；构建命令、摘要和耗时见[构建回执](assets/2026-11-19-cute-employees-emotion-ball/build.json)，许可核对见[随包许可](assets/2026-11-19-cute-employees-emotion-ball/licenses.json)。

稳定构建结束后，另一个任务又修改了工作区检查点和 worktree 测试两个文件。安装器按逐文件摘要核对这些后续变化，安装的是已经签名并完成上述专项的快照，后续源码保留在共享工作区。[源码变化记录](assets/2026-11-19-cute-employees-emotion-ball/source-drift.json)

安装前后 310 条消息、134 个任务、配置与消息摘要一致，活动或未确认调用为零，数据库完整性检查为 `ok`。旧版本正常退出并保留在本轮废纸篓备份目录，没有清空废纸篓。新版本主进程和原生宿主各一份，不带调试参数；测试候选副本和被拒绝的构建副本已清理。[安装记录](assets/2026-11-19-cute-employees-emotion-ball/installation.json) · [清理记录](assets/2026-11-19-cute-employees-emotion-ball/cleanup.json)

第一条作品 ID 为 `7698239828916624569`，原片长 18.23 秒；第二条作品 ID 为 `7705115162525715045`，发布于 2026 年 11 月 7 日，只有一张 1416 × 2796 长图。原作读取和学习发生于 11 月 18 日，本报告于 11 月 19 日完成。[公开来源与摘要](assets/2026-11-19-cute-employees-emotion-ball/public-sources.json)

初次球球验收使用了旧画稿的尺寸比例和「没有 transform」断言，已改为实测可见主体与连续帧稳定性。第一次全量检查把测试职业描述中的单词误认作同名 pack，改用同样覆盖该状态的职业描述后通过边界检查。首次打包因四个工作区文件在构建期间变化而拒绝采用，没有安装该候选。

完整构建和测试输出留在 `/tmp/dravion-orb-study.Ifki9E/`，随临时目录清理。报告目录保存可长期查看的截图、回执与摘要，不复制数据库、私人对话、分享参数或凭据。

## 自己复核

打开 Dravion 后，私人 Bot 的主入口应显示球球。打开员工资料里的「编辑头像」，选择动物后回到对话，再重开应用确认头像仍然保留。在知识库搜索「独立开发中的界面取舍」即可查看第二条作品的学习笔记和来源。

在这份仓库已安装依赖且 Mac 应用已安装的前提下，可以运行下面两组隔离验收。每次运行会启动独立数据目录，结束后关闭本次进程并删除测试数据。

```sh
cd /Users/dragonfly/codeproject/Dravion
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion \
  DRAVION_SMOKE_OUTPUT=/tmp/dravion-ball-review \
  node apps/desktop-client/scripts/smoke-electron.mjs --avatar-greetings

DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion \
  DRAVION_SMOKE_OUTPUT=/tmp/dravion-characters-review \
  node apps/desktop-client/scripts/smoke-electron.mjs --character-avatars
```

## 参考

本次细化 R33、R82、R89，完成记录归入 [U 阶段](../milestones/U-universal-desktop.md)。主要实现是[球球组件](../../apps/desktop-client/renderer/DravionMascot.tsx)、[状态映射](../../apps/desktop-client/renderer/ball-emotion.ts)、[员工画稿](../../apps/desktop-client/renderer/EmployeePortrait.tsx)和[头像目录](../../assets/avatars/characters/catalog.json)。上游固定提交、个人学习用途和排除项均已登记在[源码出处](../source-provenance.md)。
