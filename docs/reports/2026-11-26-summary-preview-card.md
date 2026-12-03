# 摘要内容卡片

摘要已按图二、图三改为右上角的内容卡片，直接显示文件更改和来源预览。新版已安装并启动，安装版交互复测通过；图片保持居中打开，文档进入右栏，会话和配置数据完整保留。

## 做完了什么

顶部入口改为圆形列表图标。卡片宽 300px、圆角 18px，采用 13px 文字、30px 来源行和 16px 缩略图，保持轻边框与阴影；浅色、深色及窄窗口使用同一布局。

更改区显示当前工作文件夹和各轮增删行数。已完成轮次复用正文的冻结快照，正在执行的轮次使用已确认编辑记录；同轮进展和最终回复只计一次。部分记录、未加载历史、读取失败和八秒超时均有明确提示，失败可以重试。

来源优先显示最近上传的参考图，再用剩余位置展示生成文件，最多三项。点击直接预览；“查看全部”打开全部来源，加号打开工作资料。子智能体仅在有真实委派记录时显示，空会话不再占一个“子智能体 0”菜单项。

## 验证范围与边界

增删数表示各轮记录的累计值，并非当前 Git 工作区的净差异。现有会话快照没有实时 Git 分支字段，因此显示实际工作文件夹，没有用项目预期分支冒充当前分支。历史尚未全部加载时标明“已加载记录”。

窗口验收使用真实 Electron 窗口、临时文件和合成执行器，不调用真实模型，不读写用户聊天。没有将这次 macOS 验收推定为 Windows 实机通过。

## 证据

界面测试覆盖正常操作及快照错配、超时、失败重试、同轮去重、跨会话取消。窗口脚本逐项操作摘要、来源、图片、文档、键盘、主题和窄窗，并核对进程退出及数据清理。

| 验证 | 结果与记录 |
| --- | --- |
| 界面测试 | [842 项通过，52 个文件](assets/2026-11-26-summary-preview-card/ui-tests-ready.log) |
| 类型检查 | [通过](assets/2026-11-26-summary-preview-card/typecheck-snapshots.log) |
| 前端及宿主构建 | [通过](assets/2026-11-26-summary-preview-card/build-ready.log)，保留已有大分块提示 |
| 实际窗口 | [摘要专项通过](assets/2026-11-26-summary-preview-card/window/result.json)，[逐项几何](assets/2026-11-26-summary-preview-card/window/summary-card-geometry.json)，[清理记录](assets/2026-11-26-summary-preview-card/window/fixture-cleanup.json) |
| 原右栏回归 | [选择页、真实终端和浏览器状态保留通过](assets/2026-11-26-summary-preview-card/panel-regression/result.json) |
| 签名包与安装版 | [候选包摘要验收通过](assets/2026-11-26-summary-preview-card/candidate/bundle-verification.json)，[安装版复测通过](assets/2026-11-26-summary-preview-card/installed/bundle-verification.json)，两次校验包内容均未变化 |
| 安装与数据保留 | [保护安装通过](assets/2026-11-26-summary-preview-card/installation.json)，消息、委派、配置、知识库及文件产物的前后校验一致 |
| 最终清理核对 | [通过](assets/2026-11-26-summary-preview-card/delivery-verification-final.json)，十次测试记录对应的进程、端口和临时目录均已清理，日常应用正常运行 |
| 仓库检查 | [边界、许可、架构及前三组通过](assets/2026-11-26-summary-preview-card/repository/verification.json)；[第四组复验通过](assets/2026-11-26-summary-preview-card/repository-shard-4-final.log)，最终合计 2,088 项通过、2 项跳过 |

安装版本为 0.1.0，构建号为 20261126163320。签名包严格校验通过，4,398 个构建输入在打包和交付核对时一致；候选包及安装版摘要验收分别用时 29.553 秒、21.502 秒，均设 60 秒硬超时。详见[打包记录](assets/2026-11-26-summary-preview-card/package/build.json)和[交付源码摘要](assets/2026-11-26-summary-preview-card/package/source-delivery.json)。

本次安装前后均为 398 条消息、179 项委派；消息、配置、知识库和文件产物摘要一致，数据库检查正常，未确认执行任务数为零。旧版 20261126152750 保存在废纸篓内的 `Dravion-summary-preview-card-20261126` 目录，可按安装记录定位回退包；未清空废纸篓。

首次收尾检查仍记录到应用进程中的调试标记，随后只读复查已无标记；[初次回执](assets/2026-11-26-summary-preview-card/delivery-verification.json)保留。最终核对没有调试参数、测试进程或端口残留；[核对脚本](assets/2026-11-26-summary-preview-card/verify-delivery.py)随证据归档，期间未修改产品源码。

整库初次第四组有一项账号启动轮询超时，原用例单独复跑 28 项通过；在受限沙箱内复跑整组时，本机监听被系统拒绝。允许回环监听后，以两名 worker 复验第四组通过，未修改测试断言或等待时间。失败日志保留，不把最初的整库回执改写为成功。

窗口开发验收前几轮纠正了测试角色不支持图片、自动预览时序、动画中间帧量测和夹具返回文字匹配问题。过程中发现并修复来源排序和摘要遗漏冻结快照的问题；最终窗口回执以 `window/result.json` 为准，早期失败证据仍保留在同目录各 `development*` 子目录。

浅色与深色近景来自安装版实际窗口的隔离会话，内容为合成测试数据。尺寸与逐项操作已核验，没有把目视参照宣称为整窗逐像素比对通过。

![浅色摘要卡片](assets/2026-11-26-summary-preview-card/installed/summary-light-card.png)
![深色摘要卡片](assets/2026-11-26-summary-preview-card/installed/summary-dark-card.png)

完整窗口验证了摘要与聊天的相对位置。

![摘要完整窗口](assets/2026-11-26-summary-preview-card/installed/summary-light.png)

## 自己复核

先在仓库根目录安装项目依赖并完成桌面构建。以下窗口验收需要本机图形会话和回环监听权限；使用临时工作区，脚本退出时自动清理。

```sh
npm run typecheck --workspace @dravion/desktop-client
npm run test:notices --workspace @dravion/desktop-client
npm run build --workspace @dravion/desktop-client
DRAVION_SMOKE_OUTPUT=/tmp/dravion-summary-review node apps/desktop-client/scripts/smoke-electron.mjs --summary-card
```

日常使用时点击右上列表图标，核对更改、来源缩略图、加号和查看全部；图片应居中，文档应在右栏。按 Escape 关闭摘要后，原右栏和输入草稿应保留。

## 参考

本次细化 R29、R65、R82、R96，需求与完成记录分别见 [requirements.md](../requirements.md) 的摘要条目和 [D 阶段记录](../milestones/D-desktop-client.md#summary-preview-card-20261126)。复用出处见 [source-provenance.md](../source-provenance.md) 的“摘要内容卡片”。

主要源码为 `apps/desktop-client/renderer/conversation-summary.tsx`、`summary-popover.tsx`、`summary-changes.tsx`、`snapshot-changes.ts` 和 `preview-workspace.tsx`。未创建新分支、提交或推送，保留原工作区改动。
