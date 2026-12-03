# 模型菜单原版还原与目录加载修复

日期：2026-12-01。对应 R97 普通聊天与 Code 的共用模型控件。

## 1. 结论

模型菜单已按网页原版恢复尺寸、字体、排版和动画，并修复打开时没有请求模型接口的问题。新版已安装并打开，旧版正常退出；聊天与 Code 验收通过。官方 API 是否能返回目录仍取决于该来源的真实凭据和连通性。

## 2. 做完了什么

**原版视觉。** 恢复 416px 菜单、44px 胶囊触发器、56px 品牌栏、原版搜索和模型行。品牌切换淡入、箭头转向与分段指示器均保留动画。真实型号数量、中文文案和实际档位会改变内容高度，不把演示型号填进账号目录。

**思考特效。** 菜单底部恢复原版分段栏，点击“思考”打开 248px Effort Slider。两者共用真实等级状态；最高可用档位有三重扩散圈、闪光、弹跳、面板光晕和粒子尾迹。保留键盘、取消拖动、离屏暂停与减少动态效果。

**真实模型。** 打开来源立即请求已有生产接口，不再等手动刷新。空客户端目录可浏览明确标注的当前 API；点击型号才保存供应商。其他官方账号不会借用当前账号的型号，失败会显示具体原因和重试入口。

## 3. 未通过的边界

真实只读请求确认，当前 Codex 网关返回 4 个型号；它不是 OpenAI 官网直连。DeepSeek 官方返回 HTTP 401，需要有效 API 凭据；当前 Claude API 连接失败，需要该来源恢复可达。菜单不会隐藏这些错误或伪造成功。

Claude 客户端的当前配置返回 7 个目录条目。Codex 实时客户端探测因沙箱 SQLite 初始化受限未完成，不能据此断言官方订阅没有模型。账号管理接口本身只提供身份元数据；另一个账号未返回目录时保留登录检查和手动型号入口。

整仓增量检查仍有 9 类既有失败，涉及更新器 Node 类型、迁移基线、本地化及其他页面的 React 编译规则。本轮格式、lint、代码质量、设计系统和前端类型通过；没有修改不相关代码来掩盖这些失败。

## 4. 证据

视觉夹具使用 800×600、DPR 1 与原版相同的演示内容，另外检查浅深主题、320／375／1440px 边界、搜索、键盘及减少动画。完整 App 使用隔离合成账号与本机 HTTP 目录，证明真实 IPC、解析、保存和 Code 共用入口；线上接口请求另行记录。

| 项目             | 原版与实测                    |
| ---------------- | ----------------------------- |
| 三型号菜单       | 416 × 292.078125 CSS px       |
| 胶囊按钮         | 185.78125 × 44 CSS px         |
| 品牌栏／模型行   | 56px／53.125px                |
| 搜索输入／分段栏 | 314 × 24px／245.015625 × 31px |
| 滑杆卡片宽度     | 248px                         |

[原版测量](assets/2026-12-01-model-picker-fidelity/reference-measurements.json)、[视觉验收](assets/2026-12-01-model-picker-fidelity/verification.json)、[来源隔离验收](assets/2026-12-01-model-picker-fidelity/model-routing-verification.json)与[真实接口结果](assets/2026-12-01-model-picker-fidelity/live-model-catalog.json)可独立复核。

![还原后的原版三型号夹具](assets/2026-12-01-model-picker-fidelity/picker-light.png)

最终签名包中，聊天和 Code 自动加载一个只存在于 HTTP 返回值中的型号，随后保存供应商、模型和最大真实等级；页面异常为零，临时资料及已跟踪进程清理完成。[包内回执](assets/2026-12-01-model-picker-fidelity/packaged-ui-frozen/result.json)

![实际签名 App 的模型菜单（合成目录）](assets/2026-12-01-model-picker-fidelity/packaged-ui-frozen/installed-chat-picker.png)

最终版本为 `1.4.214-local.1796101928393.c276d0b22a8a`，arm64，沿用固定开发证书，通过严格签名检查。474 个 main、1 个 preload、1,740 个 renderer 资源与 5 个许可文件逐项符合构建时冻结的摘要；避免其他任务重建共享 out 后产生错误比对。[包校验](assets/2026-12-01-model-picker-fidelity/package-result.json) · [构建清单](assets/2026-12-01-model-picker-fidelity/build-manifest.json)

完整 release 构建成功；最终 JavaScript 构建 35.125 秒、签名打包 28.383 秒、包内验收 15.191 秒。增量检查为 22／31 类通过，失败原文和归属均保留。[检查结果](assets/2026-12-01-model-picker-fidelity/scoped-gate-output.txt) · [前端类型](assets/2026-12-01-model-picker-fidelity/verification/final-web-types.result.json)

安装时正常退出旧 PID 59466，原子替换 `/Applications/Tavro.app`，经桌面入口打开新版 PID 43144，1 个可见窗口稳定 10.38 秒。安装后签名和 ASAR 再次验证；旧包保留在 `.dravion/model-picker-fidelity/previous-Tavro.app`，用户资料未清理。[安装回执](assets/2026-12-01-model-picker-fidelity/installation.json)

## 5. 自己复核

在仓库根目录使用 Node 24、pnpm 12.18.0 和已安装的 Chrome，执行下列本地组件检查。脚本会自动关闭它启动的浏览器和服务。

```sh
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
TAVRO_BACKGROUND_LAUNCH=1 node docs/reports/assets/2026-12-01-model-picker-fidelity/verify-fidelity.mjs
TAVRO_BACKGROUND_LAUNCH=1 node docs/reports/assets/2026-12-01-model-picker-fidelity/verify-model-routing.mjs
```

在 App 中打开聊天模型胶囊，可切换品牌或搜索型号；点击“思考”查看独立滑杆。切换 Code 后使用同一菜单。不同来源失败时按显示的错误检查对应凭据或连接。

## 6. 参考

需求、来源、源码与验收相互关联，旧版本记录继续保留。本轮没有提交、推送或改动真实 Git 索引。

[R97](../requirements.md#r97-model-picker-fidelity-20261201) · [阶段记录](../milestones/OT-desktop.md#model-picker-fidelity-20261201) · [来源登记](../source-provenance.md) · [本轮源码差异](assets/2026-12-01-model-picker-fidelity/source-changes.diff)
