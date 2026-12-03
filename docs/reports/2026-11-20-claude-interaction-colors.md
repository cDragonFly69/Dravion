# 选中态与按钮改为 Claude 暖色

日期：2026-11-20。范围：R29／R82 的通用桌面交互配色。

## 当前结论

选中标记、强调按钮、焦点框和复选控件已统一为陶土暖色，正式应用已安装并重新打开。原有主题选择和业务数据保留，浅深色与全部主题切换已经通过实际窗口验收。

正式版本为 Dravion 0.1.0，构建 `20261120221452`，安装在 `/Applications/Dravion.app`。

## 用户能看到的变化

原蓝色按钮和选中标记改为陶土橙，文字选择和菜单高亮使用暖灰。浅色按钮适度加深并搭配浅色文字，深色按钮使用柔和陶土色与深墨文字。原本的中性按钮保持中性，禁用按钮使用灰底和清楚的文字。

十三张主题色卡、跟随系统和原应用设置共用同一组交互变量，切换背景主题不会恢复蓝色强调色。主题名称和保存方式沿用原系统；同步修正色卡中已经不适用的钢蓝、藏蓝描述。

根因是上游默认主题的 accent、focus 和 accent-text 使用蓝色，多个页面共同继承。修复集中在主题入口引入的 `interaction-palette.css`，没有逐按钮覆盖一份颜色。主按钮原先引用不存在的 `color-accent-on`，现在统一读取已有的 `color-accent-ink`。

## 参考与验收边界

配色依据本机 Claude 6.6395.1 样式中的 15° 陶土品牌色和暖灰层次，浅色按钮为了文字对比度作了加深。只读取显示颜色并记录资源摘要，没有导入 Claude 的私有实现、字体或账号数据，不宣称与最新在线界面逐像素一致。

界面验证使用实际 Electron 窗口和隔离合成数据，不调用真实模型。禁用态通过临时禁用夹具中的保存按钮检查样式，随后恢复，没有保存调度设置。Windows／Linux 未做实机验收，本轮不把共享前端验证当作跨平台实测。

## 验证证据

所有证据保存在[本轮目录](assets/2026-11-20-claude-interaction-colors/)。自动检查覆盖十三套主题、两种外观、按钮悬停／按下／焦点、禁用态、文字选择、原权限文字、主题持久化及小窗口。

| 检查 | 结果与证据 |
| --- | --- |
| 桌面类型检查 | [通过](assets/2026-11-20-claude-interaction-colors/typecheck.log) |
| 整仓验证 | [通过：1,563 项测试，1 项既有跳过；26.51 秒](assets/2026-11-20-claude-interaction-colors/repository-delivery/verification.json) |
| 开发包界面 | [通过](assets/2026-11-20-claude-interaction-colors/gui-stable/result.json)，[实际颜色与状态](assets/2026-11-20-claude-interaction-colors/gui-stable/appearance-checks.json) |
| 正式包界面 | [17 项检查通过](assets/2026-11-20-claude-interaction-colors/gui-packaged/result.json)，[最终颜色与状态](assets/2026-11-20-claude-interaction-colors/gui-packaged/appearance-checks.json) |
| 文字对比度 | [浅色按钮 5.20:1，深色 5.50:1；禁用态 5.24:1／6.74:1](assets/2026-11-20-claude-interaction-colors/gui-packaged/contrast-summary.json) |
| Claude 本机配色 | [版本、资源摘要和颜色记录](assets/2026-11-20-claude-interaction-colors/claude-palette-reference.json) |

初次整仓检查发现新增文件后的架构清单过期，使用原 `architecture:snapshot` 更新后通过。GUI 脚本初次遇到对比度函数同名遮蔽，随后又读到过渡中的颜色；已分别修正命名、等待实际动画结束，失败记录保留在 `gui` 和 `gui-final`，不计作成功证据。最终验证同时按文字透明度计算有效对比度。

### 最终包截图

以下图片来自最终签名包的真实 Electron 窗口，使用隔离数据。浅色保存按钮、复选框和焦点环使用深陶土色，深色下使用柔和陶土色；图中没有执行保存。另见[浅色主题选择](assets/2026-11-20-claude-interaction-colors/gui-packaged/appearance-light.png)与[深色主题选择](assets/2026-11-20-claude-interaction-colors/gui-packaged/appearance-dark.png)。

![浅色按钮、复选框与键盘焦点](assets/2026-11-20-claude-interaction-colors/gui-packaged/warm-controls-daylight.png)

![深色按钮、复选框与键盘焦点](assets/2026-11-20-claude-interaction-colors/gui-packaged/warm-controls-midnight.png)

### 安装与清理

[构建记录](assets/2026-11-20-claude-interaction-colors/package/build.json)确认 4,081 个输入在构建前后一致，严格签名验证通过。[安装记录](assets/2026-11-20-claude-interaction-colors/installation.json)确认正式包与验收包一致，主进程和原生宿主正常运行且没有调试参数。

安装前后 314 条消息、136 项分工，以及配置、知识库和文件产物摘要完全一致。旧构建 `20261120212244` 移入废纸篓，额外候选 App 已清理；没有清空废纸篓或删除共享构建缓存。所有验收窗口和临时数据已关闭、删除，见[最终夹具清理](assets/2026-11-20-claude-interaction-colors/gui-packaged/fixture-cleanup.json)。

## 自行复核

打开 Dravion 的“外观与主题”，分别选择浅色、深色和任意色卡。已选色卡的边框与勾选标记应为暖色。进入“调度设置”，观察保存按钮、复选框和键盘焦点；选取一段文字，应显示暖灰底色。无需修改或保存调度参数。

有本仓库依赖的开发环境可运行下列命令复验正式包。它创建独立夹具，完成后关闭本次窗口、回收进程并删除夹具，输出目录使用新路径以保留历史证据。

```sh
cd /Users/dragonfly/codeproject/Dravion
DRAVION_WORKSPACE_FIXTURE=1 \
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' \
DRAVION_SMOKE_OUTPUT='/tmp/dravion-warm-colors-review' \
  node apps/desktop-client/scripts/smoke-electron.mjs --appearance
```

## 关联记录

本项对应[需求记录](../requirements.md#claude-interaction-colors-requirements-20261120)及 [U 阶段完成记录](../milestones/U-universal-desktop.md#claude-interaction-colors-20261120)，沿用 ADR-061 的统一前端与 R29 的数据保留规则。[来源登记](../source-provenance.md)说明复用与本机视觉参考范围。实现位于 `apps/desktop-client/renderer/interaction-palette.css`、`styles.css` 和 `appearance.css`；没有增加依赖、主题存储或业务状态。
