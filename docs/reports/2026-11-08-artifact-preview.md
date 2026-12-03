# 图片和架构图右侧预览

日期：2026-11-08。范围：R70，延续 R55、R66、R69；P、FE 的消息展示。

## 1. 一句话结论

图片和 Mermaid 架构图已有统一的右侧预览，并已安装到日常应用。点击图片或“预览图表”即可打开，可缩放、关闭、查看源码，也能打开已有图表文件。用户之前找回的架构图已在实际应用的右栏显示。

## 2. 做完了什么

**同一块右栏。** Bot、员工会话、任务群和任务过程共用预览选择。原图片弹窗与任务过程的独立选择状态已移除；会话右侧一次只显示图片／图表、网页或详情。跨会话、跨页面和关窗清除预览，消息、草稿和任务执行记录仍由原宿主管理。

**图片可以放大。** 图片预览使用后台解码，支持放大、缩小、适应窗口、前后翻图、打开原文件与访达定位。预览位图最长边限制为 8192 像素，原文件不改动。空列表、文件缺失与解码失败有明确显示。

**图表可以直接看。** Mermaid 代码块保留原文与复制，新增“预览图表”。渲染使用随应用打包的 Mermaid 11.16.0，隔离 WebKit 无登录数据、网络请求或员工工具桥。语法错、超限、资源缺失和超过 15 秒未完成都会显示原因；源码始终可以查看。

**已有文件也有入口。** Bot 页头的文件按钮，以及“文件 → 打开预览文件…”（⌘O）支持本机图片、`.mmd`、`.mermaid` 与含 Mermaid 代码块的 Markdown。一个 Markdown 中多张图可前后切换。找回的历史答案可通过此入口查看，没有将它伪造成历史成功消息。

## 3. 边界

本次修复产物展示，不重新调用模型生成图片。上一轮找回的是含 Mermaid 的文本答案，原失败记录仍保留；预览文件不会修改数据库、执行状态或模型用量。截图与测试只使用合成图表和图片。

远程图片下载、任意 HTML 运行和图表导出不属于本次实现。图表原文件与源码可打开或复制。减少动态效果下布局直接切换，未添加持续动画。

## 4. 证据

原生全量测试登记 601 项，599 项通过、2 项因专用环境条件跳过，43.507 秒内完成。最终修正本地 URL 校验与导航生命周期后，14 项针对性回归全部通过，4.645 秒结束。见 [全量测试](assets/2026-11-08-artifact-preview/native-tests.json) 与 [针对性测试](assets/2026-11-08-artifact-preview/targeted-tests.json)。

仓库 `npm run verify` 通过边界、许可、类型检查和 231 项测试，见 [仓库验证](assets/2026-11-08-artifact-preview/repository-verification.json)。Mermaid 原发行文件和 LICENSE 未修改，来源与校验和登记在 `third_party/mermaid/NOTICE.md` 和 `docs/source-provenance.md`。

以下截图来自签名应用的隔离原生窗口，操作经真实按钮和文件选择框完成，未使用真实用户消息。图片证明布局；交互结果见 [原生验证记录](assets/2026-11-08-artifact-preview/validation.md)。

最终安装版本为 1.1.0／20261108205131，严格签名验证通过，主程序 SHA-256 为 `e90260773b8eac8d6fb462eff1e0100c37e00e2141afb9522dd547a0fd79616a`。正常退出空闲旧版后更新，消息 140 条、派发 36 条、任务 29 条保持一致；测试应用均已退出。安装与只读核对见 [交付记录](assets/2026-11-08-artifact-preview/delivery.json)。

![Bot 浅色图表右栏](assets/2026-11-08-artifact-preview/light-diagram.png)

![Bot 浅色图片右栏](assets/2026-11-08-artifact-preview/light-image.png)

![员工会话图表右栏](assets/2026-11-08-artifact-preview/session-diagram.png)

![深色窄窗口图表抽屉](assets/2026-11-08-artifact-preview/dark-narrow-diagram.png)

![深色窄窗口图片抽屉](assets/2026-11-08-artifact-preview/dark-narrow-image.png)

## 6. 怎么自己复核

在 Dravion 的 Bot 或员工会话中，点击图片；点击图表代码块右上角“预览图表”。放大后滚动查看，点百分比适应窗口，按 Esc 关闭。收窄窗口后预览覆盖在右侧，点空白遮罩关闭。

打开已有文件时按 ⌘O，选择图片，或包含如下内容的 Markdown 文件。选择不含图表的文本会明确报错。

```mermaid
flowchart LR
  用户 --> Bot
  Bot --> 员工
  员工 --> 产物预览
```

开发验证要求 macOS、Xcode、已准备的 sidecar 和本机签名证书。单元测试进程树限制为 60 秒，先构建再运行。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py
python3 Scripts/bundle.py
cd /Users/dragonfly/codeproject/Dravion
npm run verify
```

## 7. 参考

本轮代码与既有工作区基线的差异在 [变更补丁](assets/2026-11-08-artifact-preview/source.patch)，涉及文件摘要见 [源码清单](assets/2026-11-08-artifact-preview/source-manifest.json)。实现入口为 `RelayArtifactPreview.swift`、`RelayDiagramPreview.swift`、`RelayImagePreview.swift` 和 `ArtifactPreview/`；阶段完成记录在 [P 文档](../milestones/P-personal-butler.md)。

未提交、未推送，保留 `desktop/scheduler-visuals` 上已有工作。
