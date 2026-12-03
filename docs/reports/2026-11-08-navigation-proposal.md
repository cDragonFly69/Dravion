# R65 左侧导航方案报告

日期：2026-11-08。范围：左侧导航设计与交互预览。

## 1. 一句话结论

“窄图标栏＋内容侧栏”方案已由用户确认，原生实现及安装已完成。本报告保留设计阶段证据，实际代码、原生验证范围与安装状态见 [实施报告](2026-11-08-navigation-implementation.md)。

用户反馈后补上独立的“应用”入口，更新管理直接可见；随后又要求精简重复标题与常驻说明，均纳入实施。

## 2. 做完了什么

**功能与列表分开。** 左边固定常用功能图标，右边显示当前功能的项目、会话或菜单。项目树更紧凑，标题与时间有明确层次，设置固定在左下角。

**设置复用同一列。** 进入设置后，项目列表替换为设置菜单，避免额外增加 200pt 的菜单列。推荐 52pt 图标栏加 260pt 内容侧栏，设置页比当前理想布局少占约 112pt。

**保留产品风格。** 继续使用 Dravion 像素标识、中性色、Phosphor 图标与浅深色。预览可切换会话和设置、展开项目、打开更多菜单、搜索及收起侧栏。

**应用更新入口补齐。** 设计前入口为“设置／调度设置／客户端版本”。修订方案在图标栏增加有文字标签的“应用”，集中展示版本检查、安装、升级及应用内更新；继续复用现有更新能力。

完整尺寸、入口映射、状态保留和实现验收写在 [设计方案](../design/2026-11-08-navigation-sidebar.md)。

## 3. 没做完什么

设计阶段没有修改原生应用，因为用户要求先看方案。现已获得实施授权，原生工作与验收记录移至实施报告；本报告中的截图仍是设计预览。

预览中的会话正文、连接器和运行数字只是示例，未连接真实业务。它不证明原生切换性能、草稿持久化或模型调用已通过验收。

## 4. 证据

以下是补全“应用”后的修订预览。六类客户端沿用现有管理器范围，版本和安装状态均为示例，未执行真实更新。

![应用管理修订方案](assets/2026-11-08-navigation-proposal/apps-proposal.png)

“有更新”筛选返回两条示例，升级按钮明确提示未执行安装或升级，1024px 桌面画面和 320px 窄预览均已核对，未捕获浏览器警告或错误。修订源码保存在 [应用入口预览](assets/2026-11-08-navigation-proposal/apps-preview.fragment.html)，检查记录见 [修订验证](assets/2026-11-08-navigation-proposal/apps-checks.json)。

截图来自浏览器中的设计预览，左图为会话、右图为设置。这里只对完整截图裁出左侧导航并加上对照标题，没有修改界面内容。

![会话与设置两种侧栏状态](assets/2026-11-08-navigation-proposal/sidebar-states.png)

完整画面分别保存在 [会话预览](assets/2026-11-08-navigation-proposal/session-proposal.png) 与 [设置预览](assets/2026-11-08-navigation-proposal/settings-proposal.png)。

预览在 1024px、360px 和 320px 宽度下检查，主要菜单切换可用、图标完整、无捕获到的浏览器错误，窄预览未出现横向溢出；窄预览用于展示侧栏，不代表新增手机版。具体检查见 [验证记录](assets/2026-11-08-navigation-proposal/preview-checks.json)。

脚本语法检查通过。永久保存的 [预览源码](assets/2026-11-08-navigation-proposal/preview.fragment.html) 与会话内展示版本一致；导航源文件哈希与 [任务开始基线](assets/2026-11-08-navigation-proposal/production-baseline.json) 一致。哈希、截图尺寸和文档链接检查见 [最终核对](assets/2026-11-08-navigation-proposal/final-checks.json)，`git diff --check` 退出 0。没有运行原生构建或业务测试，本轮只改设计资料。

## 5. 已确认的选择

用户确认整体实施本方案。

“自动化、业务模块”放入更多菜单，“应用”作为带文字的常驻入口，设置与本机工作空间固定底部。

## 6. 怎么自己复核

直接在对话中的预览点击“会话”和左下角“设置”，即可比较同一侧栏如何切换内容。展开项目、打开更多菜单，再返回会话检查选择状态。

本机已安装 Python 3 和当前 visualize 技能时，也可用以下命令查看仓库内保存的预览；运行后在浏览器访问命令输出的本机地址，结束时按 Ctrl-C 停止服务。

```sh
python3 /Users/dragonfly/.codex/plugins/cache/openai-curated-remote/visualize/1.0.89/skills/visualize/scripts/render.py /Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-08-navigation-proposal/apps-preview.fragment.html --serve --port 8768
```

## 7. 参考

本轮由 R65 追溯，实施前仍需遵守 R30、R63 的相关行为约定。

- [需求记录](../requirements.md) 与 [阶段设计完成记录](../milestones/E-frontend-integration.md)。
- [设计方案](../design/2026-11-08-navigation-sidebar.md) 与 [来源登记](../source-provenance.md)。
- 品牌与图标直接复用仓库资源，附 [Phosphor MIT 许可](assets/2026-11-08-navigation-proposal/Phosphor-LICENSE.txt)。

工作保留在已有 `desktop/scheduler-visuals` 分支，未提交、未推送。已有未提交工作保留，本轮浏览器预览标签及本机预览服务均已关闭。
