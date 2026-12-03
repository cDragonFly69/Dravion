# 原生验收与证据边界

本轮使用最终签名 Release 的隔离副本，改 bundle ID 后重新临时签名。数据只位于 `/tmp/dravion-image-overlay-20261110/data-light` 和 `data-dark`；样例员工连接指向 `/usr/bin/false`，未发送模型消息。

## 自动验证

最终命令由同目录 `check.py` 执行，测试使用 60 秒进程组硬限。最终 `swift build --build-tests` 耗时 17.018 秒、退出 0；定向测试 7.196 秒、退出 0；根 `npm run verify` 22.857 秒、退出 0；Release 打包 211.106 秒、退出 0。

定向过滤器为 `RelayArtifactPreviewTests|RelayNavigationHistoryTests|KnowledgeNavTests|RelaySessionNavigationTests|RelaySessionListTests|RelaySessionSelectionTests|RelayInputHistoryKeysTests|RelayTerminalTests|RelayTurnPresentationTests`。界面 28 项、核心 9 项通过，各用例名称和结果在 `targeted-output.txt`。根仓库 29 文件／242 项通过，完整输出在 `repository-output.txt`。未运行原生全量。

最终候选包版本为 1.1.0／20261110085730，Relay SHA-256 为 `9f9b5e76e3fa385fc8cffb4f43f75e9d1f2f3912bcce44f6d1abd78de0c8e8e2`。817 个登记输入未变，QA 与发行程序 38 个文件内 Mach-O 节一致。严格深度签名检查成功；编译与模拟器版本警告仍如实保留。

## 浅色窗口实际操作

1240 × 820 窗口中，Bot 图片打开居中遮罩层，背景导航与输入从辅助功能树中隐藏；图片没有占用右侧列。原输入框有草稿时点击图片，Right 切到 2/2，Left 返回 1/2，首尾上一张／下一张按钮分别禁用。

放大后画面显示 125% 并出现滚动条，点击适应窗口后恢复，Esc 关闭回到 Bot 原草稿。重新打开图片后，点击左侧工作台图标所在位置的遮罩只关闭预览，仍停留 Bot，未穿透触发导航。

图表预览仍在侧栏渲染。工作台工程师私聊展开详情后打开图片，关闭按钮关闭图片，私聊选择与成员详情仍保留。项目历史会话进入项目状态后，内容区没有任务大标题或项目路径，状态统计、控制和图谱仍存在，顶部为紧凑任务菜单。

浅色第二张图片是现有生成样例的镜像，由 `add-second-fixture.py` 在 QA 已退出时添加到两条隔离 fixture 消息；正式数据完全未参与该操作。初次焦点外框通过 `.focusEffectDisabled()` 修正后重新编译、测试、打包并重新验收。

## 深色窗口与工具异常

1020 × 700 深色窗口中，图片居中、遮罩、关闭与缩放工具可见，没有蓝色焦点框，Esc 正常关闭。项目状态顶栏在窄内容区没有挤压，内容区从状态统计开始。

浅色任务菜单的辅助功能索引点击和随后的重新读取各遇到 30 秒工具超时。只对该隔离 QA PID 37845 发 SIGTERM，并确认退出；没有结束正式应用。深色窗口按截图坐标点击同一菜单后，实际菜单出现项目分组、当前任务和新建任务项，Esc 正常关闭。⌘[ 返回原项目群聊，选中任务保持。

本轮实际验证了菜单打开和关闭，没有创建新任务或发送消息。没有另行验收实时网页、外部图片应用或复杂弹窗叠加，不能把状态投影单元测试当作这些场景的现场证据。

## 安装与清理

正式应用正常退出后只替换 App，启动后核对摘要。更新前后 29 项任务、44 项委派、158 条消息、7 位员工、6 个连接，以及全部已登记内容与设置摘要一致，详见 `installation.json`。正式聊天正文和截图没有保存进报告目录。

QA PID 31232、43040 通过 Cmd+Q 退出，PID 37845 因上述工具超时结束；最终进程查询确认全部不再运行。没有打开调试浏览器或 QA 终端。正式新版保留运行供用户继续使用。
