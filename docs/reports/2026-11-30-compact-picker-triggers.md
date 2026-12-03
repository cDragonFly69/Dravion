# Tavro 输入框的紧凑模型与来源入口

输入框中的来源和模型现在等高，收起时背景透明，四边宽度均为 0。按图二的视觉密度调整后，用图一中的两个名称在签名 App 里实测，合计占宽减少了 29.7%。[用户图一](assets/2026-11-30-compact-picker-triggers/before-user.png) · [用户图二](assets/2026-11-30-compact-picker-triggers/reference-user.png)

![新版 Tavro 浅色输入框，右侧是无边框的来源名称和型号](assets/2026-11-30-compact-picker-triggers/packaged/chat-composer.png)

## 实际尺寸

旧安装版和新版使用相同的浅色合成会话、默认聊天字号和 1440 × 960 窗口。下表取菜单关闭、鼠标移出时的 CSS 像素，合计包含两者之间的间距。[旧版截图](assets/2026-11-30-compact-picker-triggers/baseline/chat-composer.png) · [尺寸记录](assets/2026-11-30-compact-picker-triggers/measurements.json)

| 入口 | 旧版宽 × 高 | 新版宽 × 高 |
| --- | ---: | ---: |
| 客户端当前配置 | 164.8 × 34.3 | 134.9 × 25.7 |
| GPT-6.2-Astra | 195.4 × 47.1 | 116.9 × 25.7 |
| 合计占宽 | 364.4 | 256.1 |

来源保留识别图标，模型显示型号和下拉箭头。思考等级可以在悬停提示中查看，也可以打开菜单直接调整。窄 Code 侧栏收起为两个图标，这组入口占宽从 83.2 缩到 57.8 像素。工具栏与菜单继续读取当前会话的来源和型号。[Code 输入框](assets/2026-11-30-compact-picker-triggers/packaged/code-composer.png) · [展开的模型菜单](assets/2026-11-30-compact-picker-triggers/packaged/chat-model-menu.png) · [六个源码文件的差异](assets/2026-11-30-compact-picker-triggers/source-changes.diff)

## 交互与构建

在最终签名包内验证了普通聊天和 Code 侧栏的来源切换、模型搜索和选择、思考等级点击与拖动，以及重开后的选中状态。键盘可用下箭头打开、Tab 访问来源、Esc 关闭。测试使用本地合成服务，切换视图后草稿与历史一致，37 个观察到的测试进程均已退出。[包内操作记录](assets/2026-11-30-compact-picker-triggers/packaged/result.json)

桌面构建、Web 构建及 macOS arm64 打包通过。严格签名检查通过，包内 1,343 个界面文件与本次构建逐一匹配。[桌面构建](assets/2026-11-30-compact-picker-triggers/verification/build.result.json) · [Web 构建](assets/2026-11-30-compact-picker-triggers/verification/web-projection.result.json) · [签名与包内容](assets/2026-11-30-compact-picker-triggers/package-result.json)

增量检查 31 项通过 25 项，包含类型、格式、lint 和本次改动的代码质量检查。6 项既有失败涉及定时器、主进程同步数据库访问、三项本地化检查和 React 编译器兼容性，均可在上一轮记录中复核。[本轮检查](assets/2026-11-30-compact-picker-triggers/scoped-gate-output.txt) · [上轮检查](assets/2026-11-29-model-picker-reference/scoped-gate-output.txt)

## 安装与复核

已正常退出旧进程，并将通过上述验收的版本 `1.4.214-local.1796000800419.c276d0b22a8a` 安装到 `/Applications/Tavro.app`。替换后重新核对开发签名和 ASAR 指纹。[替换记录](assets/2026-11-30-compact-picker-triggers/replacement.json)

在这台 Mac 上，可以双击桌面的 Tavro，在普通聊天里查看输入框。要复测截图和交互，在仓库依赖及本地 Node 24 工具链已安装的情况下运行以下命令，结果写入新建的临时目录。

```sh
cd /Users/dragonfly/codeproject/Dravion
result_dir="$(mktemp -d)/tavro-toolbar"
env PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" ORCA_BACKGROUND_LAUNCH=1 \
  timeout 240 node node_modules/tsx/dist/cli.mjs \
  docs/reports/assets/2026-11-30-compact-picker-triggers/verify-app-picker.mts \
  /Applications/Tavro.app "$result_dir" compact
```
