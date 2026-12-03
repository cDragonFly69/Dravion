# OT Code 工作台交付报告

日期：2026-11-28  
范围：R97 的本机 Code 工作台与 OT 阶段增量  
状态：macOS ARM64 本机最终包验收通过；增量门禁单独列明

## 1. 一句话结论

完整 Code 工作台已经接入，右上角布局按钮、终端、Git、扩展和调试可以实际操作。开发版和最终签名安装包均通过 17 项隐藏窗口验收，门禁修复后仓库验证的 1,044 项测试通过；应用与完整证据已保留。

## 2. 做完了什么

**原生编辑器与布局。** Code 模式采用固定版本 Code OSS 工作台。右上角可以显示或隐藏主侧栏、底部面板、第二侧栏，并打开布局设置；文件编辑、保存、项目搜索和外部修改重载均走原生编辑器。

**真实开发工具。** 内置终端能在选中的项目运行 shell，Git 能查看差异、暂存和提交，Node 调试器能停在断点、读取变量并继续运行。VSIX 通过官方安装器登记，由真实 Node 扩展宿主激活；扩展目录已有索引时，Dravion 桥接扩展也能正常加载。

**项目与草稿保护。** Code 与 Dravion 协作模式切换时保留草稿，未保存时拒绝换目录。原生 File: Open Folder 先把目录交给 Dravion 注册，再检查实时草稿并切换，修复了上游先卸载旧工作台造成的失败。最近变更入口可以在 Code 中打开文件。

**恢复与独立运行。** Code 崩溃后提供“重启 Code”，恢复同一目录和扩展配置。随机回环端口变化后，Code 会再次要求信任目录；信任确认没有被绕过。正常退出、换目录和本轮模拟崩溃后，已观察到的 Code 服务、扩展宿主和 PTY 后代均已退出。

## 3. 没做完什么

**兼容范围。** 本轮只在 macOS ARM64 验收。本机之外的远程完整工作台、移动端、其他架构和数据库扩展没有对应实机或扩展验收；现有远程文件流程保留。Microsoft 专有 Marketplace／Remote 扩展的许可与 API 并不等同于 Code OSS，不能承诺任意 VS Code 扩展兼容。本轮无需用户补充操作。

**恢复边界。** 同一磁盘 profile 会保留，但本轮没有验证每一种未保存文档的崩溃备份恢复；重启确认会提示最近未备份编辑可能丢失。其他扩展通过新窗口或 `vscode.openFolder` 发起的换根请求仍可能被导航保护拒绝，已验收的入口是 Dravion 目录选择和原生 File: Open Folder。

**进程边界。** supervisor 每 500 ms 观察一次后代。POSIX 中在两次观察之间新建、立即脱离父链的 detached 进程可能漏掉；本轮测试证明已观察进程的清理，不能保证所有瞬时进程都被捕获。没有要求用户降低系统保护或修改日常环境。

## 4. 证据

### 完整应用操作

开发版与最终签名包分别通过 17 项操作检查。测试使用真实 Electron、Code 服务、PTY、Git 和调试器，全程隐藏窗口；仓库和 HOME 均为一次性目录，提交仅发生在临时 Git 仓库。它证明程序交互与落盘结果，不代表用户前台点击手感或所有第三方扩展都已验收。

| 记录                                                                                                  | 证明的内容                                                             |
| ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| [开发版操作回执](assets/2026-11-28-code-workbench/development/verification/full-workbench.json)       | 17 项操作、窗口隐藏、退出和临时目录清理                                |
| [最终包操作回执](assets/2026-11-28-code-workbench/packaged/verification/full-workbench.json)          | packaged 为真、17 项通过、无页面异常、无残留 Code 进程、profile 已删除 |
| [崩溃与换根进程证据](assets/2026-11-28-code-workbench/packaged/verification/lifecycle-processes.json) | 崩溃后和目录切换后，原 Code 进程已退出                                 |
| [扩展索引回归](assets/2026-11-28-code-workbench/verification/extension-index-probe.json)              | 已有索引时复制目录不可用，官方安装与重复安装可用                       |
| [目录切换后端回归](assets/2026-11-28-code-workbench/verification/backend-open-folder-pure-tests.txt)  | 所有权、过时会话、未知草稿和导航保护                                   |

测试期保留了缺失的可选 CLI、上游资源请求以及关闭时取消操作等诊断；不将通过回执写成“所有日志零错误”。目录中的旧 `failure*` 文件是调试失败证据，不作为成功截图。

### 构建与检查

最终应用位于 `dist/Dravion-20261128-code/mac-arm64/Dravion.app`，版本为 `1.4.214-local.1795808949450.c276d0b22a8a`，架构为 ARM64。门禁修复后已重新构建、签名并再次通过 17 项隐藏操作。该版本字符串包含构建提交标识，但不代表未提交改动已经提交；构建身份与实际源码对应关系另有指纹证据。

重打包修复了 electron-builder 自动漏掉运行时顶层 node_modules 的问题，并新增签名前逐文件和符号链接比较。最终包的 6,093 个运行时文件和 12 个链接完整；27 个 Mach-O 只有签名区域变化，457 个主进程／preload 编译文件、桥接扩展和 12 份关键源码映射与本次构建一致。

提升只读环境中的 `codesign --verify --deep --strict` 通过，Apple Development 签名完整；没有执行公证或 Gatekeeper 评估。沙箱内首次核验受系统签名验证环境影响的失败和首次包缺依赖证据保留，最终检查使用独立文件记录。

渲染层存在明确的并发构建边界：本包采用 03:44 的构建，03:49 写入应用；另一次 03:51 构建包含之后的 CC Switch 模型目录改动，重写了共享 `out/renderer`。171 个改名文件均对应本轮构建日志，替换引用名后 170 个内容相同，唯一区别为后来的账号目录逻辑，未纳入此包。

Code 工作台内容在引用名归一化后完全一致，包含两个 hook 修复。直接与后来共享目录比对的失败记录保留，不把它改写成全部渲染文件逐字节一致；具体差异与包内资源核验见最终复核记录。

最终门禁中的本轮新增问题已修复：Code 恢复操作的 `try/finally` 移到模块函数，iframe 引用和回调依赖可被 React Compiler 正确识别；同步注册包装层移除，原基线逐字恢复。修复后 `npm run verify` 用时 147.337 秒，四个类型项目、导入边界、native-runtime 和 183 文件／1,044 项测试全部通过，0 跳过。

最长单批 27.369 秒，低于 60 秒硬超时。301 个监测源文件和真实 Git 元数据前后保持不变；旧 1,043 项结果保留，新总数来自并发测试新增。扩展／打包脚本 8 项与验收 runner 类型检查也通过。

| 记录                                                                                                                                                                  | 证明的内容                                         |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| [最终构建身份](assets/2026-11-28-code-workbench/verification/build-identity.json)与[构建回执](assets/2026-11-28-code-workbench/verification/final-package-build.json) | 应用版本、构建退出码与日志摘要                     |
| [最终包独立复核](assets/2026-11-28-code-workbench/verification/final-package-post-gate-review.txt)                                                                    | 签名、完整运行时来源、源码映射与渲染产物的并发差异 |
| [仓库验证摘要](assets/2026-11-28-code-workbench/verification/npm-run-verify-after-gate-summary.txt)                                                                   | 类型与 1,044 项测试，源码稳定性及原始回执入口      |
| [扩展脚本与 runner 检查](assets/2026-11-28-code-workbench/verification/runtime-and-runner-production-final-summary.txt)                                               | 8 项回归与完整验收脚本类型检查                     |
| [独立增量门禁记录](assets/2026-11-28-code-workbench/verification/changed-gate-final-summary.txt)                                                                      | 完整门禁逐项结果、遗留问题与范围指纹               |

增量门禁沿用独立 Git 元数据，84 个候选文件、67 个实际变化文件执行 54 项检查，48 项通过。本轮新增失败为零；剩余 6 类为已有同步 I/O／SQLite／helper、定时器、其他组件 React Compiler 及两份历史报告测试缺少 runner 登记，helper 另有并发 CC Switch 变化。没有过滤历史测试或放宽基线，不将此状态写成“全门禁通过”。

本轮没有替换系统安装版，也没有提交或推送代码。

### 界面证据

以下来自最终签名应用的真实隐藏窗口。调试图展示断点及变量，目录图展示原生选择目录后的 Dravion 根路径与文件树；选择新目录后保留原生受限模式和信任提示。

![Node 调试停在断点并显示变量](assets/2026-11-28-code-workbench/packaged/debug-breakpoint.png)

![原生打开文件夹后切换目录](assets/2026-11-28-code-workbench/packaged/native-open-folder.png)

## 5. 怎么自己复核

前置条件为 macOS ARM64、已构建的应用和本仓已安装的依赖。以下命令使用本次已准备的 Node 24 工具链，不重新安装依赖；脚本创建并清理临时 HOME 与 Git 项目，窗口始终隐藏。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
node node_modules/esbuild/bin/esbuild tests/tools/code-workbench/verify-full-code-workbench.ts \
  --bundle --platform=node --format=cjs --outfile=/private/tmp/dravion-verify-full-code-workbench.cjs
node --unhandled-rejections=warn /private/tmp/dravion-verify-full-code-workbench.cjs \
  "$PWD/dist/Dravion-20261128-code/mac-arm64/Dravion.app" \
  /private/tmp/dravion-code-workbench-recheck
```

预期输出包含 `passed: true`、17 条检查、`hidden: true`、`processExited: true` 和 `profileRemoved: true`。完整回执写入所指定证据目录的 `verification/full-workbench.json`，失败会保留实际错误。

## 6. 参考

需求、决策、来源和阶段记录共同界定本轮范围，下面入口可追溯实现和证据。

- [R97 本轮需求](../requirements.md#r97-code-workbench-20261128)、[ADR-077](../decisions.md#adr-077)、[OT 完成记录](../milestones/OT-desktop.md#code-workbench-20261128)。
- [运行时来源与许可](../source-provenance.md#code-server-20261128)、[固定版本清单](../../config/code-server-runtime.json)。
- [主进程接入](../../src/main/code-workbench/)、[Code 模式](../../src/renderer/src/components/code-mode/)、[扩展桥](../../resources/code-workbench-extension/extension.cjs)、[验收脚本](../../tests/tools/code-workbench/verify-full-code-workbench.ts)。

本轮保留在 `desktop/scheduler-visuals`，真实 Git index 与 HEAD 未改动；其他并发任务的改动保留。归档和构建产物位于 `.dravion/` 与 `dist/`，会随构建目录清理；本报告引用的截图和回执均保存在仓库的 `docs/reports/assets/` 中。
