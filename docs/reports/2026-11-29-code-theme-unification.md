# Code 与智能体会话主题统一

日期：2026-11-29（Asia/Shanghai）。对应 R97 与 ADR-077。

## 结论

Code 与右侧智能体会话已经使用同一主题，新版独立 App 的真实运行验收通过。当前日常窗口仍是此前版本，本轮没有关闭它或替换正在运行的安装包。

## 做完了什么

此前 Code 按项目保存主题，智能体会话却继续读取 Dravion 或终端的主题，背景与明暗模式因此不同。现在 Code 模式直接使用原生工作台实际生效的颜色，会话、标题栏、标签和弹出菜单一起切换；原生浅深色和扩展主题都适用。

返回协作模式恢复原 Dravion 配色，Code 项目主题仍保存在原位置。会话继续复用同一编辑器、草稿、账号、模型与历史；字体和字号不随配色改写。系统深浅切换以及“会话跟随终端”设置不会覆盖正在显示的 Code 主题。

实现复用现有主题变量、主题绘制与文字对比度校正，没有新增一套硬编码主题。主题消息只接受当前受管 iframe 的来源与会话，颜色角色有白名单和长度限制；不会接收任意 CSS，临时外观不会写入协作主题或启动缓存。

## 当前窗口与验证边界

新版为 `1.4.214-local.20261129.unified-theme`，位于 `.dravion/code-theme-unification/package/mac-arm64/Dravion.app`。当前 `/Applications/Dravion.app` 仍运行 `1.4.214-local.20261129.first-message`，进程 12748。正常退出当前 App 后打开新版，才能在日常窗口看到这次修复；本轮没有强制结束进程或改写真实用户资料。[版本核对](assets/2026-11-29-code-theme-unification/running-app.json)

本轮验证为 macOS arm64、本机 Code runtime 与隔离合成会话，没有调用真实模型。远程工作台沿用原主题链路，Windows／Linux 实机和其他所有第三方主题未逐一验证。

完整回归已通过，增量门禁仍有 8 类已有问题：其他迁移文件的同步文件操作、阻塞 SQLite／辅助调用、轮询、本地化及 React 编译兼容。本轮文件未出现在最终失败位置，没有放宽基线或将整仓门禁表述为通过。

## 证据

验收使用真实隐藏 Electron 窗口，视口固定 1440×960。截图与像素色值取自实际渲染；测试资料、账号来源与模型回复为合成数据，不能证明线上模型服务质量。

| 检查 | 结果 |
| --- | --- |
| 定向回归 | 3 文件、18 项通过，包含 iframe 颜色边界及现有 Code 生命周期／持久化；[回执](assets/2026-11-29-code-theme-unification/verification/targeted.result.json) |
| 完整验证 | 288 文件、1,567 项通过，四工程类型与导入边界通过；207.249 秒，15 批测试，每个测试进程硬超时 60 秒；[逐批结果](assets/2026-11-29-code-theme-unification/full-verify/result.json) |
| 增量门禁 | 42 类中 34 类通过，包含格式、lint、类型、单测、代码质量及导入边界；[原始输出](assets/2026-11-29-code-theme-unification/scoped-gate-output.txt) |
| 最终桌面与 Web 构建 | 24.056 秒和 3.343 秒通过；[桌面](assets/2026-11-29-code-theme-unification/verification/build-release-final.result.json)、[Web](assets/2026-11-29-code-theme-unification/verification/build-web.result.json) |
| 最终构建隐藏验证 | 22.290 秒通过，覆盖三类主题、菜单、终端匹配、系统变化、模式切换、原生重载及跨项目重开；[结果](assets/2026-11-29-code-theme-unification/hidden-release/code-themes-electron-result.json) |
| 独立包与签名 | 标准打包 46.052 秒通过；名称、图标、本机签名、arm64、主进程与渲染资源一致，标准 PTY 自检通过；[包检查](assets/2026-11-29-code-theme-unification/package-result.json) |
| 包内实际交互 | 26.824 秒通过同一套验收；无页面异常，草稿与编辑器保持，观察到的测试进程退出、临时资料删除；[结果](assets/2026-11-29-code-theme-unification/packaged-theme/code-themes-electron-result.json) |

包内渲染检查确认，默认深色的代码与会话背景均为 `#1f1f1f`，Solarized Light 均为 `#fdf6e3`，离线扩展主题均为 `#142231`。对比度校正可能提高文字亮度或深度，背景仍保留原主题颜色。

![浅色下代码与会话统一](assets/2026-11-29-code-theme-unification/packaged-theme/03-solarized-light-unified.png)

扩展主题切换与原生重载后，两侧仍显示同一背景，主题菜单继续使用原生选择入口。

![扩展主题下代码与会话统一](assets/2026-11-29-code-theme-unification/packaged-theme/08-extension-theme-reloaded.png)

第一次全量验证因沙箱禁止监听回环端口而失败，放行后同一源码完整通过。早期验收脚本修正了模块格式、截图读取函数和原生目录框预填时序；失败回执保留在本报告资产目录，最终以 `hidden-release` 和 `packaged-theme` 为准。

## 自行复核

本机需要 Node 24、pnpm 12.18.0、现有依赖与 Code runtime，并允许回环端口及隐藏 Electron 测试。下列命令使用独立 App 和新的证据目录，结束后清理本次测试进程与临时 HOME。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
ORCA_BACKGROUND_LAUNCH=1 timeout -k 10 180 node_modules/.bin/tsx \
  docs/reports/assets/2026-11-29-code-theme-unification/verify-theme-sync.mts \
  .dravion/code-theme-unification/package/mac-arm64/Dravion.app \
  /private/tmp/dravion-unified-theme-review
```

日常使用可在 Code 顶部“主题”中切换深色或浅色，观察右侧会话与菜单同步，然后切回 Dravion 协作模式确认原配色恢复。Code 项目选择无需重新设置。

## 参考

产品源码共 12 个文件（含测试和迁移验证清单），已保留本轮补丁与指纹。未提交或推送，保留 `desktop/scheduler-visuals` 分支及其他会话已有改动。

- [源码补丁](assets/2026-11-29-code-theme-unification/source-changes.diff)与[指纹](assets/2026-11-29-code-theme-unification/source-changes.json)
- [需求](../requirements.md#r97-code-theme-unification-20261129)、[完成记录](../milestones/OT-desktop.md#code-theme-unification-20261129)、[ADR-077](../decisions.md#adr-077)
- [复用来源](../source-provenance.md#code-theme-unification-20261129)与[原主题独立行为](2026-11-28-code-themes-conversations.md)
