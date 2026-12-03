# Code 侧栏按钮在扩展未就绪时报错

日期：2026-11-29（Asia/Shanghai）。对应 R97 本机 Code 工作台及 ADR-077。

## 结论

侧栏按钮在 Code 扩展尚未连接时仍可点击，因而调用被拒绝。已修复按钮状态，并在隐藏应用中验证恢复连接后能正常收起、展开侧栏和打开最近变更文件。用户再次明确要求关闭旧版后，已完成恢复数据备份、旧实例退出及最新安装版启动，并确认新版窗口实际显示。

## 做完了什么

侧栏、最近变更、主题和刷新入口共用同一个就绪条件：扩展已连接，且当前没有切换或重启项目。侧栏回调与禁用状态一起传给标题栏，避免再次出现只接入操作、遗漏状态的情况。普通协作模式的侧栏沿用原行为。

连接异常仍使用已有的明确提示及“重启 Code”入口。取消恢复保留当前编辑器；确认后重新连接同一目录。主进程继续拒绝未知草稿状态，不把禁止点击等同于没有未保存内容。

## 运行实例与诊断边界

切换前只读检查确认，旧实例为 `1.4.214-local.20261128.free-model-routing`，进程 57429；其 Code 扩展宿主日志只有启动及 eager activation 完成记录，没有 Dravion 桥接扩展激活记录。已安装的扩展清单声明支持未信任工作区，不能把 Restricted Mode 判定为故障根因。

该旧实例最初为何没有激活扩展，现有日志仍无法确定。本次确认并修复的是按钮允许向未就绪扩展发命令的问题；隐藏验证证明可从受控的未激活故障恢复，不宣称找到了用户旧实例首次未激活的全部原因。

旧实例多次拒绝正常退出。用户再次明确要求先关闭再打开最新版后，先将 68 个现有恢复文件（1,637,029 字节）复制到私有忽略目录 `.dravion/legacy-local-state/app-switch-20261129-142817`，保留原资料。该备份只覆盖磁盘已有内容，不能保证保存仅驻留内存的未写入草稿；真实用户数据未放入报告资产。

核对进程路径和启动时间后向旧主进程发送 SIGTERM，8 秒后仍未退出，再发送 SIGKILL；所有观察到的旧包进程均已退出。首次系统自动审批超时，操作未执行；完成独立备份后按允许的重试完成关闭，没有扩大进程匹配范围。

2026-11-29 14:30:51（上海时间）从 `/Applications/Dravion.app` 启动 `1.4.214-local.20261129.first-message`，新主进程 12748；随后确认安装路径、启动完成状态及一个实际显示的主窗口。安装包深度签名通过，ASAR SHA256 为 `c88af0e9b79b768096955c3b292630dab2578c84e4b3252ec47e6a4d07611a14`，包内 CodeModeHost 资产与本轮已验收构建一致，包含侧栏修复。未再生成重复应用包。见[切换回执](assets/2026-11-29-code-command-readiness/app-switch.json)。

## 验证证据

验证使用真实 Code runtime、1440×960 隐藏 Electron 窗口、临时 HOME 与合成文件。故意阻止测试扩展激活，检查启动、超时、恢复与草稿保护；没有读取真实账号或调用模型。

| 项目 | 结果 |
| --- | --- |
| 修改前对照 | 16.403 秒复现点击侧栏后的原始错误；[结果](assets/2026-11-29-code-command-readiness/before-fix/result.json) |
| 生产构建 | 21.600 秒通过；[构建回执](assets/2026-11-29-code-command-readiness/verification/build.result.json) |
| 隐藏交互 | 40.392 秒通过；启动及断线按钮禁用、取消保留 iframe、恢复后侧栏和文件操作、脏稿拦截及干净退出均通过；[交互结果](assets/2026-11-29-code-command-readiness/hidden-readiness/result.json) |
| 增量门禁 | 31 类中 25 类通过，包括格式、lint、类型、代码质量及导入边界；[完整结果](assets/2026-11-29-code-command-readiness/verification/gate-final.txt) |
| 测试清理 | 窗口隐藏、无页面异常、实际退出码 0，观察到的测试进程全部退出，临时资料删除；见交互结果中的 cleanup |

门禁仍有 6 类失败，涉及其他文件中的轮询、同步 SQLite、本地化覆盖／目录／提取以及 React 编译兼容。本轮两个产品文件未出现在这些失败位置，未放宽基线。首次隔离门禁漏纳入 `.github`，且过宽 ignore 影响 CSS 搜索；已修正验证环境并重跑，原失败保留。

下图是故障注入时的界面。编辑器仍可操作，宿主侧栏、主题、刷新及最近变更按钮禁用，同时提供明确恢复入口。

![扩展未连接时的控件状态](assets/2026-11-29-code-command-readiness/hidden-readiness/disconnected-controls-disabled.png)

恢复后通过实际点击验证 Code 的原生侧栏收起、展开；未用模拟成功状态代替扩展连接。

![恢复后的侧栏](assets/2026-11-29-code-command-readiness/hidden-readiness/recovered-sidebar-working.png)

## 自行复核

本机需要 Node 24、pnpm 12.18.0、已安装依赖与 Code runtime，并允许测试应用监听本机回环端口。以下命令使用已有生产构建；证据目录须为新目录。测试结束自动关闭本次应用并删除临时 HOME。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
ORCA_BACKGROUND_LAUNCH=1 timeout -k 10 180 node_modules/.bin/tsx \
  docs/reports/assets/2026-11-29-code-command-readiness/verify-readiness.ts \
  .dravion/code-command-readiness/out /private/tmp/code-command-readiness-review
```

## 参考

本轮复用现有 Code 扩展桥、标题栏组件及隐藏验证夹具，没有引入外部源码或增加 UI 单元测试。保留原分支及真实 Git index，没有提交或推送。

- [产品补丁](assets/2026-11-29-code-command-readiness/source-changes.diff)
- [源码指纹](assets/2026-11-29-code-command-readiness/source-changes.json)与[本轮临时目录清理](assets/2026-11-29-code-command-readiness/temporary-cleanup.json)
- [原退出恢复报告](2026-11-29-code-exit-repair.md)
- [R97](../requirements.md#r97-code-command-readiness-20261129)及[阶段记录](../milestones/OT-desktop.md#code-command-readiness-20261129)
