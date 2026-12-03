# OpenBot 刘海屏组件适配报告

日期：2026-11-05。范围：R48，桌面端与前端增量任务。

## 1. 一句话结论

刘海屏任务组件已适配并在新版应用中启用，可以展开任务摘要，点击进入原会话或收件箱。当前窗口交互已验证；实体刘海遮挡、多屏热插拔和纯鼠标悬停仍未完成现场验收。

## 2. 做完了什么

任务状态集中显示在屏幕顶部。问题、待处理事项和失败优先展示，其后是正在工作、未读完成结果、等待和空闲；摘要最多显示三行。排队不会冒充执行，打开结果沿用原有已读状态。

组件采用 SwiftUI／AppKit 原生窗口，保留 OpenBot 的内凹轮廓、安全区和展开收起方式。有刘海时读取屏幕实际安全区，无刘海时使用圆角悬浮条。菜单“显示”和调度设置均可开关，也可配置空闲显示与外接屏显示。

点击摘要直接使用已有导航。任务和问题进入原会话，审批、回执与员工倡议进入收件箱；回答和确认仍在这些页面完成。组件只读取现有状态，不发起新的模型调用。

OpenBot 的八份源码、LICENSE 和 NOTICE 已原样保留，并记录 Git blob 与 SHA-256。许可使用已有授权记录，声明随应用打包。原生实现位于 [Notch](../../platforms/desktop/Sources/Relay/Notch/)，对应关系见 [来源说明](../../third_party/openbot-notch/README.md)。

## 3. 没做完什么

实物刘海遮挡、不同缩放下的现场观感、多屏拔插和纯鼠标快速经过尚未验收。当前真实窗口检查使用无刘海模式，控制工具提供点击与按键，没有独立的悬停动作。这些需要在对应屏幕上按第 6 节复核；现有几何与悬停取消测试不计作硬件验收通过。

OpenBot 的浮层内回复、服务器筛选、头像表情轮播和尺寸调节没有移植。当前适配使用 Dravion 的原会话、收件箱和显示设置，范围已写入来源说明。

## 4. 证据

### 自动验证

桌面端 352 项测试通过，其中新增刘海组件测试 10 项；仓库 231 项测试通过，边界检查、36 项来源的许可检查及类型检查通过。桌面测试进程组和本次仓库验证均设有 60 秒硬超时。

上次聊天的全量测试曾在 `gracefulTimeoutKeepsItsTimeoutReason` 失败。本次未改动该测试或连接器，完整重跑通过，耗时 0.408 秒；因此只记录本次通过，不宣称已修复其偶发性。

命令结果、测试原文摘录、源码与截图哈希见 [验证记录](assets/2026-11-05-openbot-notch/verification.json)。完整日志位于 `platforms/desktop/.build/notch-continuation-*.log`，随构建目录清理，报告结论不依赖这些临时文件。

### 构建与启动

签名包为 1.1.0，构建号 `20261105085929`，严格签名校验通过，OpenBot LICENSE／NOTICE 与仓库原文一致。可执行文件 SHA-256 为 `9d6561314d84fcf6bf228b4f2b89953f88f131660b770d0a6a72d53687fec666`。

已正常退出旧版本并从本项目的 [Dravion.app](../../platforms/desktop/release/Dravion.app) 启动新版，确认菜单存在、面板可展开并收起。长期证据为 [新版菜单](assets/2026-11-05-openbot-notch/live-release-menu.txt) 和 [新版面板](assets/2026-11-05-openbot-notch/live-release-panel.txt)；安装包本身是本机构建产物，不进入 Git。

### 窗口与截图

共有 22 张浅深色离屏渲染图及 7 张隔离数据的真实窗口截图。离屏图证明轮廓、文字与布局；真实窗口验证了展开、收起、任务定位、收件箱定位、显示开关和设置同步。测试中的任务、回答和倡议均为夹具，没有调用真实模型或执行审批。

下图为三项工作展开时的离屏布局。

![刘海屏工作摘要](assets/2026-11-05-openbot-notch/light-working-expanded.png)

下图为真实窗口中的待回答摘要，运行在无刘海模式。

![真实面板展开](assets/2026-11-05-openbot-notch/live-light-expanded.png)

浅深色导航结果分别见 [浅色会话](assets/2026-11-05-openbot-notch/live-light-task.png)、[深色会话](assets/2026-11-05-openbot-notch/live-dark-task.png)；收件箱结果见 [窗口截图](assets/2026-11-05-openbot-notch/live-light-inbox.png) 与 [导航记录](assets/2026-11-05-openbot-notch/live-inbox-navigation.txt)。

复核中曾观察到展开后收起；临时诊断确认是面板外点击触发原有关闭路径。诊断已移除，相关源码与此前通过测试、用于签名构建的版本逐字一致。所有隔离验证进程均已退出。

## 6. 怎么自己复核

本机已具备 Apple Silicon macOS、Xcode、签名证书、Zstandard 1.5.7 和 OpenCode sidecar。全新环境先按 [桌面端构建约定](../../platforms/desktop/AGENTS.md) 准备依赖。

自动验证和重新打包使用以下命令。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py
python3 Scripts/bundle.py
```

复现截图时使用新建的隔离目录，避免改动日常任务。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
NOTCH_CHECK_DIR="$(mktemp -d /tmp/dravion-notch.XXXXXX)"
.build/debug/RelaySmoke ui-fixture "$NOTCH_CHECK_DIR" .sidecars codex-cli
RELAY_DATA_DIR="$NOTCH_CHECK_DIR/data" \
RELAY_RENDER_DIR="$NOTCH_CHECK_DIR/screenshots" RELAY_RENDER_NOTCH=1 \
release/Dravion.app/Contents/MacOS/Relay --ui-test --render-fixture
RELAY_DATA_DIR="$NOTCH_CHECK_DIR/data" RELAY_UI_NOTCH=1 RELAY_UI_APPEARANCE=light \
release/Dravion.app/Contents/MacOS/Relay --ui-test
```

在标题为“Dravion · 界面验证”的应用中，从“显示”菜单展开，点击问题摘要应进入同一任务的会话。关闭刘海显示后，调度设置应显示开关关闭；重新开启后面板恢复。退出验证应用后，可将 `RELAY_UI_APPEARANCE` 改为 `dark` 再检查。

在带刘海的屏幕上，还需检查两侧内容是否避开摄像头、快速经过是否不展开、停留后是否展开、移出后是否收起，以及拔插屏幕后窗口是否位于正确屏幕。复核结束后退出验证应用。

## 7. 参考

完整记录见 [桌面阶段记录](../milestones/D-desktop-client.md#2026-11-05openbot-刘海屏组件r48) 和 [前端完成记录](../milestones/E-frontend-integration.md#2026-11-05r48-刘海屏任务状态)。需求见 [R48](../requirements.md)，来源见 [登记表](../source-provenance.md) 与 [固定版本清单](../../third_party/openbot-notch/source-manifest.json)。

工作保留在 `desktop/scheduler-visuals`，既有改动继续保留，未提交、未推送。本记录只交付 R48，不改变其他里程碑的完成状态。
