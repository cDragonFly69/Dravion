# OT　Bot 品牌头像

日期：2026-11-28

范围：R97 的 Bot 头像增量。

## 一句话结论

新版 Bot 头像选择器已加入 Claude、Codex、WorkBuddy、DeepSeek 和豆包图标，界面验证与生产构建通过；系统安装版尚未更新。

## 做完了什么

**直接选择原有品牌图标。** 新建 Bot 或修改已有 Bot 的头像时，选择器下方会显示“品牌图标”。五种图标都带名称，图形为 32 像素，按钮高度至少 64 像素；默认宽度及较窄弹层均可使用。

**继续使用原头像流程。** 点击后将仓内原图转换为 512×512 PNG，交给原有头像读取、校验及保存入口。既有头像不会自动替换；图标选择只设置外观，不改变 Bot 的 Agent、提供商或模型。

**兼顾深浅主题。** Codex 标志沿用深色反白，并将图形与对应背景一起保存，使头像在换主题后仍可辨认。图片未加载时按钮不可点击，转换失败显示明确提示。

## 没做完什么

本轮没有生成、签名和安装新的 App，只完成源码与生产编译产物。因此现有安装版还不会出现这些选择，需使用包含本轮改动的新构建。

本轮验证使用真实组件和新建 Bot 草稿，没有通过真实账号创建或修改持久 Bot，也没有新增远程主机、移动端或其他桌面平台的实机验证。原持久化及传输路径未改动，组件证据不能代替这些端到端检查。

## 证据

隐藏 Chromium 共完成 14 个组件场景：320 像素默认选择器、280 像素窄选择器，以及五种图标的实际点击，各自覆盖深浅主题。十个点击场景都等待真实新建草稿更新，并通过共享 PNG 校验；没有页面异常、控制台错误或失败资源响应。验证用时 11.8 秒，浏览器及临时服务已关闭。[渲染回执](assets/2026-11-28-bot-brand-icons/rendered-verified.json)

下图展示深色模式选择 Codex 后的头像预览。这是隐藏组件渲染，证明按钮与草稿接入，不能证明真实 Bot 已保存至服务端。

![深色模式选择 Codex 品牌头像](assets/2026-11-28-bot-brand-icons/screenshots-verified/bots__BotBrandPictures--codex.dark.png)

窄选择器仍完整显示图标及名称，沿用现有上传与头像选择能力。

![280 像素宽的浅色头像选择器](assets/2026-11-28-bot-brand-icons/screenshots-verified/bots__BotBrandPictures--narrow.light.png)

本轮源码与验证脚本的定向 lint 通过；增量门禁中的桌面类型检查、相关单元测试、导入边界和本地化覆盖通过，本轮没有新增设计系统违规。完整门禁在 51.253 秒内执行 32 类检查，24 类通过、8 类失败，未宣称整仓通过。[定向 lint](assets/2026-11-28-bot-brand-icons/verification/scoped-lint-verified.txt) · [门禁摘要](assets/2026-11-28-bot-brand-icons/verification/gate-summary.json)

八类失败涉及其他任务的界面验证脚本格式及 lint、已有工具页定时器、主进程同步 SQLite、其他改动所需的 sourceControl.clearSelection 文案和既有 React 编译规则。没有修改这些任务的源码，也没有放宽门禁。[门禁原文](assets/2026-11-28-bot-brand-icons/verification/changed-gate-final.txt)

生产构建用时 19.693 秒并成功退出，renderer 生成 440 个 chunks，sandbox preload 仅导入 electron。此后只整理证据脚本与文档，未改产品代码。[构建记录](assets/2026-11-28-bot-brand-icons/verification/production-build.txt)

早期失败回执仍保留：首次依赖预构建返回 504；依赖更新后所有组件操作通过，但测试页面缺少 favicon 引发 404。最终验证只在测试服务为该 favicon 返回空响应，继续记录所有产品资源错误，没有为产品添加测试特殊分支。[失败回执](assets/2026-11-28-bot-brand-icons/fixtures-final.json) · [404 定位](assets/2026-11-28-bot-brand-icons/rendered-resource-location.json)

五个源码文件的差异、指纹和五份原图指纹均已保留。图片内容与修改前一致，真实 Git 索引未变，其他会话的工作保留。[源码差异](assets/2026-11-28-bot-brand-icons/source-changes.diff) · [指纹](assets/2026-11-28-bot-brand-icons/source-changes.json) · [最终复核](assets/2026-11-28-bot-brand-icons/verification/final-review.json)

## 怎么自己复核

在包含本轮源码的构建中，新建 Bot 或打开已有 Bot 的头像设置。在“品牌图标”中选择一个图标，确认预览更新，再沿用原保存操作；切换应用主题后检查标志仍清晰。

自动复核需要仓库依赖、本机指定的 Node 24／pnpm 12.18.0、已安装 Chrome，以及允许本机回环端口和隐藏浏览器。回执名称及截图轮次必须未使用过，避免覆盖已有证据；脚本结束会关闭本次浏览器和 Vite 服务。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-28-bot-brand-icons/run-check.py \
  --name rendered-review --timeout 150 -- \
  node docs/reports/assets/2026-11-28-bot-brand-icons/verify-rendered.mjs review
```

## 参考

本次只扩展原生头像选择器，继续使用已登记的 Orca 组件及品牌素材，不新增头像数据结构、依赖或模型调用入口。

- [R97 追加要求](../requirements.md#r97-bot-brand-icons-20261128)
- [OT 完成记录](../milestones/OT-desktop.md#bot-brand-icons-20261128)
- [来源登记](../source-provenance.md#bot-brand-icons-20261128)
- [原品牌素材说明](../../assets/brand/providers/NOTICE.md)
- [品牌图标组件](../../src/renderer/src/components/bots/BotBrandPictures.tsx)
- [原头像选择器](../../src/renderer/src/components/bots/BotPicturePicker.tsx)

保留原分支 desktop/scheduler-visuals，未提交或推送。
