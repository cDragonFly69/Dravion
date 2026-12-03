# 思考等级目录回退、触发器账号悬浮轮播与五档特效动画升级交付报告

本轮同时交付三项模型选择器与思考等级体验升级：模型目录不可达时不再弹出阻塞报错并允许正常滑动回退档位、输入框触发器缩短过长账号名并支持鼠标悬浮轮播以常驻显示思考等级、在保持既有外观不变的前提下按五档信号与 `--lumesec` 动画规范升级信号格和滑杆特效。新版 ARM64 签名应用已替换安装至 `/Applications/Tavro.app` 并启动验证。

## 变更要点

三项改造共享同一套五档分级语义（`off`、`low`、`medium`、`high`、`xhigh`、`max`），并完整尊重系统减少动态效果设置。

- **目录不可达时静默回退可滑动**：在 `native-chat-model-settings.ts`、`use-native-chat-model-effort.ts` 与 `NativeChatSessionOptionPopover.tsx` 中，当 API 提供方的 `/models` 目录请求失败时，不再显示「无法核实此型号的思考等级」错误提示，而是优先沿用会话原生档位或回退到 `low / medium / high / xhigh / max` 五档，保证滑杆正常可拖选；若提供方或官方规格明确声明 `reasoningUnavailable`，仍尊重不可调节状态。
- **触发器账号缩短与悬浮轮播**：在 `NativeChatPickerTrigger.tsx` 与 `main.css` 中，将触发器副标题拆分为独立的账号区与等级区。账号名限制为 `max-w-[96px]` 并加右缘渐隐，鼠标悬停或键盘聚焦时平滑左右轮播完整账号（如长邮箱）；右侧 `· Extra high` / `· Max` 设为 `shrink-0` 永不截断，并在 `Extra high` / `Max` 档位同步紫色着重。
- **五档分级特效与 Lumesec 动画（外观不变）**：新增 `effort-tier.ts`，在 `main.css` 补齐 `--lumesec-soft` 与 `--lumesec-shine` 变量。`ModelPickerEffortMeter` 与 `EffortSlider` 均保留原有几何外观，仅升级视觉特效与动画：`Low / Medium` 为灰白常亮，`High` 为高对比白/深色常亮，`Extra High` 为淡紫色微光，`Max / Ultracode` 为紫色呼吸光与光晕（2600ms 呼吸光、切换弹跳与径向闪光波纹、点阵像素尾迹、110 颗粒子与光束冲击、2600ms 文字流光及 `0.6s / 0.35s` 尾迹收放）。

## 视觉验收证据

以下深色与浅色截图均由生产组件夹具 `effort-slider.fixture.tsx`（`tieredShowcase`）实时渲染并归档。

![五档信号格、触发器与滑杆深色](./assets/2026-12-03-effort-fallback-marquee-tiers/ui__effort-slider--tieredShowcase.dark.png)

![五档信号格、触发器与滑杆浅色](./assets/2026-12-03-effort-fallback-marquee-tiers/ui__effort-slider--tieredShowcase.light.png)

## 验证与安装记录

本轮修改的 12 个 TypeScript/TSX 文件全部通过 `oxfmt`、`oxlint`（0 错误 0 警告）与定向前端类型检查（0 错误），2 个测试文件共 4 项新增单元测试全部通过。

- **单元测试**：`effort-tier.test.ts`（2/2）与 `native-chat-model-settings.test.ts`（2/2）全部通过。
- **构建与签名**：执行 `build:desktop:assets`、`ensure:electron-runtime` 与 `build-mac-local.mjs --arm64 --dir`，`codesign --verify --deep --strict` 通过。
- **正式安装**：版本 `1.4.214-local.1796260818799.c276d0b22a8a` 已原子替换至 `/Applications/Tavro.app`，ASAR SHA-256 为 `6243ccb318a67c2b0fca9be8a2c2f3baaf755a4e28f15bf3b42bd62842c2c4c7`，前台进程 PID `39251` 正常运行，`dist/`、`out/` 与旧备份包已清理。详见 [installation.json](./assets/2026-12-03-effort-fallback-marquee-tiers/installation.json)。
