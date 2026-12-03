# OT　Code 连接与配色修复

日期：2026-11-29。范围：R97、ADR-077，本机 Code 模式。

## 1. 结论

修复包已经通过真实隐藏窗口验收：打开包含旧扩展安装目录的文件夹也能连接，未保存保护正常，右侧会话跟随 Code 主题。当前旧 App 没有完成正常退出，因此安装版暂未替换，验证后的新包已经暂存。没有强制结束旧窗口或丢弃编辑内容。

## 2. 做完了什么

**修复用户目录下的连接失败。** 原扩展安装在用户目录中；当整个用户目录作为未信任项目打开时，VS Code 会禁止激活位于项目内的扩展，即使其声明支持受限模式。这与用户已有日志中“安装成功、没有激活记录”的现象一致，隔离目录也复现了同样问题。

连接桥现在随 App 作为内置组件加载，不再每次启动向项目 profile 重装。启动前校验内置文件与应用资源逐字节一致；旧版 profile 副本通过原生 CLI 定向卸载，其他扩展、主题、字号与草稿备份保持。迁移期间仅 CLI 使用空的内置扫描目录，运行中的编辑器仍加载完整系统扩展；项目的信任限制没有关闭。

**统一 Code 与会话颜色。** 本包带入此前尚未安装的主题统一与原生侧栏改动。右侧原生聊天使用 Code 侧栏背景，输入区、标签及菜单沿用对应颜色角色，不再出现截图中的整块白色会话区；返回协作模式恢复原外观。该部分复用既有实现，本轮没有再复制一套主题或聊天逻辑。

**保留保存和退出语义。** 受限模式中可以编辑、保存，未保存内容会阻止关闭；保存后正常退出成功。终端仍要求项目获得信任，连接恢复并不放宽该限制。重载后连接恢复，旧配置中的主题、字号、其他扩展及合成草稿备份均保留。

## 3. 尚未完成

**系统安装版尚未切换。** 已请求旧 App 正常退出，但进程仍在运行；当前实例之前报告连接不可用，不能据此假定编辑器内没有修改。新包已暂存于 `/Applications/.Dravion-code-bridge-20261129.app`，旧版仍为 `1.4.214-local.20261129.first-message`。请保存需要保留的修改并正常退出，之后可继续执行已准备好的安装脚本，不需要重新授权安装。[安装回执](assets/2026-11-29-code-bridge-builtin/installation.json)

本轮实机覆盖 macOS ARM64，本机隐藏窗口使用隔离 HOME、合成项目及模型响应；未向真实模型或账号发送请求，也没有验证 Windows、Linux 或远程 Code。

## 4. 证据

连接问题先在上一轮包中复现，再用本轮最终包执行相同目录结构并加入旧版扩展迁移。基线中刷新按钮无法启用，扩展宿主没有桥激活记录；修复包成功连接、保留受限模式、迁移并完成编辑保存与正常退出。证据只包含合成测试数据，不复制日常用户数据库或日志。

| 验证 | 结果与入口 |
| --- | --- |
| 旧包复现 | [失败回执](assets/2026-11-29-code-bridge-builtin/parent-baseline/result.json)，保留原失败 |
| 开发版旧配置迁移 | [通过回执](assets/2026-11-29-code-bridge-builtin/parent-development-final/result.json)，13.790 秒 |
| 最终包旧配置与保存保护 | [通过回执](assets/2026-11-29-code-bridge-builtin/packaged-parent/result.json)，17.493 秒 |
| 最终包主题与会话 | [通过回执](assets/2026-11-29-code-bridge-builtin/packaged-theme/code-themes-electron-result.json)，18.988 秒，无页面异常 |
| 完整回归 | [结果](assets/2026-11-29-code-bridge-builtin/full-verify/result.json)，289 个文件、1,568 项；类型与导入边界通过，各测试进程硬超时 60 秒 |
| 扩展安全回归 | [6 项通过](assets/2026-11-29-code-bridge-builtin/verification/extension-security.txt)，覆盖草稿、路径、符号链接与项目身份 |
| 本轮增量门禁 | [输出](assets/2026-11-29-code-bridge-builtin/scoped-gate-output.txt)，25 类中 21 类通过；4 类既有同步 I/O、阻塞帮助函数及定时器基线失败，均未涉及本轮四个文件 |
| 包内容与签名 | [通过回执](assets/2026-11-29-code-bridge-builtin/package-result.json)，名称、图标、arm64、1,342 个渲染资源及 main/preload 一致 |

最终桌面构建 26.372 秒、Web 资源生成 2.889 秒、独立打包 50.700 秒。包版本为 `1.4.214-local.20261129.code-bridge`，桥扩展为 `1.1.1`，ASAR SHA256 为 `3dee7581bd24e554bada6e4a80e5619ae72b686989d022c900fb58b04d893b02`。

新包位于 `.dravion/code-bridge-builtin/package/mac-arm64/Dravion.app`，属于可清理构建产物；截图、脚本、补丁和测试结果均另存本报告资产目录。初次打包因重新构建后缺失 Web 清单而明确失败，重新生成后最终打包通过，没有跳过该校验。

下图来自最终包的真实隐藏窗口，固定视口 1440×960，展示 Solarized Light 及内嵌会话。它证明同一包中的布局和颜色，不代表真实账号调用验收。

![浅色 Code 与会话使用对应主题色](assets/2026-11-29-code-bridge-builtin/packaged-theme/03-native-sidebar-light.png)

深色主题同样保留原有聊天与草稿。测试还覆盖侧栏拖动、窄窗口、模型账号菜单、合成第二轮保存、重载和另开目录。

![深色 Code 与内嵌会话](assets/2026-11-29-code-bridge-builtin/packaged-theme/02-native-sidebar-dark.png)

## 5. 自行复核

使用仓库的 Node 24、pnpm 12.18.0 和已构建 App；回环 socket 与隐藏 Electron 需要本机执行权限。每次使用新的证据目录，脚本负责关闭测试窗口、回收本次进程并删除临时资料。

```sh
cd /Users/dragonfly/codeproject/Dravion
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" pnpm exec tsx \
  docs/reports/assets/2026-11-29-code-bridge-builtin/verify-parent-workspace.mts \
  .dravion/code-bridge-builtin/package/mac-arm64/Dravion.app \
  /private/tmp/dravion-code-bridge-new-check --home-root
```

旧 App 正常退出后，使用 `python3 docs/reports/assets/2026-11-29-code-bridge-builtin/install-verified.py` 继续安装。脚本再次核对签名与摘要，只替换 App，保留旧包，不写用户数据；旧进程仍运行时不会替换。

## 6. 参考

本轮只改四个产品源码文件。[补丁](assets/2026-11-29-code-bridge-builtin/source-changes.diff)与[指纹](assets/2026-11-29-code-bridge-builtin/source-changes.json)相对于本轮开始时的工作区，保留其他会话已有修改。

需求见 [R97](../requirements.md#r97-code-bridge-builtin-20261129)，完成记录见 [OT](../milestones/OT-desktop.md#code-bridge-builtin-20261129)，边界见 [ADR-077](../decisions.md#adr-077)，复用来源见[来源登记](../source-provenance.md#code-bridge-builtin-20261129)。工作分支保持 `desktop/scheduler-visuals`，没有提交、推送或修改真实 Git 索引。
