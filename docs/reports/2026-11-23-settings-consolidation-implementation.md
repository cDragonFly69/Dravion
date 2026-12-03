# 工作空间、设置与账号菜单整合

日期：2026-11-23。对应 R29、R65、R67、R82、R89、R96。

## 一句话结论

工作空间中的配置已融入同一个设置窗口，头像菜单精简为三个动作，员工管理和知识库进入主内容区。代码与开发版验收已完成，保留到统一批次构建安装。

## 做完了什么

设置固定为通用、账号与用量、连接与扩展、翻译、网络、运行与权限、数据与维护七类。保留原表单、保存命令与错误反馈，应用连接及本地插件直接嵌入，不再层层叠加功能弹窗。翻译 API 和网络都有独立分类。

头像菜单上方继续显示真实身份，下方只有账号与用量、设置、帮助与关于。原工作空间总入口已移除；额度悬浮仍在原位置，并能进入同一个账号页。员工管理位于员工列表旁，知识库保留主导航入口，两者都有返回聊天按钮。

旧外观、账号、翻译、网络、调度、桌面组件与工具发现入口映射到新分类。聊天草稿、账号绑定和原权限条件保留，窄窗口使用分类下拉框；Escape 关闭后恢复焦点。设置深链保留已打开的参考文档，原生聊天与新项目导航先关闭设置，避免目标被遮挡。

宿主明确声明是否支持上游电脑列表、手机配对和自定义域名。Dravion 未接入的三项不挂载，原生调度、已接入浏览器和权限仍走原实现；原上游宿主未声明该字段时保持兼容。帮助区保留版本、键盘快捷键和明确标注的上游许可。

## 没做完什么

本轮未独立打包安装，正式应用尚不因此报告更新。源码和脚本已冻结，由同批翻译、模型和导航改动统一构建与安装；用户无需重复确认。

本轮验收覆盖简体中文界面；七类新名称和新增说明未补齐全部上游语言。历史工作空间专用 smoke 中仍有旧外壳断言，本轮迁移了同批发布依赖的公共入口及 11 个脚本，未将未运行的旧专项宣称通过。

## 证据

设置专项、侧栏和嵌入连接组件验证分别证明分类路由、权限、焦点、原账号及翻译行为和错误路径。真实 Electron 验收使用隔离 Workspace、Swift 宿主和合成账号，不请求真实模型、不操作日常数据。

设置专项 101 项、侧栏 55 项、嵌入连接 24 项、宿主投影 148 项通过；这些集合有重叠，不相加为独立用例总数。最终类型检查与 UI／宿主构建通过，整库四片共 1,781 项通过、1 项既有跳过，边界、许可、架构及脚本检查通过。

| 验证 | 原始记录 |
| --- | --- |
| 设置、错误路径、搜索、权限与焦点 | [101 项](assets/2026-11-23-settings-consolidation-implementation/settings-final.json) |
| 头像与侧栏 | [55 项](assets/2026-11-23-settings-consolidation-implementation/sidebar.json) |
| 插件与应用连接嵌入 | [24 项](assets/2026-11-23-settings-consolidation-implementation/connectors.json) |
| 宿主投影及能力声明 | [148 项](assets/2026-11-23-settings-consolidation-implementation/settings-host.json) |
| 类型检查与最终开发构建 | [构建回执](assets/2026-11-23-settings-consolidation-implementation/build-frozen/verification.json) |
| 整库验证及最终架构复核 | [整库回执](assets/2026-11-23-settings-consolidation-implementation/repository-final/verification.json)、[架构复核](assets/2026-11-23-settings-consolidation-implementation/architecture-frozen.json) |
| 统一设置实际窗口 | [15 项检查](assets/2026-11-23-settings-consolidation-implementation/smoke-ready/result.json) |
| 同批额度与右栏兼容 | [额度 15 项](assets/2026-11-23-settings-consolidation-implementation/provider-quota-smoke/result.json)、[右栏 12 项](assets/2026-11-23-settings-consolidation-implementation/right-panel-smoke-2/result.json) |

最终设置窗口覆盖七分类、八个旧深链、三菜单、翻译编辑器、网络校验拒绝与实际保存、工作页面返回、草稿和账号绑定、浅深色及窄窗。正式包、在线模型和真实账号额度不在本轮窗口证据范围。额度／右栏兼容检查先于最后两处深链小修复，最终设置窗口和构建使用冻结输入。

![统一设置浅色](assets/2026-11-23-settings-consolidation-implementation/smoke-ready/settings-general-light.png)

![窄窗口网络设置](assets/2026-11-23-settings-consolidation-implementation/smoke-ready/settings-mobile.png)

首次窗口失败来自旧定位，第二次严格网络审计捕获未接入接口，已通过宿主能力门控修复。右栏首轮失败来自旧脚本多点一次开关，现先断言设置切换保留展开，再验 Escape 只关设置。追加参考内容保持检查时，关闭动作改用已存在的固定侧栏按钮。帮助测试首次因夹具未加载中文而失败，最终用同源翻译标签定位；这些失败记录均保留，不改写成通过。所有本轮隔离进程、端口与业务目录已由各次 fixture-cleanup 回执确认清理。

## 用户怎么自己复核

准备好仓库依赖和本机既有 Swift 宿主后，先构建开发版，再运行隔离窗口测试。该命令不替换正式应用。

```sh
npm --workspace @dravion/desktop-client run build
DRAVION_NATIVE_HOST=/Users/dragonfly/codeproject/Dravion/platforms/desktop/.build/out/Products/Release/DravionDesktopHost \
DRAVION_SMOKE_OUTPUT=/tmp/dravion-settings-consolidation-review \
node apps/desktop-client/scripts/smoke-electron.mjs --settings-consolidation
```

## 参考

需求、设计、阶段记录和交接状态互相对应，旧设计的离线检查不作为产品验收。

[需求](../requirements.md#settings-consolidation-20261123)、[设计](2026-11-23-settings-consolidation.md)、[U 阶段](../milestones/U-universal-desktop.md)、[源码来源](../source-provenance.md)、[交接状态](assets/2026-11-23-settings-consolidation-implementation/handoff.json)。
