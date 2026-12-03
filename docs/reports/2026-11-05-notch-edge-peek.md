# R48 组件贴边收起优化

日期：2026-11-05。范围：刘海屏任务状态的停靠外形、展开交互及隐藏恢复。

## 1. 一句话结论

组件已更新为贴边细条，平时只露出少量提示，展开后显示完整内容。正式应用已更新，原来的位置和显示偏好保留；真实鼠标拖动与纯悬停仍未完成现场验收。

## 2. 做完了什么

**贴边时减少遮挡。** 原来的可用区域额外留出 8 点边距，收起后仍是一整条状态栏。现在紧贴可用屏幕边缘，侧边只露出 6 × 96 点的细条，上下边为 96 × 6 点，保留一个小状态色标记。默认物理刘海处保留摄像头宽度，只向下多露出 6 点；菜单栏和 Dock 的可用区域继续避让。

**展开后仍能看全。** 命中区域向屏幕内扩至 20 点，交互设为悬停 300 毫秒或点击展开，移开收回。四边展开内容均留在可用范围内。关闭时清理悬停状态，避免下次靠近无法再次展开。

**位置不随内容变化。** 停靠坐标按细条中心保存，不再依赖任务标题或空闲状态的宽度。拖动释放时，沿用现有的最近边计算和弹簧归位，把落地细条中心与拖动中的胶囊中心对应起来。

**可关闭并恢复。** 菜单“显示”内的“刘海屏任务状态”，与设置中的同名开关仍共用一个偏好。已实际核对菜单关闭、设置开启，以及关闭后从“展开任务状态”恢复；关闭时保留原位置和子选项。

## 3. 没做完什么

**真实鼠标拖动和纯悬停尚未验收。** 工具从右侧细条拖动时返回 `windowNotFoundAtPosition((1509.0, 483.0))`。改从展开标题拖动后，工具虽然返回，但界面回到主窗口，没有保存新的浮层位置，因此没有记为通过。工具也没有独立悬停动作，详细尝试见 [鼠标验证记录](assets/2026-11-05-notch-edge-peek/mouse-verification.txt)。

四边辅助功能移动、展开收起和显示开关已经实测；这些证据不能代替鼠标投递。可在已运行的正式应用用本机鼠标按第 6 节复核，无需额外配置。实体摄像头遮挡、多屏热插拔及真实拖动后重启恢复也没有新增现场结论。

## 4. 证据

### 真实窗口

下面是隔离测试应用的四边真实窗口，上排收起、下排展开。浅色和深色分别核对了八种状态；四边移动通过组件已有的辅助功能操作完成，未冒充鼠标拖动。

![四边真实窗口的收起与展开](assets/2026-11-05-notch-edge-peek/live-light-overview.png)

[深色四边总览](assets/2026-11-05-notch-edge-peek/live-dark-overview.png) 和各张原图均保留，逐图哈希见 [截图清单](assets/2026-11-05-notch-edge-peek/screenshots.json)。原图只包含惰性夹具，没有向业务任务发送消息。与 [修改前的整条状态栏](assets/2026-11-05-notch-edge-peek/before-collapsed.png) 相比，收起占用已明显减少。

下面是深色下重新开启后的设置卡片，说明、子选项和恢复默认入口均完整。另存有 [浅色关闭](assets/2026-11-05-notch-edge-peek/live-light-settings-hidden.png)、[浅色开启](assets/2026-11-05-notch-edge-peek/live-light-settings-restored.png) 和 [深色关闭](assets/2026-11-05-notch-edge-peek/live-dark-settings-hidden.png) 的真实截图。

![深色设置中的显示开关](assets/2026-11-05-notch-edge-peek/live-dark-settings-restored.png)

### 自动验证与构建

原生全量 397 项测试通过，其中浮层相关 25 项；仓库 231 项测试，以及类型、边界和许可检查通过。四项新增回归覆盖细条稳定停靠、菜单及摄像头避让、展开范围包含触发区域，以及关闭后再次悬停。[测试摘录](assets/2026-11-05-notch-edge-peek/test-summary.txt) 包含命令和结果口径。

首次针对性测试发现四个旧断言仍要求收起宽度大于摄像头，已按新的细条设计更新。随后的原生全量通过，失败记录与成功记录的哈希一并保留，没有把失败当作成功。

签名构建为 1.1.0／`20261105151855`，主应用及 Widget 属性列表和严格签名校验均通过。该构建生成 40 张浅深色离屏图，覆盖默认刘海、无刘海、四边和设置；[离屏清单](assets/2026-11-05-notch-edge-peek/offscreen-screenshots.json) 记录逐图哈希，离屏图只证明布局。

代码与构建哈希、来源校验和证据分类见 [验证元数据](assets/2026-11-05-notch-edge-peek/verification.json)，本轮七个源码文件相对开始时备份的改动见 [补丁](assets/2026-11-05-notch-edge-peek/source-changes.patch)。原始构建及测试日志留在 `platforms/desktop/.build/notch-edge-peek/` 和 `platforms/desktop/.build/native-tests.log`，随构建目录清理；长期证据不依赖这些日志。

### 正式应用

确认没有执行或排队任务后，旧正式实例正常退出，再启动上述新版。组件显示“已贴边收起”，主窗口已回到“设置 · 连接器与会话”，重启前后的显示偏好完全一致。两次隔离测试进程均正常退出，详情见 [应用更新记录](assets/2026-11-05-notch-edge-peek/release-verification.json)。

下面是正式组件的局部截图，包含摄像头区域的黑色外形；新增提示位于其下沿。截图不代表物理摄像头本身被捕获。

![正式组件收起后的提示](assets/2026-11-05-notch-edge-peek/release-collapsed-crop.png)

## 6. 怎么自己复核

在正式应用中，从菜单“显示”选择“展开任务状态”，检查内容完整。把鼠标移出组件，应收回细条；再靠近细条稍作停留或点击，检查能否重新展开。拖动展开后的标题到不同位置松手，检查是否吸附最近边缘，随后关闭并重新开启显示开关，检查位置仍然保留。

本机已安装项目依赖、Xcode、sidecars 和签名证书时，可以复跑自动验证及打包。打包会生成本机发行包。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py
python3 Scripts/bundle.py
```

需要用惰性数据复核时，另开一个隔离目录。测试组件默认在右侧，关闭测试主窗口会连同浮层一起退出；将 `light` 换成 `dark` 可检查另一外观。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
swift build --product RelaySmoke
NOTCH_EDGE_CHECK_DIR="$(mktemp -d /tmp/dravion-edge-check.XXXXXX)"
.build/debug/RelaySmoke ui-fixture "$NOTCH_EDGE_CHECK_DIR" .sidecars codex-cli
RELAY_DATA_DIR="$NOTCH_EDGE_CHECK_DIR/data" RELAY_UI_NOTCH=1 RELAY_UI_APPEARANCE=light \
release/Dravion.app/Contents/MacOS/Relay --ui-test
```

## 7. 参考

本次继续复用已导入的 api-use 四边形状、屏幕标识和窗口手势方式，未改上游文件。需求、实现与完成记录如下。

- [需求 R48](../requirements.md)
- [D 完成记录](../milestones/D-desktop-client.md#2026-11-05r48-贴边细条与显示恢复)
- [FE 完成记录](../milestones/E-frontend-integration.md#2026-11-05r48-贴边细条与显示恢复)
- [桌面实现说明](../../platforms/desktop/IMPLEMENTATION.md)
- [来源登记](../source-provenance.md)
- [布局与命中区域](../../platforms/desktop/Sources/Relay/Notch/RelayNotchLayout.swift)
- [停靠位置计算](../../platforms/desktop/Sources/Relay/Notch/RelayNotchPlacement.swift)

工作保留在 `desktop/scheduler-visuals` 分支，未提交、未推送；保留原有及同期修改。
