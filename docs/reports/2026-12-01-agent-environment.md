# Agent 环境检测与可回滚系统配置

日期：2026-12-01。范围：R97、OT 桌面，参考本机 Muyu 2.0.6。

## 1. 当前结论

环境检测、配置预览和持久还原已接入聊天与 Agent 设置，针对性验证和桌面构建完成。重新打开读取已保存结果，配置前保存原值，重启后仍能还原。当前安装版尚未替换，整体门禁仍有仓库既有问题。

## 2. 做完了什么

**跟随正在使用的 Agent。** Claude 和 Codex 的聊天顶部、Agent 设置均提供环境检测入口，并显示真实执行主机。面板检查网络出口、系统定位服务、时区、地区、首选语言和官方接口匿名响应。首次没有报告时检测一次，之后只有点击重新检测才联网。

**先看修改，再一键配置。** macOS 面板列出时区、地区和首选语言的原值与目标值，点击后通过系统授权执行，并重新读取确认。界面明确这些设置影响主机上的所有应用。定位服务只显示状态和手动入口说明，Windows／Linux提供只读检测。

**重启仍能还原。** 配置前持久保存一份绑定主机的原值；未设置的键保存为 null，还原时删除该键。部分写入失败也保留记录。切换到另一个 Agent 仍看得到原配置的还原入口；必须先恢复已有配置才能再次配置，避免互相覆盖。

如果你在配置后手动修改了某个字段，还原会先恢复其他字段，保留手动值并报告冲突。检测和恢复记录均绑定宿主身份，不能把共享目录中另一台电脑的记录当作本机结果。

管理员授权完成后还会再次核对原进程、恢复记录和事务锁，拒绝已失去归属的旧授权。界面里涉及配置与恢复的59个翻译键加入受保护清单，插件语言包不能改写这些提示。

**显示真实的网络含义。** 使用现有应用／Claude 代理通道，比较 IP 查询和官方 API 的路线；路线不同、无法确定或检测途中变化时，不生成自动配置计划。官方接口的 HTTP 401 只表示收到响应，不表示登录成功或有模型权限。请求不带账号凭据、聊天或模型请求内容。

## 3. 交付边界

本轮没有改动用户真实系统设置。系统读取做了本机只读验证，配置与恢复使用临时文件适配器验证；管理员授权弹窗和真实时区／地区／语言更改不能由这些测试推定通过。当前 Agent 目录没有 Gemini 集成，因此暂时只在 Claude／Codex 的现有入口展示；共享契约已经包含 Gemini。

远端必须声明环境检测能力；未识别的 SSH／上下文目标不回退到本机。独立 Node 宿主没有可验证的代理解析时，出口路线显示未知并禁用自动配置。直连表示当前 HTTP 代理层的选择，不排除系统 VPN；同一代理端点也不保证代理服务对不同目标采用同一出口。

旧的签名安装步骤曾被自动审批超时拦截，命令未执行；此前沙箱签名另报 `No unique stable macOS signing identity`。本轮未绕过签名或替换日常安装，旧 App 仍是旧版。完成安装需要有效稳定签名身份和本机签名／安装操作获准。[安装内容核对](assets/2026-12-01-agent-environment/installed-app-status.json)

最终整体门禁没有通过。剩余16项包括既有更新器3处类型错误、迁移与阻塞调用基线、本地化、测试runner登记和其他工具页React Compiler。没有把这些错误藏掉或扩展修改其他任务的代码；详情和前后对照保留在证据中。

## 4. 证据

持久化集成测试使用真实临时文件和进程锁，证明关闭后再创建服务不联网、报告损坏时仍可恢复原设置，以及过期报告、路线变化和不同主机记录不能授权写入。[集成测试回执](assets/2026-12-01-agent-environment/verification/service-persistence-tests-authorized.result.json)

网络边界4项、系统事务17项、持久化集成2项分别通过。事务覆盖先保存原值、缺失键还原、双Agent竞争、部分失败、手改冲突、异宿主和不安全文件拒绝、失主的延迟授权；守卫仅执行无害命令。真实macOS适配器仅做只读结构验证。[网络测试](assets/2026-12-01-agent-environment/verification/network-boundary-tests.result.json) · [事务测试回执转录](assets/2026-12-01-agent-environment/verification/system-environment-transaction-tests.txt) · [只读脱敏摘录](assets/2026-12-01-agent-environment/verification/system-environment-adapter-readonly.txt)

最终限定门禁覆盖39个文件，42项检查中26项通过、16项失败，检查耗时45.2秒；外层66.763秒，单项60秒和总900秒上限均未触发。新增的5处类型断言和5处提前创建schema问题已修正；格式、lint、变更代码质量、关联测试、RPC目录及导入边界通过。真实Git索引未改，临时验证仓库已清理。[完整输出](assets/2026-12-01-agent-environment/scoped-gate-output.txt) · [失败归属对照](assets/2026-12-01-agent-environment/scoped-gate-analysis.json)

受保护翻译清单的59个本轮键齐全；全量生成校验仍因迁移前遗留的58处排序差异报陈旧，键和前缀没有缺失。本轮保留其他任务原有顺序。[具体对照](assets/2026-12-01-agent-environment/protected-copy-verification.json)

最终 `electron-vite build --mode e2e` 成功，耗时18.84秒，构建期间本轮源码不变。输出包含主进程、preload和renderer；这是未签名的编译产物，不是已安装App。持久证据为日志和2668个产物的指纹，`out/`本身可随构建清理。[构建回执](assets/2026-12-01-agent-environment/verification/desktop-build.result.json) · [构建日志](assets/2026-12-01-agent-environment/verification/desktop-build.txt) · [产物指纹](assets/2026-12-01-agent-environment/build-artifacts.json)

界面用生产组件和合成报告生成26张浅深色截图，覆盖正常、需检查、恢复、跨Agent恢复、冲突、窄屏、等待授权、不可用和损坏缓存；没有页面错误。截图证明排版和状态呈现，不证明真实系统授权与外网连通性。浏览器和fixture服务已关闭。[前端验证](assets/2026-12-01-agent-environment/renderer-verification.json)

![环境检测深色状态](assets/2026-12-01-agent-environment/agent-environment__AgentEnvironmentPanel--inconsistent.dark.png)

![完整变更预览](assets/2026-12-01-agent-environment/agent-environment__AgentEnvironmentPanel--changePreview.light.png)

![窄屏还原入口](assets/2026-12-01-agent-environment/agent-environment__AgentEnvironmentPanel--narrowRestoreAction.light.png)

## 5. 自行复核

在已安装依赖的本仓库使用 Node24／pnpm12.18.0。测试仅写临时目录，真实进程身份读取和fixture监听需要本机权限，不修改日常系统配置。后端每次测试硬超时60秒。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export TAVRO_BACKGROUND_LAUNCH=1
python3 docs/reports/assets/2026-12-01-agent-environment/run-check.py --name environment-tests --timeout 60 -- pnpm test src/main/agent-environment/agent-environment-network.test.ts src/main/agent-environment/agent-environment-service.test.ts src/main/agent-environment/system-environment-transaction.test.ts --maxWorkers=2
timeout 900 pnpm fixtures:shot agent-environment/AgentEnvironmentPanel --theme both --out docs/reports/assets/2026-12-01-agent-environment --json
pnpm fixtures:shot --stop
python3 docs/reports/assets/2026-12-01-agent-environment/run-check.py --name desktop-build --timeout 900 -- pnpm exec electron-vite build --mode e2e
```

## 6. 参考

本轮沿用当前分支的已有工作，没有提交、推送、创建工作树或清理其他改动。源码、需求和参考材料可分别查阅。

- [R97 需求](../requirements.md#r97-agent-environment-20261201)、[OT完成记录](../milestones/OT-desktop.md#agent-environment-20261201)、[源码来源](../source-provenance.md#agent-environment-20261201)。
- [参考观测](assets/2026-12-01-agent-environment/reference-observations.json)、[修改清单](assets/2026-12-01-agent-environment/source-files.json)、[精确补丁](assets/2026-12-01-agent-environment/source-changes.diff)。
- [网络侧栏的范围与验证](2026-12-01-network-muyu-routing.md)。
