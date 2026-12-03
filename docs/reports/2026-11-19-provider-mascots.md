# AI 厂商原型 Q 版头像

## 当前结果

厂商头像已换成对应原型的 Q 版，已通过隔离桌面验收并安装到本机 Dravion。聊天记录、任务和配置均保留。

## 做完了什么

Claude Code 使用橙色 Clawd 小虫，DeepSeek 使用蓝色胖鲸，GPT 使用六瓣花结，WorkBuddy 使用双耳伙伴。原来的狐狸、企鹅等普通动物画稿已经移除，厂商默认头像与自选头像共用同一份新画稿。

![新版厂商头像](assets/2026-11-19-provider-mascots/provider-overview.png)

每家有原型、围巾、星光三款。十二个旧保存编号继续有效，用户无需重建员工；上传图片及裁切偏好保持原样。已有品牌选择仍以原连接身份为准，不因某次调用换了模型就换头像。未识别厂商且未选择头像的员工保留通用形象，避免误显示成 Claude。

表情直接复用参考小球的眼形与状态数据，结合眨眼、轻微呼吸、思考歪头和切换招呼。工作表情由真实忙碌状态触发，职业简介不会伪造工作。过程中的小头像保持静止，减少动态效果、失焦和离屏会暂停持续动画。

![待机、思考、工作、开心、休息和惊讶](assets/2026-11-19-provider-mascots/preview/provider-expressions.png)

上面是正式 React 组件的独立浏览器预览，证明画稿和表情呈现；不代替应用内的保存、重载及调用状态验收。

## 范围

本轮覆盖现有四家厂商与私人助手入口，私人助手继续采用此前接入的经典球球。原形象与来源声明保留，Q 版是本项目的个人学习改编，不宣称厂商官方发布。

本轮完成 macOS 个人版安装，没有 Windows 实机验证；安装包未公证。没有待用户补充的材料。

## 证据

仓库 `npm run verify` 已通过：90 个测试文件通过、2 个跳过；1,122 项测试通过、6 项跳过。桌面类型检查通过。头像相关专项 137 项通过，覆盖厂商轮廓、真实忙碌切换、眼形变化、静态过程头像、上传图片优先、旧 ID 与未知 ID。命令和初次失败的修复记录见[验证回执](assets/2026-11-19-provider-mascots/verification.json)。

厂商独立预览六项、十二款头像预览八项通过。检查实际动画时间线、16–112 像素边界、浅深色、420 像素窄预览、减少动态和离屏暂停，结束后浏览器已关闭。[厂商回执](assets/2026-11-19-provider-mascots/preview/provider-preview-checks.json)与[十二款回执](assets/2026-11-19-provider-mascots/characters-preview/artwork-preview-checks.json)保留具体测量值。

直接从最终签名包运行，头像保存与工作状态八项、切换招呼与球球回归十八项通过。均为真实 Electron 与宿主、隔离数据、夹具执行器，未调用真实模型。800 像素桌面视口中，十二款选项均无横向溢出，最后一款可滚动访问；保存、重载及真实夹具工作状态均验证。[头像回执](assets/2026-11-19-provider-mascots/characters-final/result.json) · [招呼与球球回执](assets/2026-11-19-provider-mascots/greetings-final/result.json)

实际应用的[浅色头像选择器](assets/2026-11-19-provider-mascots/characters-final/electron-avatar-picker-light.png)、[深色选择器](assets/2026-11-19-provider-mascots/characters-final/electron-avatar-picker-dark.png)与[窄窗口](assets/2026-11-19-provider-mascots/characters-final/electron-avatar-picker-narrow.png)可直接查看。没有渲染器异常；原资料页仍会请求未接入的 Slack 管理接口并收到 501，已保留在诊断回执，未把该入口计为本轮已接入能力。

安装版本为 **0.1.0 / 20261119215759**，位置为 `/Applications/Dravion.app`，严格深度验签通过。构建期间 21,164 个登记输入保持一致；已安装 ASAR 摘要为 `5119a67534f43005b5d8372f0bbc001bbdd3ef94ec4e4bc6493b9123cc15cf63`，与验收包相同。[构建记录](assets/2026-11-19-provider-mascots/build-final/build.json) · [安装记录](assets/2026-11-19-provider-mascots/installation.json)

构建后仅本任务的两份验收脚本有调整：移除旧狐狸编号，改读头像目录，并增加窄窗口滚动检查。其他任务另修改了十份翻译、登录与 DSH 相关文件；这些源码保留在共享工作区，未包含在本次安装快照。安装器按逐文件摘要核对允许的变化，头像运行时源码未变化。[构建后变化记录](assets/2026-11-19-provider-mascots/post-build-changes.json)

安装前后 310 条消息、134 个任务、消息与配置摘要完全一致，活动或未确认调用为零，数据库检查为 `ok`。旧版正常退出并留在本轮废纸篓备份目录；新版主进程与原生宿主正常运行，没有调试参数。候选副本、首版未采用的包及本次测试进程已清理，详见[清理记录](assets/2026-11-19-provider-mascots/cleanup.json)。

首次桌面球球验收因脚本仍等待旧 `fox` 编号而超时；当时实际界面已切为 Clawd。改为读取目录后复测通过。较早构建没有包含未设头像时的通用形象修正，未安装。长日志留在 `/tmp/dravion-provider-*.log`，永久目录保存摘要、截图、源码指纹与失败诊断。

## 自己复核

打开员工资料中的「编辑头像」，查看品牌头像及十二款自选头像。选择一款后返回聊天，再重新打开应用确认保存；实际执行期间观察工作表情，完成后应恢复。

在本仓库已安装依赖及本机 Chrome 可用的前提下，以下命令生成并核验同一套画稿，结束时关闭本次浏览器。

```sh
cd /Users/dragonfly/codeproject/Dravion
node apps/desktop-client/scripts/preview-avatars.mjs --output .build/provider-preview
node apps/desktop-client/scripts/verify-provider-avatars.mjs --output /tmp/dravion-provider-review

DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion \
  DRAVION_SMOKE_OUTPUT=/tmp/dravion-provider-electron-review \
  node apps/desktop-client/scripts/smoke-electron.mjs --character-avatars
```

## 参考

本轮细化 R82／R89，完成记录归入 [U 阶段](../milestones/U-universal-desktop.md)。画稿位于 [EmployeePortrait.tsx](../../apps/desktop-client/renderer/EmployeePortrait.tsx)，表情适配位于 [PortraitFace.tsx](../../apps/desktop-client/renderer/PortraitFace.tsx)，名称与兼容编号位于[头像目录](../../assets/avatars/characters/catalog.json)。

抖音短链接已重新解析到作品 `7698239828916624569`，页面确认标题、作者及 aora-bot 来源。本轮播放器未加载媒体，表情依据此前实际读取和已导入的固定源码；未重新下载原视频。四家官方素材、来源摘要、访问限制及表情固定版本见[来源回执](assets/2026-11-19-provider-mascots/sources.json)、[品牌声明](../../assets/brand/providers/NOTICE.md)和[源码登记](../source-provenance.md)。

既有共享分支和其他任务改动均保留，本轮未提交或推送。
