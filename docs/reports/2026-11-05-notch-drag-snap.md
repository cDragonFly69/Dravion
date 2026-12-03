# R48 小组件自由拖动与屏幕边缘吸附

日期：2026-11-05

范围：D 桌面端、FE 刘海屏任务状态入口，延续 R48。

结论：实现、签名包和自动验证已完成，真实鼠标拖动仍待实机确认。

## 1. 一句话结论

小组件已加入自由拖动、松手吸附四边、位置记忆和恢复默认位置。解锁后已确认四边辅助功能移动和展开，日常应用也已更新；真实鼠标拖动仍受到自动化工具阻碍，尚不能声明现场验收通过。

## 2. 做完了什么

**抓住标题条移动。** 按住黑色标题条移动超过 6 点后，组件跟随抓取位置；松手时结合释放速度选择屏幕边缘并平滑吸附。拖动不会被识别为点击，内容中的任务按钮继续使用原有导航。手势与窗口动画集中在 `platforms/desktop/Sources/Relay/Notch/RelayNotchPanel.swift`。

**四边都能展开。** 吸附位置按屏幕可用区域计算，避开菜单栏、Dock 和实体刘海，并留出 8 点边距。底部与侧边下半区向上展开，内容保持在屏幕可用区域内。位置计算集中在 `platforms/desktop/Sources/Relay/Notch/RelayNotchPlacement.swift`，视图与命中区域共用布局。

**记住每块屏幕的位置。** 显示偏好保存屏幕标识、边和沿边比例，状态刷新不会将组件移回顶部。调度设置新增“恢复默认位置”，辅助功能操作可直接移到四边。原始顶部位置仍保留刘海外形；拖动后使用圆角浮条。

**动画可以中断。** 吸附途中可重新抓取；启用“减少动态效果”时直接定位。关闭显示会回收窗口、鼠标监听和动画，不新增任务调度或数据存储入口。

## 3. 没做完什么

**真实鼠标拖动。** 工具在发送拖动前返回 `windowNotFoundAtPosition`，解锁后仍出现 `windowNotFoundAtPosition((1658.0, 533.0))`。另一次工具返回成功，但未观察到面板跟随，不能记为通过。尚未确认是工具定位限制还是鼠标事件交付问题，需要实际抓住标题条拖动，核对跟手、释放吸附和再次点击。

**剩余硬件检查。** Mac 已解锁，锁屏不再是阻碍。本轮补查了四边浅色真实窗口；四边完整深色实机、真实拖动后重启的位置恢复、设置重置、多屏拖动／热插拔和实体刘海遮挡仍未全部验证。几何、持久化测试及离屏图不能替代这些硬件结果，需要在对应设备上按第 6 节复核。

**后续边缘收起样式。** 另一会话正在继续修改小组件收起后的外观，本报告的补查证据对应构建 `20261105144328`，不将后续代码算作本轮已验收内容。该样式按它自己的构建与现场证据继续验证。

## 4. 证据

### 测试

首轮针对性测试通过 21 项，其中新增 11 项，覆盖四边布局、位置持久化、抓取偏移、点击与拖动分流、悬停计时、弹簧及关闭清理。首轮最终原生全量通过 382 项；仓库验证通过 231 项及边界、来源许可、类型检查。运行测试的进程组均设置 60 秒硬上限。

解锁补查与 R49 回归合计 34 项针对性测试通过，其中保留上述 21 项组件用例；最终原生串行全量通过 393 项。默认并发的两轮有 Codex CLI／WorkBuddy 夹具超时，未修改其时限，也不宣称其偶发性已修复。完整结果见 [R49 验证记录](assets/2026-11-05-question-clarity/verification.json)。

首次原生全量中，已有的 `gracefulTimeoutKeepsItsTimeoutReason` 未及时收到 `turn/interrupt` 而失败。未修改该测试或连接器；随后单独复核与再次全量均通过。本次不宣称已修复其偶发性。

长期保存的 [验证记录](assets/2026-11-05-notch-drag-snap/verification.json) 和 [结论原文摘录](assets/2026-11-05-notch-drag-snap/verification.txt) 包含退出码、测试名称、首次失败及重跑结果。原始日志留在 `platforms/desktop/.build/notch-drag/`，随构建目录清理；交付证据不依赖该目录。

原生事件测试构造 `NSEvent` 并送入真实面板类，能够验证事件分流；它没有经过 WindowServer 的实际鼠标投递，不能算真实拖动验收。

### 构建与来源

首轮签名包版本为 1.1.0，构建号 `20261105113040`。严格签名校验及主应用、Widget 的属性列表检查通过，主程序 SHA-256 如下；原记录继续保留。

```text
99de785a701a8eabaa77e3d118c4933d53462d8b597e8ad49721d07ca750f8f4
```

解锁补查使用 `platforms/desktop/release/Dravion.app` 的构建 `20261105144328`，严格签名和主应用、Widget 属性列表检查均通过，主程序 SHA-256 为 `6fa69ffb9545891e555dcafb53260105b2bf6e9adea6505528d551170b562948`。日常应用在确认空闲后由旧 PID 43947 正常重启为 PID 5840，见 [补查记录](assets/2026-11-05-notch-drag-snap/continuation-20261105144328.json)。

屏幕标识、边类型和窗口手势方式复用已有 api-use，来源固定到 `0a66c2e9893e2d538ecb148705fd8bc13deb02b9`。原导入的三个相关文件哈希与清单一致，改编文件保留 Apache 版权说明；OpenBot 原始来源与授权沿用 R48 登记。

### 截图

首轮签名包生成 38 张离屏图，其中选取 20 张留存，另保留 2 张隔离测试应用的真实窗口图和 1 张布局总览。尺寸、SHA-256 和证据性质逐张记录在 [截图清单](assets/2026-11-05-notch-drag-snap/screenshots.json)。所有数据均为不能调用模型的测试夹具。

本轮另保存四边辅助功能移动后展开的真实窗口图，逐张构建与哈希见补查记录：[左侧](assets/2026-11-05-notch-drag-snap/followup-20261105144328-left.png)、[顶部](assets/2026-11-05-notch-drag-snap/followup-20261105144328-top.png)、[右侧](assets/2026-11-05-notch-drag-snap/followup-20261105144328-right.png)、[底部](assets/2026-11-05-notch-drag-snap/followup-20261105144328-bottom.png)。底部内容向上展开，实际鼠标拖动仍未验证。

下面的总览展示四边在浅深色下的展开与收起，来自合成屏幕上的生产视图。它验证布局与裁切，不证明鼠标拖动或多屏硬件行为。

![四边浅深色布局总览，离屏渲染](assets/2026-11-05-notch-drag-snap/layout-overview.png)

下面是隔离应用的真实展开窗口。该应用复制自最终包，以独立应用标识重新签名并使用隔离数据，避免影响日常配置；截图不能证明拖动已经成功。

![隔离应用的真实展开窗口](assets/2026-11-05-notch-drag-snap/window-light-default-expanded.png)

“恢复默认位置”的浅深色布局分别见 [浅色设置](assets/2026-11-05-notch-drag-snap/default-light-settings.png) 和 [深色设置](assets/2026-11-05-notch-drag-snap/default-dark-settings.png)。截图中的按钮因夹具尚无保存位置而禁用，重置逻辑由持久化测试覆盖。

首轮锁屏期间的测试进程按原记录发送 SIGTERM 后退出。解锁补查的浅色、深色测试应用均正常退出，没有剩余本轮测试窗口；日常应用已更新，未回答或恢复业务任务。

## 6. 怎么自己复核

前置条件是 macOS、项目所需 Xcode／Swift 工具链和已安装的 Node 依赖。原生测试脚本包含 60 秒进程组硬超时；重新打包还需要已准备的 sidecars 与项目要求的签名证书。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py
python3 Scripts/bundle.py
codesign --verify --deep --strict --verbose=2 release/Dravion.app
```

确认日常任务空闲、退出旧版后，再打开 `platforms/desktop/release/Dravion.app`。通过“显示 → 展开任务状态”找到组件，按以下顺序检查。

1. 抓住黑色标题条，分别拖到四边附近再松手，检查跟手、吸附和内容可见范围。
2. 在底部展开，确认内容向上出现；点击任务与“打开工作台”，确认仍进入原页面。
3. 拖动到一个偏离中点的位置，退出并重开，核对位置恢复；再到“调度设置”点击“恢复默认位置”。
4. 开启系统“减少动态效果”复核定位；具备外接屏时，再检查跨屏拖动和拔插后的可见性。

## 7. 参考

本次实现与验收限制已同步到阶段文档；此前 R48 的现场结果仍按原报告保留，不扩张为本次拖动功能的验收结论。

- [D 阶段完成记录](../milestones/D-desktop-client.md#2026-11-05r48-小组件自由拖动与四边吸附)
- [FE 完成记录](../milestones/E-frontend-integration.md#2026-11-05r48-自由拖动与四边吸附)
- [R48 需求](../requirements.md)、[源码来源登记](../source-provenance.md)、[桌面实现边界](../../platforms/desktop/IMPLEMENTATION.md)
- [此前刘海屏组件报告](2026-11-05-openbot-notch.md)
- [解锁后的补查与回答弹窗报告](2026-11-05-question-clarity.md)

改动保留在已有 `desktop/scheduler-visuals` 分支，未提交、未推送；保留进入任务时已有的改动和同期 WorkBuddy 工作。
