# 应用图标精修与各平台资源更新

2026 年 11 月 23 日，按用户提供的 D 字母参考图继续完成应用图标质量提升，归属 R29／R82 的桌面视觉要求。

## 1. 一句话结论

石墨黑圆角底、银白 D 和青蓝笔画的新图标已接入各平台资源，并随本机 Dravion 新版本安装。透明边缘、小尺寸系统回读和安装包图标摘要检查通过。

## 2. 做完了什么

图标使用前一聊天已生成的精修图片，原图实测为 1254 × 1254 像素 RGBA。银白主体、蓝色笔画、右下蓝块与金属高光均来自这张图片。原始字节保存在 `assets/brand/dravion-app-icon-refined-source.png`，11 月 20 日龙形旧稿继续保存在原路径。

导出沿用 `scripts/generate-app-icons.py`。本轮根据原图透明度实测，把 alpha 0–8 的背景残留清零、253–255 的实体区域设为不透明，中间值线性适配。主体按 alpha 128 边界等比缩放到 824 像素宽，在 1024 像素画布居中。这个阈值与尺寸适配属于本轮工程判断，参数和原图均可复核。

macOS ICNS、Widget 十份 PNG、Windows PNG／ICO 和品牌 PNG 共 14 份输出已更新。通用桌面、原生宿主和 Windows 打包配置都引用这些既有路径。

系统 `iconutil` 的 16／32 像素 ARGB 条目最初回读时出现亮边，黑白背景最大通道差为 63／255。导出脚本已为这两个条目写入预乘 alpha，再通过系统解码核对全部十个尺寸。最终透明度逐像素一致，黑白背景合成通道差均为零。

## 3. 验收范围

本机 macOS 已完成统一打包、安装和重开，正式包图标与已做系统解码检查的资源逐字节一致。Finder／Dock 的图标缓存显示未单独截图验收，Windows 也缺少实机显示证据。Windows PNG／ICO 文件解码检查已通过。

## 4. 证据

尺寸图由交付用品牌 PNG 离屏合成，展示浅深背景下的实际缩小结果。16 像素仍能辨认 D 的主体，细部笔画随像素减少而合并。

![16、32、64、128 和 256 像素浅深背景预览](assets/2026-11-23-refined-app-icon/icon-sizes-light-dark.png)

正式应用 0.1.0／20261123191629 已安装并重开，严格签名通过。包内 ICNS SHA-256 为 `80b0e4c3af2983f47f3a82b2beb90b3aa96bb3f53c19e39f5127c4e537b25166`，与资源验证结果完全一致。362 条消息、161 项分工及配置／知识／附件摘要在安装前后保持一致。[安装版图标独立核对](assets/2026-11-23-message-navigation/installed-proof.json)和[安装与数据保留回执](assets/2026-11-23-message-navigation/delivery/installation.json)

检查脚本通过了 14 份文件的 SHA-256、27 张 Pillow 解码图像，以及系统 ICNS 解码的全部十个尺寸。原始生成图与历史龙形源文件的 SHA-256 均与处理前一致。完整结果保存在 [验证记录](assets/2026-11-23-refined-app-icon/validation.json)、[生成清单](assets/2026-11-23-refined-app-icon/generation.json) 与 [系统 ICNS 回读记录](assets/2026-11-23-refined-app-icon/icns-roundtrip.json)。

1024 像素输出的 alpha 非零范围为 `(91, 93, 934, 948)`，alpha 128 的主体范围为 `(101, 94, 925, 929)`，主体宽 824 像素、高 835 像素。四角全部透明，48 像素及更大版本的四条外边全部透明。16–32 像素缩图因 Lanczos 滤波有最高 4／255 的外边余量，四角仍为零。记录见 [来源与透明度实测](assets/2026-11-23-refined-app-icon/source-and-alpha.json)。

最初沙箱内 `iconutil` 返回 `Invalid Iconset`，同一组文件在获得授权后于沙箱外转换成功。小尺寸回读差异由本轮验证发现并修复。首次转换错误保存在 [错误原文](assets/2026-11-23-refined-app-icon/initial-export-failure.txt)。

用户参考图保存在 [参考图](assets/2026-11-23-refined-app-icon/user-reference.png)。精修原图 SHA-256 为 `14c2c93c274c4dc60a2753f6970843efa2dc0c3b2f2a6ce48a2e2563ea7e141e`。

## 5. 怎么自己复核

在 macOS 的仓库根目录，使用已安装 Pillow 的 Python 3 和系统 `iconutil` 运行以下命令。第一条重新导出并做 ICNS 系统回读，第二条复核所有输出与清单。受限沙箱需要允许系统转换工具运行。

```sh
python3 scripts/generate-app-icons.py --evidence-dir docs/reports/assets/2026-11-23-refined-app-icon
python3 docs/reports/assets/2026-11-23-refined-app-icon/verify-icons.py
```

## 6. 参考

实现与素材说明见 [图标导出脚本](../../scripts/generate-app-icons.py) 和 [品牌资产说明](../../assets/brand/README.md)。需求与里程碑由主任务统一记录在 [需求文档](../requirements.md) 与 [桌面阶段](../milestones/D-desktop-client.md)。

本轮图标改动留在 `desktop/scheduler-visuals` 工作区，未提交。工作区同时包含其他任务的既有改动。
