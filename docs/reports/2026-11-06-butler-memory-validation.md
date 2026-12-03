# Bot 记忆交互补验与辅助功能修复

日期：2026-11-06。范围：R56 真实窗口补验，保留 R57、R58 的 Bot 名字与记忆授权功能。

## 1. 一句话结论

浅深色真实窗口补验已完成，记忆搜索、组合筛选、编辑、启停和重启保存均正常。补验发现的辅助功能读取崩溃已修复，最终发行包已签名；尚未替换日常使用的应用。

## 2. 做完了什么

搜索“学习”显示两条记忆，加上“偏好”和启用状态后，列表与条数同步变化。状态菜单直接展示三个选项，省去原来的二级菜单；无结果时可一键清除所有筛选。

“学习方式”先被停用，再编辑正文，最后重新启用。卡片保留原话，修订依次为第 2、3、4 版；停用和重新启用后，当前筛选的结果立即更新。数据库只读检查确认这些变化已保存。

关闭深色调试窗口后，用最终发行包重新打开同一隔离数据。浅色窗口保留修改后的正文、第 4 版和启用状态；再次搜索与筛选正常，“本轮参考”浮层可以展开和关闭。更多菜单可以打开，本轮没有执行删除。

系统崩溃记录显示 `SwiftUI AccessibilityNode.accessibilityLabel` 与 AppKit 属性读取互相递归，造成栈溢出。记忆页改为使用控件自身的文字标签和原生 `Label`，原话增加可见标题，装饰图标不再参与朗读。没有关闭辅助功能，也没有增加吞错逻辑。修改仅在 `platforms/desktop/Sources/Relay/RelayAssistantMemoryView.swift`。

## 3. 验证边界

全部编辑使用隔离夹具。没有发送消息、重试模型或授权读取其他 Agent 的记忆；本轮不验证真实模型生成和动态新消息滚动。隔离数据原有四条消息和一项委派，补验前后数量一致。

参考浮层截图中的失败聊天是隔离夹具原有记录，不是本轮产生的模型调用。本轮也不把同期的 Bot 改名、失败重试、Agent 记忆授权、WorkBuddy 和会话合并作为新增成果。

原来的独立验证包已由另一次安装清理移除，因此先用当时已安装的构建 `20261106185849` 复制出测试实例，再在当前源码上修复。日常应用的升级与清理由其他任务完成，不算本轮交付。

收尾时日常应用仍为构建 `20261106185849`，原进程继续运行。本轮修复保存在发行包中，尚未安装到 `/Applications/Dravion.app`。

## 4. 证据

下图来自最终发行包重新打开后的浅色真实窗口，显示编辑后的正文、保留的原话、第 4 版与启用状态。

![发行包重启后的记忆](assets/2026-11-06-butler-memory-validation/light-memory-after-restart.png)

下图来自真实深色验证窗口，展示编辑正文后保留原话和修订。测试数据为夹具，图片不代表真实模型回答。

![编辑后的记忆与保留的原话](assets/2026-11-06-butler-memory-validation/dark-edited-memory.png)

“本轮参考”的现场截图记录了可见的估算说明与关闭入口。

![本轮参考浮层](assets/2026-11-06-butler-memory-validation/light-context.png)

操作状态保存在[现场记录](assets/2026-11-06-butler-memory-validation/live-interactions.json)，数据持久化与未新增消息的证据见[数据库检查](assets/2026-11-06-butler-memory-validation/persistence.json)。崩溃原因摘录见[崩溃摘要](assets/2026-11-06-butler-memory-validation/accessibility-crash-summary.json)，仅保留必要的堆栈符号。

`npm run verify` 已通过：28 个文件、231 项测试，16.61 秒。原生串行回归退出 0，51.40 秒；日志计数为桥接 21、界面附属 47、核心 388，合计 456，其中真实服务与夹具生成两项按既有条件跳过。两组执行均有 60 秒进程组硬上限，结论行见[测试记录](assets/2026-11-06-butler-memory-validation/test-results.json)。

原生编译首次遇到同期 WorkBuddy 修改的两处函数引用错误；对应任务完成修正后，重新编译通过。本轮没有改动桥接源码。

最终发行包位于 `platforms/desktop/release/Dravion.app`，版本 1.1.0、构建 `20261106195337`，严格签名验证通过。主程序 SHA-256 为 `e0497b3e6c5444efa2d7b1497e2e709b792503b5026f15da7938e8abd527723b`；见[产物记录](assets/2026-11-06-butler-memory-validation/build.json)。

本轮修改的源文件与验证时哈希一致；代码差异见[修复补丁](assets/2026-11-06-butler-memory-validation/source-change.patch)，全部永久证据的校验和见[manifest](assets/2026-11-06-butler-memory-validation/manifest.json)。原始日志 `/tmp/dravion-butler-memory-{build-tests,native-tests,verify,release}.log` 会随临时目录清理，关键结论已摘入永久证据。

深色和最终浅色测试窗口均正常退出，退出码为 0；本轮创建的两个临时应用副本已清理，隔离数据暂留供复现。日常应用未退出，本轮没有启动浏览器；清理结果见[进程与产物核对](assets/2026-11-06-butler-memory-validation/cleanup.json)。

## 6. 怎么自己复核

以下命令需要 Xcode、项目既有 SwiftPM 依赖、`.sidecars` 与上面的发行包。它先生成新的隔离夹具和预览，再打开最终发行包的真实测试窗口；不会使用日常聊天或凭据。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
swift build --product RelaySmoke
butler_review_root="$(mktemp -d /tmp/dravion-butler-memory.XXXXXX)"
.build/debug/RelaySmoke ui-fixture "$butler_review_root" .sidecars codex-cli
RELAY_DATA_DIR="$butler_review_root/data" RELAY_RENDER_DIR="$butler_review_root/shots" RELAY_RENDER_ASSISTANT=1 release/Dravion.app/Contents/MacOS/Relay --ui-test --render-fixture
RELAY_DATA_DIR="$butler_review_root/data" RELAY_UI_SECTION=assistant RELAY_UI_APPEARANCE=light release/Dravion.app/Contents/MacOS/Relay --ui-test
```

确认窗口标题为“Dravion · 界面验证”。打开 Bot 的“我的记忆”，搜索“学习”，再选择“偏好”和“用于回答／已停用”。编辑一条测试记忆，确认正文更新、原话保留、修订增加；关闭后重跑最后一条命令，确认状态保存。把 `light` 改为 `dark` 可复核深色，两个窗口须先后打开，不能同时使用同一目录。

本次补验的原生回归命令为桌面端目录内的 `swift build --build-tests` 与 `swift test --skip-build --no-parallel`；仓库检查为根目录的 `npm run verify`，测试执行设置了 60 秒进程组硬超时。

## 7. 参考

原界面交付见[私人管家 UI 报告](2026-11-06-personal-butler-ui.md)，阶段完成记录见[P 私人管家](../milestones/P-personal-butler.md)。本轮保留其他任务的未提交改动，没有提交或推送。
