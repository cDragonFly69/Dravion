# 工作台、会话与项目导航优化

日期：2026-11-10。对应 R65／R66、ADR-057。

## 1. 一句话结论

工作台现在统一容纳会话和项目，项目默认打开群聊，流程图通过“项目状态”进入；新版已安装并启动，浅深色原生窗口均已验收。

## 2. 做完了什么

左侧只保留一个工作台入口。内容侧栏同时显示“会话”和“项目”，项目展开后显示任务会话，已结束任务仍在可搜索的历史记录中。统一搜索覆盖员工、群聊、项目、任务和历史，原有置顶及项目菜单保留，空项目显示“暂无会话”。

项目群聊的“项目状态”按钮打开原执行图谱与任务控制页面。状态页和群聊共用侧栏、搜索及实体选择，“返回项目会话”直接回到原群聊。切换过程中未发送草稿与终端会话保留。

Logo 已移到内容侧栏的 Dravion BOT 前，窄导航栏不再放品牌图标。顶部左侧依次为后退、前进和稍向右移的侧栏开关；支持 ⌘[、⌘]，没有对应历史时禁用。后退后访问新页面会清除前进分支，实时消息刷新不形成历史。

验收中还修正了启动时的虚假历史：会话尚未恢复的瞬间不再被记成一个空白页面。终端回归用例改为等待尺寸写入和前台进程交接，避免在 Ctrl+C 的输入清理期间发送下一条测试命令；终端产品代码未改。

## 3. 验证范围

本次需求已经交付，没有需要用户补充的事项。原生测试仅运行了相关套件，没有重跑原生全量；完整仓库验证已通过。构建仍有既有编译和模拟器版本警告，不记为零警告。

界面验收使用最终发行包派生的隔离应用及本地样例，没有发送真实模型消息。截图证明布局和实际操作后的状态，不代表真实模型调用验收；正式应用只检查更新与数据保留。

## 4. 证据

### 界面与交互

浅色窗口为 1240 × 820，深色窗口为 1020 × 700。项目群聊、状态往返、前后导航、搜索保留、侧栏收起、空项目和项目菜单均已实际点击检查。

![浅色工作台中的会话与项目层级](assets/2026-11-10-workspace-navigation/light-workspace.png)

![深色小窗口中的项目群聊](assets/2026-11-10-workspace-navigation/dark-workspace.png)

原流程图现在位于独立的项目状态页面，顶部提供返回会话入口。详见 [浅色状态页](assets/2026-11-10-workspace-navigation/light-project-status.png)、[深色状态页](assets/2026-11-10-workspace-navigation/dark-project-status.png) 和 [收起侧栏](assets/2026-11-10-workspace-navigation/light-collapsed.png)。

群聊和私聊的草稿恢复分别保存在 [群聊后退记录](assets/2026-11-10-workspace-navigation/light-draft-back.ax.txt) 与 [私聊前进记录](assets/2026-11-10-workspace-navigation/light-private-restored.ax.txt)。[搜索往返记录](assets/2026-11-10-workspace-navigation/light-search-return.ax.txt) 同时显示原搜索词、项目选择及草稿；[深色返回记录](assets/2026-11-10-workspace-navigation/dark-return.ax.txt) 证明顶层折叠状态保留。

终端 shell 在私聊、项目与前后导航中保持同一 PID，见 [前](assets/2026-11-10-workspace-navigation/terminal-before.json)、[后](assets/2026-11-10-workspace-navigation/terminal-after.json) 核对。验收应用及其终端均已正常退出，未启动浏览器，见 [清理记录](assets/2026-11-10-workspace-navigation/qa-cleanup.json)。

### 自动验证与构建

最终联合定向 34 项通过，用时 6.778 秒，覆盖导航历史、统一列表、会话选择、输入草稿、终端和消息过程呈现。根目录 npm run verify 完整通过，29 个文件共 242 项测试，用时 23.984 秒；边界、许可及类型检查也通过。

相关原文见 [定向测试](assets/2026-11-10-workspace-navigation/targeted-output.txt)、[结构化结果](assets/2026-11-10-workspace-navigation/targeted-result.json)、[仓库验证](assets/2026-11-10-workspace-navigation/repository-output.txt) 和 [仓库结果](assets/2026-11-10-workspace-navigation/repository-result.json)。测试始终保留 60 秒进程组硬限。

在修正终端测试同步前，该用例两次出现时序失败，中间原样复跑曾通过。没有隐藏失败记录，见 [首次失败](assets/2026-11-10-workspace-navigation/first-targeted-results.txt) 和 [第二次失败](assets/2026-11-10-workspace-navigation/second-targeted-failure.txt)。最终通过是在修正同步条件、重新编译后取得。

Release 打包用时 193.578 秒，版本 1.1.0／20261110005526。主程序 SHA-256 为 `cc33163c84ddd08e3139c67952596ffe29b33f53f6c571a4942b7e13ecb5e14b`，严格深度验签通过。QA 与发行包的 38 个文件内 Mach-O 节一致，见 [节摘要](assets/2026-11-10-workspace-navigation/qa-section-sha256.json)。

构建期间的 817 个已登记输入中，816 个未变，唯一变化是随后修正并重编译的终端测试文件；发行程序源码与资源没有变化。见 [构建输入核对](assets/2026-11-10-workspace-navigation/build-input-check.json)、[最终源码指纹](assets/2026-11-10-workspace-navigation/source-sha256.json)、[源码差异](assets/2026-11-10-workspace-navigation/source-changes.patch) 与 [构建结果](assets/2026-11-10-workspace-navigation/bundle-result.json)。差异基于本轮开始时留存的文件，不代表工作区所有既有改动。

### 安装与数据保留

更新前发现一条未开始的排队消息，最初的保守检查因此停止。核对宿主正常退出及恢复逻辑后，在没有执行中或未确认调用时更新，并逐条对象摘要核对队列；没有取消、发送或改写该消息。

正式应用从 20261109231233 更新到 20261110005526，旧包留作本机回退。29 项任务、44 项委派、157 条消息、7 位员工、6 个连接，以及全部已登记设置、连接逐字段摘要和委派完整对象摘要一致。见 [安装记录](assets/2026-11-10-workspace-navigation/installation.json)。安装器不写用户数据目录。

截图均已检查编码并保存为 PNG，原始 JPEG 编码的截图按解码像素无损转换，见 [图像清单](assets/2026-11-10-workspace-navigation/image-manifest.json)。临时日志和回退包位于本机 `/tmp/dravion-workspace-navigation-20261110/`，随系统清理；交付证据已保存到仓库报告目录。

## 6. 怎么自己复核

打开已安装的 Dravion，进入工作台，展开一个项目并选择任务会话。点击“项目状态”，再通过返回按钮或 ⌘[ 回到群聊；输入一段不发送的草稿，再切到其他会话，用后退确认草稿仍在。

开发复核需要本机 Xcode、SwiftPM 与 Node 依赖已准备完成。以下命令从仓库根目录执行，构建成功后才运行定向测试。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-10-workspace-navigation/check.py build
python3 docs/reports/assets/2026-11-10-workspace-navigation/check.py targeted
python3 docs/reports/assets/2026-11-10-workspace-navigation/check.py repository
codesign --verify --deep --strict /Applications/Dravion.app
```

## 7. 参考

需求及方案见 [R65／R66](../requirements.md)、[ADR-057](../decisions.md) 与 [架构说明](../architecture.md)，完整完成记录见 [D](../milestones/D-desktop-client.md) 和 [FE](../milestones/E-frontend-integration.md)。复用来源登记于 [source-provenance](../source-provenance.md)，本轮没有新增外部依赖。

核心实现位于 `platforms/desktop/Sources/Relay/RelayNavigationHistory.swift`、`SessionMergeDesignSidebar.swift` 与 `WorkforceUI/WorkbenchSessions.swift`。工作保留在 desktop/scheduler-visuals，没有提交、推送、切分支或创建工作树；既有改动均保留。
