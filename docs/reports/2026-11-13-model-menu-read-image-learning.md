# 模型菜单、实际读图与学习失败修复报告

日期：2026-11-13。范围：U 阶段，细化 R59、R82、R86、R91、R93。

## 1. 一句话结论

当前安装版已包含模型菜单排版、实际读图预览和 DeepSeek 学习工具连接三项修复。新读图记录可查看当时的图片，学习工具缺失时会在调用模型前明确失败。旧学习任务保留原结果，尚未重新学习或入库。

## 2. 做完了什么

**模型名称恢复正常阅读。** 看似乱码的文字实际是布局挤压：长错误原因占掉名称宽度，导致逐字竖排。现在模型名和标识保持一列，错误说明独占下一行；浅色、深色及窄窗口均已验证。

**工具卡显示本次实际图片。** DeepSeek Harness 的 headless 输出原先只保留工具文字，图片块在输出时丢失。现在从最终成功的工具结果取得实际附件，校验字节、尺寸和 SHA-256，再保存本轮快照。展开工具可查看、点击放大；改写原输入文件或重载历史后仍显示当时的图片。

读取接口按会话、轮次、工具步骤及图片序号授权，不接受任意文件路径。失败工具、错误指纹、文件删除和路径重定向均被拒绝。图片继续放在工具卡中，不混入“生成文件”；放大窗口复用原组件。

**学习工具在启动前连接。** 截图对应的失败任务执行过工具，却没有一次 `article`。DSH 原先未注入浏览器工具，学习验收因此没有原文证据；现在通过所选 DSH 安装版的官方 MCP client 接入本轮浏览器、技能目录及媒体租约，核对工具清单后才启动模型。

完整 CLI 验证还发现 DSH 0.2.2-rc.1 禁止在 `session/created` 阶段改写会话。权限设置已移至工具执行之前的 `agent/created`，新会话及续接均验证通过；缺工具时明确报错退出。原角色权限、模型设置及学习验收条件继续保留。

## 3. 没做完什么

**原资料尚未重新学习。** 本轮使用隔离资料、真实安装版 CLI 和真实工具验证，不向私人聊天发送测试消息，也没有重跑或改写旧失败任务。因此不能据此宣称原抖音页已访问、视频已看完或资料已入库。重新发起原会话的学习请求后，才会产生新的执行和入库回执。

**旧图片无法追溯补回。** 旧版只有工具文字和输入路径，没有当时实际返回的图片。界面明确提示“未保存当时读取的图片”，需要重新读取才能生成可预览的新记录；不会用当前文件冒充旧画面。

## 4. 证据

### 自动验证

以下结果按运行批次列出，宿主定向测试包含在桌面全量中，不能相加为不重复总数。后端单测每轮以 60 秒硬上限约束进程组，编译单独计时。

| 验证范围 | 结果 |
| --- | --- |
| 根仓库 `npm run verify` | 55 个文件、632 项通过；测试阶段 15.16 秒 |
| 桌面宿主全量 | 26 个文件、384 项通过；1.09 秒 |
| 图片接口及投影定向 | 2 个文件、203 项通过；覆盖权限、失败撤权、篡改、删除和历史记录 |
| 消息渲染及图片交互 | 11 个文件、71 项通过；覆盖展开、放大、Esc、失败状态及换会话 |
| 原生桌面宿主 | 8 个套件、71 项通过；测试阶段 3.167 秒 |
| RelayCore 定向及浏览器 | 分别 28 项／4 套件、6 项／2 套件通过 |
| 安装版 DSH CLI 与 MCP | 4 项通过、0 跳过；3.30 秒，未调用线上模型 |
| 桌面类型检查、Mac 打包及严格签名 | 通过 |

命令和结论见 [verification.json](assets/2026-11-13-model-menu-read-image-learning/verification.json)。DSH 的[完整测试摘要](assets/2026-11-13-model-menu-read-image-learning/dsh-tools-tests.txt)覆盖真实 CLI 启动、续接、`article`、`read_image`、工具撤权、缺工具退出及附件指纹；隔离 adapter 不生成线上模型回答。

### 当前安装版

正式应用为版本 0.1.0、构建 `20261113152639`。本轮先打包并验证 `20261113152438`，准备安装时发现另一项任务已装入新版并将旧候选移入废纸篓，因此保留新版，重新对实际安装版执行三组隔离验收。

两包前端 SHA-256 相同，当前包两份 DSH 插件与本轮源码逐字节一致；原生宿主使用当前安装版重新验收。[读图预览](assets/2026-11-13-model-menu-read-image-learning/installed-read-images-result.json)、[模型菜单](assets/2026-11-13-model-menu-read-image-learning/installed-model-menu-result.json)与[进度及文件预览](assets/2026-11-13-model-menu-read-image-learning/installed-artifacts-result.json)全部通过，保留原有扫光、减少动态效果、Markdown／PDF／图片预览及跨会话隔离。

当前严格签名、前端及原生宿主指纹、Bot 配置、正常进程及无调试参数状态见[当前安装记录](assets/2026-11-13-model-menu-read-image-learning/current-installation.json)和[包对比](assets/2026-11-13-model-menu-read-image-learning/package-comparison.json)。本轮没有覆盖这个较新的安装包。

### 截图

以下图片来自当前正式包启动的隔离窗口，使用测试图片及模型目录，证明界面和本机读取链路，不证明线上资料已经学完。最终截图沿用现有验收模式暂停有限动画，避免截到图片淡入的中间态。

![展开读图步骤，显示本次实际图片](assets/2026-11-13-model-menu-read-image-learning/read-image-light.png)

![深色模式重载历史后仍显示同一张图片](assets/2026-11-13-model-menu-read-image-learning/read-image-history-dark.png)

模型名称列修复前宽度被挤为 0；修复后浅色、深色及窄窗口均宽 386 像素、两行高 36 像素，未溢出。可比较[修复前](assets/2026-11-13-model-menu-read-image-learning/before-composer-dsh-long-models-light.png)、[浅色修复后](assets/2026-11-13-model-menu-read-image-learning/composer-dsh-long-models-light.png)和[窄窗深色](assets/2026-11-13-model-menu-read-image-learning/composer-dsh-long-models-narrow-dark.png)。[测量结果](assets/2026-11-13-model-menu-read-image-learning/composer-controls-checks.json)、[放大图片](assets/2026-11-13-model-menu-read-image-learning/read-image-dialog-light.png)与[旧记录说明](assets/2026-11-13-model-menu-read-image-learning/read-image-dark.png)均已保存。

## 6. 怎么自己复核

在已安装依赖的 macOS 仓库根目录执行下列命令。窗口验收强制使用隔离数据与 fixture，不向正式聊天发消息，结束后自动关闭本次进程并移除夹具。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
npm test -w @dravion/desktop-client
npm run test:notices -w @dravion/desktop-client
npm run typecheck -w @dravion/desktop-client

python3 platforms/desktop/Scripts/test.py --locked \
  --filter 'ReadImageTests|ToolActivityTests|SourceLearningTests|BrowserTests'

DRAVION_DSH_NODE_MODULES='/Applications/DeepSeek Harness.app/Contents/Resources/app/dsh/node_modules' \
DRAVION_DSH_CLI='/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh' \
node --test --test-reporter=tap --test-timeout=55000 \
  platforms/desktop/Tests/relay-dsh-tools.test.mjs

DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion \
DRAVION_SMOKE_OUTPUT=/tmp/dravion-read-image-review \
node apps/desktop-client/scripts/smoke-electron.mjs --tool-images
```

另外两组使用同一 smoke 入口，分别传 `--composer-controls`、`--artifacts`，每次使用独立输出目录并串行执行。手动查看新读图记录时，展开“已工作”和“查看图片”，点击图片放大，再按 Esc 关闭。

## 7. 参考

实现沿用既有会话、工具回执、浏览器租约和知识验收，没有新增调度引擎。完整命令、指纹及范围记录在对应阶段文档中。

- [U 阶段完成记录](../milestones/U-universal-desktop.md)、[需求](../requirements.md)、[源码来源](../source-provenance.md)、[上游补丁说明](../../third_party/openmausbot-ui/DRAVION-PATCHES.md)。
- [DSH 图片适配](../../platforms/desktop/Sources/RelayCore/Resources/relay-dsh-tools.mjs)、[原生图片保存](../../platforms/desktop/Sources/RelayCore/ImageGenerationOutput.swift)、[图片组件](../../apps/desktop-client/renderer/tool-images.tsx)。
- [DSH 安装版测试](../../platforms/desktop/Tests/relay-dsh-tools.test.mjs)、[读图回归](../../platforms/desktop/Tests/RelayCoreTests/ReadImageTests.swift)、[源码指纹](assets/2026-11-13-model-menu-read-image-learning/source-sha256.json)。
- [此前公开进度与文件预览交付](2026-11-13-workbuddy-progress-preview.md)。

改动保留在既有 `desktop/scheduler-visuals` 分支，未提交、推送或新建代理会话。正式应用保持运行，本次调试进程均结束，未关闭用户日常 Chrome。长日志在 `/tmp/dravion-menu-image-learning.9WOCa9/`，可随临时目录清理；本报告引用的长期证据已复制入仓库，不含用户原图、私人聊天或数据库。
