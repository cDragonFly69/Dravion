# Dravion 客户端的品牌头像

首次核对与导入日期为 2026-11-11，2026-11-20 补充豆包并调整 Clawd。2026-11-19 员工默认头像改为以下官方资源，用于识别所连接客户端或模型，不增加 Q 版五官。品牌名称与标志归各自权利人所有，不表示其对 Dravion 的赞助或背书。这份记录不把品牌素材当作 OpenMausBot 的 Apache-2.0 源码授权。

| 头像 | 官方来源与版本 | 本仓文件及处理 |
| --- | --- | --- |
| Claude Code / Clawd | https://claude.com/product/claude-code；本机官方 npm 包 @anthropic-ai/claude-code 2.1.319 的 bin/claude.exe | claude-clawd.svg 按官方终端的 default 姿势（睁眼、双手下垂、双脚着地）将 Unicode 方块转为 SVG 矩形，使用 1:2 终端字格比例及官方橙色，正方形画布居中；字符素材保存在 sources/claude-code-default-pose.json。先前使用的烹饪场景原 SVG 继续保留于 sources/claude-code-clawd.svg。没有复制 CLI 运行时代码；包内原许可保留于 sources/Claude-Code-LICENSE.md。 |
| GPT / Codex / OpenAI | https://openai.com/brand/；https://images.ctfassets.net/kftzwdyauwt9/3hUGLn3ypllZ0oa01qOYVq/28e8188e6f11b84c3e876569d492734f/Blossom_Light.svg | 官网提供的原留白示意图保留于 sources/openai-blossom-spacing.svg；openai-blossom.svg 取其中原始黑色 Blossom 路径，素材路径、比例与颜色保持不变；界面在深色模式下反色呈现，以保持可见。 |
| DeepSeek | https://www.deepseek.com/；https://www.deepseek.com/favicon.ico | deepseek.png 由官方 225×225 图标转为 PNG，保留蓝色鲸鱼图案。 |
| 豆包 | 本机已签名 Doubao.app 2.36.8，com.bot.pc.doubao；Contents/Resources/app.icns | sources/doubao-app-icon.png 用 macOS sips 从原 ICNS 转出 1024×1024 PNG；doubao.png 裁掉系统图标外侧透明留白（100,100 至 924,924），等比缩至 512×512。保留官方短发女孩、蓝色圆底及白色边框，不重绘五官。原 ICNS 哈希与签名来源见本轮报告 asset-origin.json。 |
| WorkBuddy | https://www.codebuddy.cn/work/（现跳转 https://www.workbuddy.cn/）；https://assets.workbuddy.cn/web/workbuddy/5611ca0b566ae70e862617fecf6f3c8b05e5515a/assets/logo.svg | workbuddy.svg 原样保存官方绿色角色。 |

官方页面和文件的哈希核对记录见 source-manifest.json。标志选择依据真实连接类型；API 连接再按模型名称或精确官方主机名识别，未知来源保留原自定义头像。

## 员工与私人助手

2026-11-26 用户修订：Claude Bot 改用橙色放射星标与透明背景，不再显示 Clawd。`claude-starburst.svg` 复用仓内 `third_party/openmausbot-ui/src/components/ProviderIcons.tsx` 的 ClaudeMark 路径与 #d97757 色值，与现有模型菜单标志一致；未修改第三方原文件。旧 Clawd 文件及来源记录保留，默认头像不再引用它。

员工默认通过 `apps/desktop-client/renderer/BrandAvatar.tsx` 展示本页登记的官方图标；未自定义的既有员工随默认渲染同步生效，无需改写存储。招呼动作作用于整个图标，工作光环与状态提示保留，私人助手继续使用经典球球。

用户上传的头像和显式自定义角色选择继续保留。角色选择使用 `apps/desktop-client/renderer/EmployeePortrait.tsx` 的四种厂商原型，每种有三款装扮；Q 版为 Dravion 个人学习使用的改编，不是官方吉祥物发布。自定义角色的表情复用 Emotion Ball 眼形数据，见 `assets/avatars/characters/NOTICE.md`。
