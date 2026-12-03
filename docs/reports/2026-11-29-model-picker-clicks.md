# Tavro 模型菜单与思考等级点击验证

新版 Tavro 已安装。模型菜单已去掉 CC Switch 标记。普通聊天和 Code 侧栏都能用鼠标切换模型、点选思考等级或左右拖动，关闭再打开菜单会显示保存的选择。

## 界面变化

原来的页脚只要支持刷新，就会显示 CC Switch。现在刷新按钮可以单独显示，仍位于菜单右下角。来源出错时，提示会以「模型来源」开头并给出具体原因。[源码差异](assets/2026-11-29-model-picker-clicks/source-changes.diff)

修改前后的指针测试都能选中模型和等级，修复集中在菜单标签。浅色、深色各测了原生配置和 API 渠道的常规、窄栏两种宽度，共 8 组。每组都验证了逐档点击、重复点击、双向拖动及重开后的选中状态。[修改前](assets/2026-11-29-model-picker-clicks/baseline-split-ui-result.json) · [修改后](assets/2026-11-29-model-picker-clicks/split-ui-result.json)

## 实际安装包

两个截图都来自同一个签名包，使用隔离的合成会话。普通聊天选中「定制 Codex」，在默认、Low、High 间点选并来回拖动。拖动时会话继续使用原等级，松开后保存，重开时显示 High。[包内操作与保存回执](assets/2026-11-29-model-picker-clicks/packaged/result.json)

![普通聊天重新打开菜单，模型行已选中，思考等级为 High](assets/2026-11-29-model-picker-clicks/packaged/chat-model-menu.png)

在 Code 侧栏把模型切到 Lane model，重开后核对选中行，再切回「定制 Codex」。两次切换都读回了模型路由和会话实际配置。随后把等级调回默认并重开，原会话的历史、草稿和编辑器实例均保留。[开发版操作回执](assets/2026-11-29-model-picker-clicks/electron/result.json)

![Code 侧栏重新打开菜单，模型为定制 Codex，滑块位于默认档](assets/2026-11-29-model-picker-clicks/packaged/code-model-menu.png)

本机 arm64 安装版本为 `1.4.214-local.1795965547712.c276d0b22a8a`。固定开发证书验证通过，包内 1,341 个界面文件与构建输出逐一一致。安装器正常退出旧版并替换应用，只操作 App 文件。[桌面构建](assets/2026-11-29-model-picker-clicks/verification/build.result.json) · [Web 构建](assets/2026-11-29-model-picker-clicks/verification/web-projection.result.json) · [签名与资源](assets/2026-11-29-model-picker-clicks/package-result.json) · [安装回执](assets/2026-11-29-model-picker-clicks/installation.json)

## 仓库检查

本轮增量检查 31 项中通过 25 项，包括格式、lint、桌面类型和导入边界。6 项仍然失败，涉及已有的定时器、主进程同步数据库调用、三项本地化检查及 React 编译器兼容性。与前一版逐项核对，报错位置和词条相同。[本轮输出](assets/2026-11-29-model-picker-clicks/scoped-gate-output.txt) · [前一版输出](assets/2026-11-29-separate-model-effort/scoped-gate-output.txt)

## 自己复核

在已安装的 Tavro 打开一个空闲会话，点击输入框下方的模型按钮，选择另一个模型。直接点击滑轨上一档，再拖动到另一档并松开。关闭后重开菜单，核对模型旁的勾和等级文字。切到 Code 模式，可在右侧会话里重复操作。

开发环境可从仓库根目录执行同一份包内验证。命令使用项目的 Node 24、已安装的依赖和独立临时资料，回执与截图写入本次新建的临时目录。

```sh
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
picker_review_dir=$(mktemp -d)
ORCA_BACKGROUND_LAUNCH=1 timeout 240 node node_modules/tsx/dist/cli.mjs \
  docs/reports/assets/2026-11-29-model-picker-clicks/verify-packaged-picker.mts \
  /Applications/Tavro.app "$picker_review_dir/packaged"
```

需求和阶段记录可从 [R97](../requirements.md#r97-model-picker-clicks-20261129) 与 [OT 完成记录](../milestones/OT-desktop.md#model-picker-clicks-20261129) 查阅。
