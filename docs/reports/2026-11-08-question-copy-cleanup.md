# R49 回答弹窗文案精简

日期：2026-11-08。范围：桌面端共用“需要你回答”弹窗。

## 1. 一句话结论

弹窗已去掉辅助提示和副标题，只保留问题、选项名称、回答框和操作。短问题的弹窗随内容收缩，长问题仍可在原滚动区域阅读。源码、测试和浅深色布局检查已完成，本次未替换日常安装版。

## 2. 做完了什么

**清理辅助文案。** 去掉顶部项目／任务副标题、预览提示、背景说明、“需要你决定”、选择提示、选项说明、输入框占位提示及底部说明。保留“你的回答”标签，以及查看会话、稍后、请求解释和发送操作。改动集中在 `platforms/desktop/Sources/Relay/RelayQuestionCard.swift` 和 `platforms/desktop/Sources/Relay/RelayAttention.swift`。

**收紧弹窗高度。** 根据同一个回答视图的实际高度限制滚动区，避免删掉文案后留下大块空白；超过原高度上限时继续滚动。没有增加第二个输入框，原草稿、焦点、选项填写和发送路径保留，空占位输入框补上辅助功能名称。

**删除失效逻辑。** 移除不再使用的背景推导结构及对应三项旧测试。问题协议中的背景和选项说明字段仍保留，兼容既有记录；稍后处理的入口卡仍显示原员工与任务归属。本轮没有新增第三方源码。

## 4. 证据

最终运行仓库规定的原生测试脚本，通过四个测试目标：22、65、463、2 项，两个已有用例按条件跳过。测试进程保留 60 秒硬上限，整个脚本含构建耗时 64.143 秒，其中核心目标耗时 38.101 秒。问题兼容、说明持久化、解析错误和原会话回答续接用例均通过，见 [原始摘要](assets/2026-11-08-question-copy-cleanup/test-summary.txt) 与 [最终测试记录](assets/2026-11-08-question-copy-cleanup/native-final.json)。

根目录 `npm run verify` 退出 0，包含边界、许可、类型检查及 28 个文件中的 231 项测试，耗时 21.137 秒，见 [仓库验证记录](assets/2026-11-08-question-copy-cleanup/repository-verify.json)。前一轮串行全量测试触及 60 秒上限；该轮没有算作通过，记录保存在 [串行运行记录](assets/2026-11-08-question-copy-cleanup/native-tests.json)，之后使用默认并行脚本完成最终验证。

发行包为 1.1.0／`20261108144758`，严格签名检查通过，独立保存在 `platforms/desktop/release/question-copy-cleanup/Dravion.app`。主程序 SHA-256 为 `524cd66cc79d1e893cd9d6fc0016799a160f9d62b121737cf75b26c265db0e8d`，构建详情见 [bundle.json](assets/2026-11-08-question-copy-cleanup/bundle.json)。打包期间共享工作区的夹具渲染文件被另一项任务更新，本轮两处提问源码保持一致；最终截图重新使用签名包生成，核对记录见 [validation.json](assets/2026-11-08-question-copy-cleanup/validation.json)。

以下截图使用隔离夹具和真实 SwiftUI 视图。它们证明文案与布局结果，不代表鼠标、键盘或实际任务发送已验收；本轮窗口控制工具读取状态超时，未宣称新增现场交互验证。正常问题、无选项问题、旧记录和长问题均已检查浅深色外观。完整临时日志位于验证记录中的临时目录，会随本机清理消失，关键结论和图片已保存在本报告旁。

用户提供的修改前截图如下。

![修改前的回答弹窗](assets/2026-11-08-question-copy-cleanup/before-user.png)

精简后的浅色弹窗不再显示辅助说明，按钮在内容下方完整可见。

![精简后的浅色弹窗](assets/2026-11-08-question-copy-cleanup/light-dialog-small.png)

深色使用同一组件和相同内容层级。

![精简后的深色弹窗](assets/2026-11-08-question-copy-cleanup/dark-dialog-small.png)

无选项与长问题的补充截图也已留存，可查看 [无选项](assets/2026-11-08-question-copy-cleanup/dark-no-options.png) 和 [长问题](assets/2026-11-08-question-copy-cleanup/light-long-question.png)。本轮源码差异单独保存在 [changes.patch](assets/2026-11-08-question-copy-cleanup/changes.patch)，不混入已有工作区改动。

## 6. 怎么自己复核

需要本机 Xcode／Swift 工具链及已准备的 sidecars。在仓库根目录运行以下命令，使用临时数据生成同一问题弹窗，不调用真实模型。

```sh
cd platforms/desktop
python3 Scripts/test.py
qa_dir="$(mktemp -d /tmp/dravion-question-copy.XXXXXX)"
.build/debug/RelaySmoke ui-fixture "$qa_dir" "$PWD/.sidecars" question
RELAY_DATA_DIR="$qa_dir/data" \
RELAY_RENDER_DIR="$qa_dir/screenshots" \
RELAY_RENDER_QUESTIONS=1 \
release/question-copy-cleanup/Dravion.app/Contents/MacOS/Relay --ui-test --render-fixture
open "$qa_dir/screenshots/light-dialog-small.png"
open "$qa_dir/screenshots/dark-dialog-small.png"
```

## 7. 参考

本次按用户 2026-11-08 的精简要求修订 R49 的显示方式，原提问协议和调度规则保持。

- [需求 R49](../requirements.md)
- [桌面阶段完成记录](../milestones/D-desktop-client.md)
- [前端阶段完成记录](../milestones/E-frontend-integration.md)
- [桌面实现说明](../../platforms/desktop/IMPLEMENTATION.md)

未提交、未推送，留在既有 `desktop/scheduler-visuals` 分支；保留工作区其他任务的改动。
