# OT 桌面：型号思考档位自适应

日期：2026-12-01  
范围：R97 EffortSlider 与模型菜单  
结论：聊天和 Code 的模型菜单已接入按型号声明变化的思考滑轨，并按反馈缩短、加高。

## 1. 一句话结论

滑轨会随当前 API 模型目录列出实际声明的思考档位，并保留默认选项。没有能力声明时不猜测，也不会将 DeepSeek 官方档位套给代理。用户补充要求的长度和高度调整已完成并检查了窄窗布局。

## 2. 做完了什么

**档位跟随型号。** GPT、Claude 和 DeepSeek 分别使用目录返回的档位数量；API 目录显式列出不支持、字段缺失与读取失败时分别显示状态，目录读取失败可重试。DeepSeek 的官方 Anthropic 地址与已核验型号使用窄范围文档补充，其他地址不套用默认值。实现位于 `src/main/cc-switch/cc-switch-model-catalog.ts` 和 `src/renderer/src/components/native-chat/session/options/controls/use-native-chat-model-effort.ts`。

**滑轨比例已调整。** 嵌入模型菜单的滑轨最多宽 288 CSS 像素，轨道高 24 CSS 像素；独立卡片保持原尺寸，窄窗会进一步收缩。实现位于 `src/renderer/src/components/ui/effort-slider.tsx`。

**聊天和 Code 共用保存路径。** 选中的等级仍写入当前会话路由，不修改 CC Switch 全局选择。菜单读目录和保存整理在对应的模型选项控件中。

## 3. 没做完什么

没有用真实账号发送 GPT、Claude 或 DeepSeek 生成请求；本轮只读取模拟目录验证界面变化与保存行为，因此截图不证明任一供应商账号的线上权限。正式应用也没有重新签名安装，系统安装版暂不包含这轮宽高调整。

Node 主进程类型检查被现有 updater 文件中的 3 个类型错误阻塞，错误涉及 `UpdaterInstallExecution.macStagedInstallAttempt` 和 `UpdaterMacInstallPreflight.isMacStagingDeferredToInstall`。这些文件不属于本轮改动；错误详情见[类型检查输出](assets/2026-12-01-model-picker-reasoning-adaptive/node-types.txt)。

## 4. 证据

### 测试

目录解析的 2 个测试文件、5 项测试通过，覆盖来源声明的六档 GPT、两档 Claude、三档 DeepSeek、空能力、缺失能力与 DeepSeek 精确端点边界。[测试输出](assets/2026-12-01-model-picker-reasoning-adaptive/catalog-tests.txt)。

生产渲染组件夹具使用合成目录通过三种档位数量、默认档、键盘首末档保存、浅深色与 320px 窄窗检查。没有线上模型调用或推理。[验收回执](assets/2026-12-01-model-picker-reasoning-adaptive/verification.json) · [可复核脚本](assets/2026-12-01-model-picker-reasoning-adaptive/verify-adaptive-effort.mjs)

前端类型、目标源码格式检查与 lint 通过。[前端类型输出](assets/2026-12-01-model-picker-reasoning-adaptive/renderer-types.txt)。

`pnpm check:changed` 在隔离索引中检查本轮 16 个文件，41 项中 25 项通过、16 项失败。格式、lint、改动代码质量、定向单测和导入边界通过；失败项指向清单外的 updater 类型错误、全仓迁移 ratchet、语言目录、测试 runner 与 React Compiler 基线问题。输出中没有失败诊断指向这 16 个文件。原 Git 索引哈希保持不变，临时索引已移除。[门禁结果](assets/2026-12-01-model-picker-reasoning-adaptive/scoped-gate-result.json) · [完整输出](assets/2026-12-01-model-picker-reasoning-adaptive/scoped-gate-output.txt) · [门禁脚本](assets/2026-12-01-model-picker-reasoning-adaptive/scoped-gate.mjs)

### 截图

截图由生产 React 组件在无头浏览器中渲染，目录数据是合成的；它们证明档位数量和滑轨版式，不证明真实供应商目录或模型调用。

![GPT 六档滑轨](assets/2026-12-01-model-picker-reasoning-adaptive/gpt-six-levels-light.png)

![320px 视口中的自适应滑轨](assets/2026-12-01-model-picker-reasoning-adaptive/gpt-six-levels-narrow-light.png)

![DeepSeek 三档滑轨](assets/2026-12-01-model-picker-reasoning-adaptive/deepseek-three-levels-light.png)

![Claude 两档滑轨](assets/2026-12-01-model-picker-reasoning-adaptive/claude-two-levels-light.png)

![DeepSeek 深色滑轨](assets/2026-12-01-model-picker-reasoning-adaptive/deepseek-three-levels-dark.png)

## 5. 怎么自己复核

前置条件是仓库依赖和本机 Google Chrome 已安装。以下命令启动本机回环夹具并自动关闭无头浏览器；它只使用合成目录。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/node/bin:$PWD/.dravion/orca-toolchain/node_modules/.bin:$PWD/node_modules/.bin:$PATH"
TAVRO_BACKGROUND_LAUNCH=1 \
TAVRO_FIXTURES_BROWSER='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
timeout 180 "$PWD/.dravion/orca-toolchain/node_modules/node/bin/node" \
  docs/reports/assets/2026-12-01-model-picker-reasoning-adaptive/verify-adaptive-effort.mjs
timeout 60 pnpm test src/main/cc-switch/cc-switch-model-catalog.test.ts src/main/cc-switch/cc-switch-settings.test.ts --maxWorkers=2
```

## 6. 参考

- 需求与阶段完成记录：[R97 EffortSlider](../requirements.md#r97-effort-slider-component-20261201) · [OT 桌面完成记录](../milestones/OT-desktop.md#model-picker-reasoning-adaptive-20261201)
- 来源登记：[EffortSlider 和型号档位](../source-provenance.md)
- 实现：`src/main/cc-switch/cc-switch-model-catalog.ts`、`src/renderer/src/components/native-chat/session/options/controls/NativeChatReasoningCard.tsx`、`src/renderer/src/components/ui/effort-slider.tsx`
- 前序滑杆组件报告：[集成与动画适配](2026-12-01-effort-slider-component.md)

本轮未提交；工作区保留原有的其他未提交改动。
