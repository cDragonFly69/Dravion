# Code 默认自动保存

新版 Tavro 已安装并打开。本机 Code 默认在停止输入后自动保存，正常编辑无需再手动保存，退出前会等当前保存完成。

## 做完了什么

已命名文件默认停止输入 1 秒后使用 VS Code 原生自动保存。默认值由内置扩展贡献，已有项目也可继承；用户、工作区或语言明确设置的手动保存仍优先，不覆盖主题、字号及个人配置。

退出时最多等待 5 秒，让当前原生延迟保存完成。命令返回主进程的最新保存状态，并再次核对会话所有权，避免用滞后的界面状态决定关闭。还有草稿时列出文件名，提供继续编辑或保存全部并关闭。

未命名文件、写入失败、磁盘冲突和断线继续保留保护。不会强制覆盖外部修改，也不会把未知状态当成已保存。手动关闭自动保存的项目仍保留原选择。

旧版已正常退出，没有强制终止。新版使用既有固定证书签名，安装前后核对包摘要并保留旧包备份。正式窗口已确认可见；安装器没有改写用户数据。

## 没做完什么

此次默认自动保存针对本机 code-server；远程 Monaco 原型未扩展。当前增量门禁仍有 9 类全局检查失败，涉及其他路径的同步 I/O、定时器、本地化、测试收集与 React 编译；本轮格式、lint、类型、关联测试及改动质量检查已通过。全局失败保留在报告中，不计为通过，也未扩大本轮修改范围。

## 证据

真实验收使用隔离项目、1440×960 隐藏窗口和真实磁盘文件。开发版和独立 App 均验证了自动落盘、重载、用户／工作区关闭自动保存、外部冲突、写入失败、未命名文件及立即退出；两次成功运行的测试进程和临时数据均已清理。

| 验证 | 结果与证据 |
| --- | --- |
| 扩展保存及权限边界 | [9 项通过](assets/2026-11-29-code-auto-save/verification/extension-tests-final.txt) |
| 命令后状态与会话所有权 | [2 文件、18 项通过](assets/2026-11-29-code-auto-save/verification/state-tests.txt) |
| 完整迁移回归 | [291 文件、1,572 项通过](assets/2026-11-29-code-auto-save/verification/migration-final/result.json)，每个测试进程硬超时 60 秒 |
| 最终增量检查 | [33/42 类通过](assets/2026-11-29-code-auto-save/scoped-gate-output.txt)，9 类全局失败未隐藏 |
| 桌面构建 | [46.391 秒通过](assets/2026-11-29-code-auto-save/verification/build-verified.result.json)，包含类型及桌面、Web、移动 Web 构建 |
| 开发版真实流程 | [全部通过](assets/2026-11-29-code-auto-save/development-complete/result.json) |
| 独立 App 真实流程 | [全部通过](assets/2026-11-29-code-auto-save/packaged-complete/result.json) |
| 固定签名与包内容 | [核对通过](assets/2026-11-29-code-auto-save/package-result.json)，内置桥 1.1.4、自动保存默认值及源码摘要一致 |
| 安装及启动 | [正常退出并安装](assets/2026-11-29-code-auto-save/installation.json)、[安装摘要](assets/2026-11-29-code-auto-save/installed-verification.json)、[可见窗口](assets/2026-11-29-code-auto-save/installed-window.json) |

完整迁移回归早于最后的命令返回状态修正；该修正随后通过 18 项定向检查、最终增量检查中的类型／关联测试、完整构建及两次真实流程验证。不能把先前完整回归描述成最后每行代码的全量复验。

独立 App 首次编辑至磁盘断言完成为 2,038 毫秒，包含 UI 操作和断言轮询，配置中的自动保存延迟为 1,000 毫秒。这是功能验收观测值，不是性能基准。

![已自动保存的文件](assets/2026-11-29-code-auto-save/packaged-complete/auto-saved.png)

![磁盘冲突时保留文件与草稿](assets/2026-11-29-code-auto-save/packaged-complete/conflict-protected.png)

此前的权限审核超时、受限环境错误和失败验收记录仍保留。真实测试还暴露了输入事件未完成、信任弹窗及文件树刷新对定位器的干扰；最终脚本确认编辑状态、取消信任请求并使用原生快速打开，未通过跳过断言或改写产品状态取得通过。

## 用户怎么自己复核

在本机 Code 中打开已有文件并修改，停止输入后检查文件内容已经保存；随后退出，不应再出现普通未保存提示。新建尚未选保存位置的文件，以及真正的冲突或写入失败，仍需要处理。

自动复验需要仓库依赖、Node 24、已构建的 `out` 和已安装的 Tavro。下面命令使用全新临时验收目录，完成后关闭测试进程，不操作正式窗口。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
node --import tsx docs/reports/assets/2026-11-29-code-auto-save/verify-workbench.mts \
  /Applications/Tavro.app \
  "/private/tmp/tavro-auto-save-review-$(date +%s)" --home-root
```

## 参考

需求为 [R97](../requirements.md#r97-code-auto-save-20261129)，决策为 [ADR-077](../decisions.md#adr-077)，完成记录见 [OT 桌面阶段](../milestones/OT-desktop.md#code-auto-save-20261129)，来源登记见[原生自动保存](../source-provenance.md#code-auto-save-20261129)。

可审阅[本轮源码差异](assets/2026-11-29-code-auto-save/source-changes.diff)及[最终源码摘要和清理记录](assets/2026-11-29-code-auto-save/final-audit.json)。构建期间另修复模型推理选项的一处联合类型收窄及条件语句格式，未重写其他会话的模型菜单。保留现有分支与所有其他改动，真实 Git index 未变，没有暂存、提交或推送。
