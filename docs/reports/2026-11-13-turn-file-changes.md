# U 本轮文件变更与 Codex 配色还原报告

日期：2026-11-13。范围：R23／R29／R61／R82 的变更入口、历史差异和参考截图校准。

本报告记录当时的交付。下文旧 App 备份现已按用户要求移到废纸篓；当前安装与清理结果见[浏览器续读与安装报告](2026-11-13-browser-reading-and-app-cleanup.md)。

## 1. 一句话结论

现在可以展开员工回复中的文件变更卡片，点击文件后在右侧查看该轮的增删差异，功能已安装到本机。变更区域的色值和关键尺寸已按参考截图校准；验证范围是这一区域的配色、尺寸和交互，没有把内容不同的两个窗口宣称为整图逐像素相同。

## 2. 做完了什么

**在聊天里看到修改。** 成功编辑时立即出现变更入口，完成后形成可展开的文件列表。私聊和群聊共用，支持新增、删除、重命名及中文、空格文件名。入口来自实际工具回执和文件快照，这是客户端能力，不是模型自动提供的界面。

**右侧查看本轮差异。** 点击文件后展示行号、语法颜色、增加与删除行。历史消息绑定冻结的 before／after 快照，同名文件后来又修改也不会覆盖旧轮次。文件改回原样时明确说明没有净差异，shell 写入没有编辑事件时也可通过本轮快照查看。

**按截图校准细节。** 使用白底、浅灰分隔、绿色增加行和红色删除行；面板宽 660 px，代码行高 22 px，行号栏宽 48 px，边缘标记宽 4 px。代码着色复用既有 Shiki 实例，浅深色、窄窗口、关闭按钮与 Esc 均已验证。

右栏复用现有预览空间，切会话会关闭旧预览，已有浏览器状态保留。实现集中在 `apps/desktop-client/renderer/turn-changes.tsx`、`apps/desktop-client/renderer/turn-diff.tsx` 和 `apps/desktop-client/native/Sources/DravionDesktopHost/TurnChanges.swift`。

## 3. 没做完什么

没有整张窗口的逐像素相等证据：参考和 Dravion 的侧栏、聊天内容及文件内容不同。已验证 8 项 CSS 色值、10 项几何值，并检查实际 PNG 的 7 个色块；ICC 转成 sRGB 后最大通道差为 1／255。文字抗锯齿及未列出的像素不在这一结论内。

Windows 未进行实机验收，本报告交付的是本机 Mac 版本。差异预览超过 128,000 字符会明确提示截断；没有添加撤销文件操作。

## 4. 证据

以下截图来自最终签名包运行的真实 Electron 窗口。执行器是隔离 fixture，实际写入、删除、重命名临时文件并生成快照；没有调用真实模型，也没有复制用户历史。

![浅色文件列表与右侧差异](assets/2026-11-13-turn-file-changes/changes-light.png)

![深色文件列表与右侧差异](assets/2026-11-13-turn-file-changes/changes-dark.png)

实时入口、重命名、窄窗、历史轮次和群聊的截图也保存在[同名证据目录](assets/2026-11-13-turn-file-changes/)。逐项结果见 [result.json](assets/2026-11-13-turn-file-changes/result.json) 和 [turn-changes-checks.json](assets/2026-11-13-turn-file-changes/turn-changes-checks.json)。

| 配色部位 | 参考与 CSS 色值 |
| --- | --- |
| 面板／分隔线 | #ffffff／#ededed |
| 增加行／删除行 | #e6f4e8／#fce7e2 |
| 增加行号栏／删除行号栏 | #edf7ed／#fcede9 |
| 增加标记／删除标记 | #00a240／#ba2623 |

像素坐标、转换方式和每个通道差值见 [pixel-colors.json](assets/2026-11-13-turn-file-changes/pixel-colors.json)，尺寸基准见 [reference-calibration.json](assets/2026-11-13-turn-file-changes/reference-calibration.json)。这份参考只保存色值与尺寸，不包含用户截图里的聊天内容。

验证包括 53 项核心用例、1 项原生命令授权与历史快照用例、113 项投影用例、65 项 Renderer 用例。最终 `npm run verify` 的 55 文件／623 项全部通过，类型检查和构建通过；这些范围存在重叠，不能相加。结论行及日志摘要见[测试记录](assets/2026-11-13-turn-file-changes/test-results.json)。

最终安装为 0.1.0／20261113141521，严格验签通过，安装文件与实际验收包一致。旧版完整保留在 `apps/desktop-client/release/previous/Dravion-20261113141341-20261113141521.app`；见[构建记录](assets/2026-11-13-turn-file-changes/build.json)和[安装记录](assets/2026-11-13-turn-file-changes/installation.json)。

安装前后 276 条聊天记录摘要一致。首次配置总摘要检查失败，追加字段级重启验证只发现 `weekdays` 集合保存顺序变化，配置含义一致，详见[重启复核](assets/2026-11-13-turn-file-changes/restart-check.json)。正式主进程和原生宿主正常运行，没有调试参数；所有本次隔离窗口及其进程已退出。

## 6. 怎么自己复核

打开 Dravion，进入会写文件的员工会话。在回复下展开“已编辑 N 个文件”，点击某个文件应在右侧显示增删行；切另一轮后返回原轮，看到的应仍是原轮内容。

以下像素复核只读取已归档的 fixture 截图。前置条件是 Python 3 和 Pillow；重新写出的 JSON 仍是同一组取样结果。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 apps/desktop-client/scripts/check-turn-changes-pixels.py \
  docs/reports/assets/2026-11-13-turn-file-changes
```

要重跑核心验证，前置条件是 macOS、Xcode 与已安装的仓库依赖。测试脚本先编译，后端测试进程硬上限 60 秒。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 platforms/desktop/Scripts/test.py --locked \
  --filter 'CheckpointFileChangesTests|TurnChangesTests|WorkforceTests|SessionRecoveryTests' \
  --log /tmp/dravion-turn-changes-recheck.log
npm run test:notices -w @dravion/desktop-client
npm run verify
```

## 7. 参考

需求见 [requirements.md](../requirements.md)，完成记录见 [E 阶段](../milestones/E-digital-workforce.md)和 [U 阶段](../milestones/U-universal-desktop.md)，复用登记见[源码来源](../source-provenance.md)。文件摘要见 [source-sha256.json](assets/2026-11-13-turn-file-changes/source-sha256.json)，六个 vendor 修改文件的登记核对见 [vendor-checks.json](assets/2026-11-13-turn-file-changes/vendor-checks.json)。

测试与打包的完整日志位于测试记录列出的 `/tmp/dravion-turn-changes-*.log`，随临时目录清理；所有关键截图和结果已复制进仓库。保留既有分支与并行改动，未提交或推送。
