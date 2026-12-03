# Dravion 员工图标

2026-11-19 按用户要求将动物画稿替换为厂商原型的 Q 版：Claude Code 的 Clawd、DeepSeek 蓝色鲸鱼、GPT／OpenAI 的六瓣花结、WorkBuddy 双耳伙伴。形象依据 `assets/brand/providers/` 已保存的官方素材绘制，不声称这些 Q 版是厂商官方头像。品牌与原形象权利归各自权利人所有。

画稿在 `apps/desktop-client/renderer/EmployeePortrait.tsx`。每家提供原型、围巾、星光三款，本目录的 `catalog.json` 保留十二个既有保存编号，原动物画稿已移除。同日最新要求将厂商默认头像改回官方图标；本目录画稿仅用于显式选择的自定义角色，上传图片不改变。

`PortraitFace.tsx` 直接使用 `third_party/aora-emotion-ball/emotions.js` 与 `rings.js` 的表情和眼形数据；来源为 `sam70361/aora-bot` 固定提交 `f793bb445ebad66a1a19bae75b4c27b306d2f95e`。沿用其个人技术学习许可及原始署名，完整条款保留在该目录。本次没有下载或重新分发抖音原视频。
