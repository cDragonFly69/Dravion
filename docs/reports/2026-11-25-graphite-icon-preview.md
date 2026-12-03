# Dravion 黑灰渐变图标预览

日期：2026-11-25。需求归属 R29／R82。本轮按用户“先预览再替换”的要求制作候选图。

## 当前结果

两版图标与启动器位置合成预览已完成，等待用户选定；正式资源与安装应用尚未修改。

## 设计

A 使用浅灰底板，D 从深黑过渡到石墨灰。B 使用深黑底板和银灰 D，更接近用户提到的 T3 黑色图标方向。两版均沿用 Dravion 当前 D、斜切笔画和右下方块的轮廓关系，重绘为可缩放的 SVG，没有使用 T3 字形或直接复制其图像。

![两版预览](assets/2026-11-25-graphite-icon-preview/preview-board.png)

以下是将候选图放入用户截图对应位置的合成图，用于比较小尺寸辨识度，并非安装后截图。

![启动器位置合成图](assets/2026-11-25-graphite-icon-preview/launcher-mockup.png)

## 旧图标调查

用户截图仍显示奶白彩色旧标；当前安装版本 `20261125223705` 的图标资源与仓库最新黑底银白 D 资源逐字节一致，ICNS SHA-256 均为 `80b0e4c3af2983f47f3a82b2beb90b3aa96bb3f53c19e39f5127c4e537b25166`。

这说明截图与当前安装包资源不一致，但还不能仅凭摘要区分启动器缓存和指向旧应用的条目。选定设计后，在正式替换阶段进一步核对对应启动器条目及其实际显示；本轮没有清空缓存或修改用户启动器数据。

## 证据与复核

两个候选均为 1024×1024 RGBA，四角透明，24／32／48／64 像素浅深背景预览已查看。独立无头浏览器仅用于离线 SVG 渲染，完成后已关闭，没有操作日常 Chrome。正式应用资源的摘要记录见[验证记录](assets/2026-11-25-graphite-icon-preview/validation.json)。

参考来自官方 `pingdotgg/t3code` 仓库的 `assets/prod/black-macos-1024.png`，只用于视觉对照，保存在[参考图](assets/2026-11-25-graphite-icon-preview/reference-t3-black-macos-1024.png)。用户原截图保存在[用户参考](assets/2026-11-25-graphite-icon-preview/user-launcher-reference.png)。

可修改的候选源文件为 [A SVG](assets/2026-11-25-graphite-icon-preview/graphite-d.svg) 和 [B SVG](assets/2026-11-25-graphite-icon-preview/graphite-dark.svg)。复核需要仓库 Node 依赖、Chrome、Python Pillow 与 macOS 字体；运行预览目录中的 `render-preview.mjs` 和 `compose-preview.py`，只更新预览目录文件。

## 待用户选择

选择 A 或 B，或指出需要调整的渐变方向与深浅后，再进入正式资源生成、签名包验证和启动器显示修复。此等待来自用户明确要求先查看预览，不是额外审批流程。
