# API 来源与模型设置分离

模型菜单和等级滑动器已按两份组件适配完成，新 App 已安装并后台启动。普通聊天及 Code 侧栏的隐藏验收通过，原会话、草稿和配置均保留。

## 做完了什么

输入框底部现在有两个入口。左侧选择 API 提供商或账号，右侧选择模型并在同一菜单中拖动思考等级。模型菜单采用第一份组件的品牌栏、搜索、圆角列表与胶囊按钮，底部使用第二份组件的粗轨道、刻度和明亮滑块。

快速模式位于左侧图标栏底部，Claude Fast 与 Codex serviceTier 使用原保存流程，多速度渠道仍可选择 Flex。Gemini 和 Grok 使用所给图标；不支持速度或等级时不提供虚假的可写配置。

切换来源、模型、等级和速度均保留其他配置以及输入草稿。两个弹层统一管理开关，并修复关闭动画把焦点拉回旧按钮的问题。模型选中后菜单继续打开，可直接调节等级。

## 实现边界

第二份组件没有附带导入的 canvas／motion 辅助文件。本次用项目已有 Slider 和 CSS 实现轨道、刻度、文字反馈与拖动提交；未完整移植持续粒子拖尾、爆发和弹簧动画。实际等级取自会话或渠道目录，不加入演示 Ultracode、多智能体权限及演示模型。

## 证据

下图来自隐藏 Chromium 的实际组件渲染，使用合成账号和模型资料。

![深色模型菜单与 Fast](assets/2026-11-29-separate-model-effort/codexFast.png)

![浅色 API 来源菜单](assets/2026-11-29-separate-model-effort/source-light.png)

[界面验证回执](assets/2026-11-29-separate-model-effort/split-ui-result.json)覆盖浅深主题、窄栏、键盘、拖动、保存拒绝与草稿保护；测试结束已关闭浏览器及本地服务器。它不证明真实供应商额度或在线响应。

![新 App 的 Code 侧栏](assets/2026-11-29-separate-model-effort/packaged/code-model-menu.png)

源码和签名包均通过真实隐藏 Electron 验收：选择合成渠道、保存模型与等级、切到 Code、恢复默认等级，实际 IPC 回执与界面一致。历史消息和 Tiptap 编辑器实例保留，草稿未发送；Restricted Mode 未关闭。[源码验收](assets/2026-11-29-separate-model-effort/electron/result.json) · [包内验收](assets/2026-11-29-separate-model-effort/packaged/result.json)

桌面构建在 22.074 秒完成，Web 投影在 3.558 秒完成。[桌面构建](assets/2026-11-29-separate-model-effort/verification/build-release.result.json)和[Web 构建](assets/2026-11-29-separate-model-effort/verification/web-projection.result.json)保留完整命令及退出码。

本轮格式、lint、变更代码质量、桌面类型及导入边界检查通过。全仓门禁仍有其他模块的 6 类失败：定时器、主进程同步 SQLite、遗漏翻译、词典残留、词条提取和 React compiler。详情见[门禁原始输出](assets/2026-11-29-separate-model-effort/scoped-gate-output.txt)，未将全仓门禁记为通过。门禁使用临时 Git 元数据，真实索引未改动。[源码差异](assets/2026-11-29-separate-model-effort/source-changes.diff)

安装版本为 `1.4.214-local.1795962252414.c276d0b22a8a`，位置是 `/Applications/Tavro.app`。沿用固定 Apple Development 证书，1,341 个界面资源与构建一致；本机开发签名未公证。旧包正常退出后替换，没有强制结束或修改用户数据。[签名与资源](assets/2026-11-29-separate-model-effort/package-result.json) · [安装](assets/2026-11-29-separate-model-effort/installation.json) · [后台启动](assets/2026-11-29-separate-model-effort/installed-launch.json)

安装后移除了本轮候选副本和旧包备份，两者删除前合计分配约 2.86 GB；当前安装包哈希保持一致。保留固定签名记录、源码和永久验证资料。测试临时 HOME、浏览器、Electron 与其已观测子进程已关闭清理。[清理回执](assets/2026-11-29-separate-model-effort/cleanup.json)

## 用户怎么自己复核

在仓库根目录，使用已安装 Node 24 与 pnpm 12.18.0，执行下列离屏验证。脚本使用本机 Chromium 和合成数据，不调用真实模型。

```sh
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" ORCA_BACKGROUND_LAUNCH=1 timeout 180 node docs/reports/assets/2026-11-29-separate-model-effort/verify-split-picker.mjs
```

在已安装的 Tavro 中，点击输入框底部左侧来源按钮选提供商，再打开右侧模型按钮。菜单左栏筛选品牌，右侧选模型，底部拖动等级；左下闪电控制 Fast。Code 窄侧栏会显示紧凑图标，悬停或键盘聚焦可读到当前选择。

## 参考

需求见 [R97](../requirements.md#r97-separate-model-effort-20261129)，决策见 [ADR-076](../decisions.md#adr-076)，完整记录见 [OT](../milestones/OT-desktop.md#separate-model-effort-20261129)。组件实现位于 `src/renderer/src/components/ui/model-picker.tsx`、`effort-slider.tsx` 和 `src/renderer/src/components/native-chat/session/options/controls/`，来源指纹见[登记](assets/2026-11-29-separate-model-effort/user-components.json)。
