# OT · Orca 迁移与单一源码交付

日期：2026-11-27  
范围：R97、ADR-076、OT0–OT5  
结论：源码迁移、离线验收和旧代码清理完成；真实供应商调用的验证边界如下。

## 1. 一句话结论

现在只有一份基于 Orca 二开的产品源码，保留原生界面并接入指定能力，开发构建和本机验证已通过。真实翻译供应商与登录账号生图尚未完成在线验收。

## 2. 做完了什么

**模型与翻译。** 模型菜单打开直接显示本地目录，按 AI 提供商、模型、CC Switch API 供应商选择，随后使用紧凑推理滑条。选择会进入实际会话参数；发送与接收翻译分别控制，保留原文、取消、流式结果和明确错误。

**知识库与生图。** 两者从 Orca 原生工具入口打开。知识库支持阅读、编辑、搜索和显式导入旧索引；来源和历史修订经过校验。生图复用 Orca Codex 账号，显示真实账号状态，保存批次、结果与未知状态。

**网络与代理。** 设置中区分整机观察和受管连接，提供严格代理、DNS／WebRTC 保护、独立 Claude 代理及阻止规则。保护覆盖接入 Orca 的请求与进程，不接管电脑上其他独立应用。

**项目整理。** Orca 源码从嵌套目录移到仓库根，保留 src、config、tests、native、mobile、cloud 等原生结构，删除 16 个旧源码目录与旧根依赖。历史文档、品牌资产、用户数据和其他工作树保留；旧私密配置仅移动到本机忽略目录。

## 3. 没做完什么

**在线调用验收。** 隔离生图探测取得的账号为 null，实际生成 0 回合；翻译只验证了本地协议、失败和原文保护。要复核在线结果，需要在 Orca 登录可用 Codex 账号，并在翻译设置填入可用配置。本轮没有把合成结果当作真实服务成功。

**发布与跨平台运行。** 本轮交付源码与 macOS 开发构建，没有签名、发布或替换日常安装的应用。Windows、Linux、手机端和远程主机没有重新运行端到端验收；原生代码保留，新增工具限定桌面接口。

## 4. 证据

最终检查均对应实际源码或真实进程，证据已保存在本报告同名 assets 目录。

Orca 增量检查在隔离的固定上游基线中执行；搬到仓库根后，另行重跑 npm 验证、构建与 Electron。这样保留本次迁移的检查范围，也提供不依赖临时副本的日常复核入口。

| 验证 | 结果与范围 |
| --- | --- |
| [根目录 npm run verify](assets/2026-11-27-orca-migration/verification/root-verify-result.json) | 四个桌面类型项目、导入边界、112 测试文件与 652 用例通过；每个测试进程不超过 60 秒 |
| [Orca 增量检查](assets/2026-11-27-orca-migration/verification/final-gate-result.json) | 54 项有完整通过证据：全量 52 项先通过，修正单处格式问题后复验剩余 2 项 |
| [Electron 正常构建](assets/2026-11-27-orca-migration/verification/root-build-production.txt) | 构建成功，sandbox preload 验证通过 |
| [真实隐藏窗口](assets/2026-11-27-orca-migration/verification/root-electron-e2e.txt) | 1280×860；知识保存／重开、生图无账号状态、翻译与网络配置持久化，5.8 秒通过 |
| [模型菜单交互](assets/2026-11-27-orca-migration/verification/model-picker-interactions.json) | 360×640 深浅色、键盘操作、模型与供应商及等级保留，无页面错误 |
| [Chromium DNS／WebRTC](assets/2026-11-27-orca-migration/verification/chromium-network-result.json) | 真实 Chromium 经合成回环代理加载页面；0 系统 DNS 事件、0 STUN UDP 包，上游失效明确失败 |
| [旧代码清理](assets/2026-11-27-orca-migration/verification/cleanup-result.json) | 16 个旧源码目录已删，暂存已清除，4 处本地配置／认证材料保留 |
| [验证进程退出](assets/2026-11-27-orca-migration/verification/process-cleanup.json) | 本次 Electron、fixture 服务和临时验证进程均已退出 |

下图来自实际隐藏 Electron 窗口。笔记内容是隔离验收数据，证明原生导航和知识库保存／重开，不代表导入了日常数据。

![Orca 原生窗口中的知识库](assets/2026-11-27-orca-migration/ui/knowledge-light.png)

模型菜单与滑条截图来自真实 renderer 组件夹具，使用明确的示例供应商。两张图分别展示 360 像素窄窗浅色菜单和深色等级滑条，不证明示例账号可调用模型。

![窄窗三列模型菜单](assets/2026-11-27-orca-migration/ui/model-picker-360-light.png)
![选择后的推理等级滑条](assets/2026-11-27-orca-migration/ui/reasoning-360-dark.png)

## 6. 怎么自己复核

在仓库根执行。首次安装需要 Node 24、pnpm 12.18.0 与网络；本机已保留独立工具链和依赖，因此无需再次安装。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export ORCA_PNPM_GLOBAL_VIRTUAL_STORE=0
export PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false

npm run verify
pnpm --config.verify-deps-before-run=false dev
```

开发窗口中，从工具入口打开知识库、生图；在设置中检查翻译与网络。模型菜单使用本机 Orca 目录与 CC Switch 配置，未配置时显示明确原因，不会为了打开菜单启动联网探测。

若要重跑本机隔离网络验证，可执行下列命令。它仅使用回环服务与合成目标，启动隐藏 Chromium 后自动关闭。

```sh
node docs/reports/assets/2026-11-27-orca-migration/verification/chromium-network-smoke.mjs
```

完整复跑路径与边界见 [README](../../README.md)。旧配置位置为 .dravion/legacy-local-state/2026-11-27，目录被 Git 忽略，不要提交其中内容。

## 7. 参考

需求、阶段记录和来源共同限定本次交付，历史方案不作为新产品的功能承诺。

- [R97 需求](../requirements.md#r97)与 [ADR-076](../decisions.md#adr-076)
- [OT 完成记录](../milestones/OT-desktop.md#完成记录)与[功能保留清单](../design/2026-11-27-desktop-retention.md)
- [源码来源](../source-provenance.md)与[相对 Orca 上游的修改指纹](assets/2026-11-27-orca-migration/verification/source-changes.json)
- [知识索引导入](assets/2026-11-27-orca-migration/verification/swift-knowledge-import.json)、[真实系统网络采样](assets/2026-11-27-orca-migration/verification/system-probe-result.json)和[生图账号探测](assets/2026-11-27-orca-migration/verification/codex-capability.json)

本轮保留在 desktop/scheduler-visuals，未提交或推送；用户原有的其他文档改动继续保留。
