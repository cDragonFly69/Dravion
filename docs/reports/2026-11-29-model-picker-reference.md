# Tavro 模型选择器与参考图对照

新版已安装到本机 Tavro。模型按钮显示已选型号和思考强度，菜单左侧可切换品牌，右侧列出型号、说明和能力。底部 Thinking 可以直接点某一档，也可以按住拖动，松手后保存。普通聊天和 Code 侧栏都已实测。

## 同尺寸对照

上下两张图都是 663 × 421 像素。第一张是用户的原图。第二张由 Tavro 的实际菜单组件渲染，使用相同的英文、型号和显示状态。顶部仍选中 Grok 4.6，列表正在浏览 Anthropic。

![用户原图](assets/2026-11-29-model-picker-reference/reference.png)

![Tavro 实现，同一画布和菜单状态](assets/2026-11-29-model-picker-reference/rendered-light.png)

在 1 倍显示比例下，以画布左上角为原点测量以下区域。弹层和搜索框的位置、宽度均与原图一致。五个区域的位置与尺寸误差中，最大值为 0.40625 个 CSS 像素。文字和图标边缘、阴影仍有像素差异。[坐标和分区像素差](assets/2026-11-29-model-picker-reference/reference-result.json)

| 区域 | 原图位置、尺寸（px） | 实现位置、尺寸（px，保留两位小数） |
| --- | --- | --- |
| 模型按钮 | (218, 28)，186 × 44 | (217.80, 28)，186.41 × 44 |
| 弹层 | (102, 81)，418 × 294 | (102, 81)，418 × 294.38 |
| 品牌栏 | (103, 82)，56 × 292 | (103, 82)，56 × 292.38 |
| 搜索框 | (159, 82)，360 × 40 | (159, 82)，360 × 40 |
| Thinking 胶囊 | (262, 335)，245 × 31 | (261.98, 335.38)，245.02 × 31 |

浅色、深色和 320 像素窄栏都实测了跨品牌搜索、点选型号、四档点击、重复选择、双向拖动及重开回显。窄栏中的 Thinking 标签会移到胶囊上面，四个标签都能完整显示。[深色](assets/2026-11-29-model-picker-reference/rendered-dark.png) · [窄栏](assets/2026-11-29-model-picker-reference/rendered-narrow.png)

## 实际会话

普通聊天和 Code 侧栏使用同一个模型菜单。会话决定能选哪些型号和档位，菜单按供应商返回的内容展示。API 来源保留独立入口，模型目录可在搜索框右侧刷新。支持快速模式的型号会在品牌栏下方显示 Fast。

在签名包的 1440 × 960 隐藏窗口中，用隔离的合成会话分别切换两种型号，直接点击「默认」「Low」「High」的文字，并向两个方向拖动。松手前读取到原配置，松手后读回新配置。重开时普通聊天为 High，Code 为默认。再次核对，原草稿、消息历史和编辑器实例都保留。[包内操作与保存回执](assets/2026-11-29-model-picker-reference/packaged/result.json)

以下两张实机截图使用中文深色主题，显示测试会话实际提供的三档。Code 侧栏很窄时，输入框工具栏将入口收成品牌图标，点开仍是同一个菜单。输入框下方空间不足时弹层向上打开。[普通聊天截图](assets/2026-11-29-model-picker-reference/packaged/chat-model-menu.png) · [Code 侧栏截图](assets/2026-11-29-model-picker-reference/packaged/code-model-menu.png) · [独立 API 菜单](assets/2026-11-29-model-picker-reference/packaged/code-api-menu.png)

## 构建与仓库检查

macOS arm64 包通过既有开发证书核验，包内 1,343 个界面文件与最终构建逐一匹配。桌面构建耗时 22.61 秒，Web 构建耗时 3 秒，签名打包耗时 61.64 秒。[桌面构建](assets/2026-11-29-model-picker-reference/verification/build.result.json) · [Web 构建](assets/2026-11-29-model-picker-reference/verification/web-projection.result.json) · [签名与文件比对](assets/2026-11-29-model-picker-reference/package-result.json)

安装版本为 `1.4.214-local.1795968123278.c276d0b22a8a`。安装器等待旧版正常退出，再替换应用并复核签名。ASAR 指纹与验收包一致。本轮的候选副本和换包备份已清理。首次交付时自动审批保留了前两版的回滚包，11 月 30 日按用户的新要求完成清理，桌面入口已打开同一最新版。[安装回执](assets/2026-11-29-model-picker-reference/installation.json) · [首次清理](assets/2026-11-29-model-picker-reference/cleanup.json) · [最终安装](2026-11-30-tavro-install-cleanup.md)

23 个本轮改动文件触发了 31 项增量检查。格式、lint、桌面类型、导入边界等 25 项通过。余下 6 项仍报此前的定时器、主进程同步 SQLite、三项本地化及 React Compiler 问题。两轮的失败项、报错文件和相关词条一致。[本轮门禁](assets/2026-11-29-model-picker-reference/scoped-gate-output.txt) · [上一轮门禁](assets/2026-11-29-model-picker-clicks/scoped-gate-output.txt)

## 自己复核

在 Tavro 打开一个空闲会话，点输入框旁的模型按钮。切换左侧品牌，再点选其中一个型号。点底部某一档，随后向另一档拖动并松开。关掉菜单再打开，核对已选型号和等级。在 Code 右侧聊天也可以重复这组操作。

开发机可在仓库根目录对已安装的 Tavro 重跑包内验收。命令会新建独立测试资料，并把回执和截图写进下方临时目录。

```sh
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
picker_review_dir=$(mktemp -d)
ORCA_BACKGROUND_LAUNCH=1 timeout 240 node node_modules/tsx/dist/cli.mjs \
  docs/reports/assets/2026-11-29-model-picker-reference/verify-app-picker.mts \
  /Applications/Tavro.app "$picker_review_dir/packaged"
```

实现和原始验证资料可从以下记录追溯。[需求 R97](../requirements.md#r97-model-picker-reference-20261129) · [阶段记录](../milestones/OT-desktop.md#model-picker-reference-20261129) · [本轮源码差异](assets/2026-11-29-model-picker-reference/source-changes.diff) · [逐文件指纹](assets/2026-11-29-model-picker-reference/source-sha256.json)
