# D 桌面客户端（Dravion Desktop，CS）

## 2026-11-26 项目群聊滚动和 @ 菜单

按 R29、R65、R92 修复项目群布局。标题、消息滚动区与输入框各占一行，展开的分工详情限制高度并可独立滚动。历史自动加载遇到同一页时保留手动加载入口。输入框的 @ 菜单移除 `devs`，保留员工和群组提及。[复现与验证](../reports/2026-11-26-group-scroll.md)

<a id="group-chat-deletion-20261126"></a>

## 2026-11-26 普通群聊永久删除

按 R20、R29、R77 接入左栏“删除群组聊天”。确认后删除选中群及其会话消息，保留成员、项目、历史分工和用量。取消、同名群隔离、待答与已答、待验收、重启、旧发送回执及侧聊加载竞态均有隔离回归。[需求](../requirements.md#group-chat-deletion-20261126) · [交付报告](../reports/2026-11-26-group-chat-deletion.md)

实际宿主请求由修复前的 501 变为 200，目标历史返回 404。79 项宿主、119 项侧栏、285 项状态层、1 项 Swift 删除回归通过。构建 `20261126215039` 已安装，删除群聊、文件定位和协作期间的窗口交互均已复测。[请求回执](../reports/assets/2026-11-26-group-chat-deletion/route-after.json) · [安装版验证报告](../reports/2026-11-26-delegation-freeze.md)

<a id="file-editor-layout-20261126"></a>

## 2026-11-26 文件平铺、紧凑输入框与会话待答提示

按 R29、R65、R67、R82、R88、R96 调整中央文件标签、右栏预览与输入框。Claude 侧栏、会话标签和欢迎页复用透明橙色星标。消息中的外部 JSON 按具体路径确认后可阅读和下载。

普通会话接入宿主的结构化问题。员工与会话分别计数，收件箱和问题卡共用同一来源。回答接续原尝试，发问的旧一轮保留记录。顶部标签的点击与原生拖窗区域分开。[需求](../requirements.md#file-editor-layout-20261126) · [本轮报告](../reports/2026-11-26-file-editor-layout.md)

构建 `20261126194931` 已签名、安装并正常重开。整仓 2,105 项通过、10 项按配置跳过，聊天界面 858 项通过。候选包和安装版各通过五组窗口验收。安装前后核对了 402 条消息、181 项分工及配置、知识和附件摘要。[测试回执](../reports/assets/2026-11-26-file-editor-layout/final/tests.json) · [安装回执](../reports/assets/2026-11-26-file-editor-layout/final/installation.json) · [正式安装版窗口验收](../reports/assets/2026-11-26-file-editor-layout/final/installed-windows.json)

<a id="desktop-followup-20261126"></a>

## 2026-11-26 会话停止、只读调研与紧凑工具菜单

按 R29、R65、R67、R82 和 R96 修订了当前执行标识的恢复、按模型归属展示诊断、豆包的文字只读能力、网络设置及本机客户端更新入口。工具选择改为窗口按钮或侧栏加号旁的单列菜单，打开时保留原页面和执行中的终端。

完整仓库检查 2,104 项通过、10 项按原配置跳过。聊天界面 853 项、设置界面 196 项、更新服务 11 项分别通过。源码、窗口证据与交付状态见[桌面续修报告](../reports/2026-11-26-desktop-followup.md)。

macOS 构建 `20261126190624` 已签名、安装并正常重开。候选包和安装版各通过六组隔离窗口验收，安装版的每个测试窗口都正常退出并清理了临时工作区。安装前后的 402 条消息、181 项分工以及配置、知识、附件摘要一致。[安装回执](../reports/assets/2026-11-26-desktop-followup/installation.json) · [安装版窗口实测](../reports/assets/2026-11-26-desktop-followup/installed-windows.json)

<a id="system-network-reply-translation-20261126"></a>

## 2026-11-26 整机网络与接收译文折叠（R29／R77／R82／R92／R96）

用户明确选择整台电脑范围，包含外部 Chrome、Codex、Claude。macOS SystemNetworkMonitor 复用已安装 nettop 单次 CSV 与 ps 可执行名称，网络页默认系统范围，可切回 Dravion 精确代理记录，原网络／Token 二级导航保留。展示真实所属应用、PID、目标、协议、接口与累计字节；未知路线不当直连，观察时间不当建立时间。单次命令五秒、并发合并、退出取消、最多 500 条当前记录、无后台采集守护进程。未接入 Windows 系统观察，短连接与未指定远端的 UDP 说明保留。

接收译文保留原文，以紧凑展开控件呈现，流式完成不覆盖用户折叠状态，展开不重复请求；全局关闭后仅原文。共享 store 身份驱动自动读取，私聊／群聊传完整消息，解决群聊 trim 与宿主原文校验不一致；无 progress 的已存历史正文进入原宿主校验。没有翻译私有推理或新增实时进展翻译协议。

`python3 scripts/verify-dsh-desktop.py --suite network-translation` 定向 1,173 项通过：网络宿主 61（1.296 秒）、翻译宿主 169（1.193 秒）、网络 UI 28（0.866 秒）、翻译 UI 69（0.713 秒）、聊天 UI 846（3.567 秒）；类型检查 2.379 秒退出 0。每进程组 60 秒硬限，[完整回执](../reports/assets/2026-11-26-system-network-reply-translation/targeted/verification.json)保留逐项用例与输出。

桌面构建 19.269 秒退出 0，类型检查 2.571 秒退出 0；[构建回执](../reports/assets/2026-11-26-system-network-reply-translation/development-build/verification.json)。仓库完整检查按四组执行，边界、许可、架构、集成准备、清理和类型通过；四组分别为 790 项加 1 项跳过、364 项、412 项、537 项，合计 2,103 项通过、1 项跳过，耗时分别为 13.411、7.680、19.366、17.595 秒。[仓库回执](../reports/assets/2026-11-26-system-network-reply-translation/repository/verification.json)

真实 Electron 开发验收分别为 `--system-network` 11.402 秒、`--reply-translation` 11.068 秒、`--request-usage` 17.360 秒，均退出 0。系统测试由外部独立 Node 子进程发真实 TCP 流量，系统收发量从 24,576 增加到 49,152 字节；显示、范围筛选、窄栏、浅深色与关闭连接通过。译文使用合成 command 与真实 HTTP／SSE，覆盖原文、键盘、默认展开、收起时更新、无重复请求、全局关闭、私聊／群聊及长文换行。[系统证据](../reports/assets/2026-11-26-system-network-reply-translation/window-system/system-network-checks.json)、[译文证据](../reports/assets/2026-11-26-system-network-reply-translation/window-translation/reply-translation-checks.json)、[原网络回归](../reports/assets/2026-11-26-system-network-reply-translation/window-regression/bundle-verification.json)

0.1.0／20261126173734 签名打包 175.213 秒通过，4,404 个构建输入前后及交付摘要为 `8de90408bcc3a1ae5c94300448a8f36b02519b480cdf30ab00b0a39aac222b2d`。app.asar 为 `2384b36b57a3fd0ca58a4ef0b1e89c2ba297ba59ae9ede9bac7172364ca6444e`，原生宿主为 `d9838b3b150ad93988f30ae856bf4f0150a3b2082a62e80d50283c1680e30177`。候选包系统与译文验收分别为 16.115 秒、10.324 秒，包前后摘要不变。[打包回执](../reports/assets/2026-11-26-system-network-reply-translation/package/build.json)、[候选网络](../reports/assets/2026-11-26-system-network-reply-translation/candidate-system-network/bundle-verification.json)、[候选译文](../reports/assets/2026-11-26-system-network-reply-translation/candidate-reply-translation/bundle-verification.json)

保护安装已完成。安装前后本次实际读取均为 398 条消息、179 项委派，消息、配置、知识库及文件产物 SHA-256 均一致，数据库 quick_check 为 ok，活动／未确认任务为 0；主程序与原生宿主正常运行。旧版 20261126163320 保留在安装记录指定废纸篓目录，未清空废纸篓；已移除候选多余副本。[安装记录](../reports/assets/2026-11-26-system-network-reply-translation/installation.json)

安装版 `--system-network` 12.170 秒、`--reply-translation` 10.329 秒通过，包摘要前后不变；[安装版网络](../reports/assets/2026-11-26-system-network-reply-translation/installed-system-network/bundle-verification.json)、[安装版译文](../reports/assets/2026-11-26-system-network-reply-translation/installed-reply-translation/bundle-verification.json)。最终只读交付核对通过：安装包与候选一致、严格签名有效、源码输入一致、业务数据完整、日常主程序及宿主运行且无调试参数、七次窗口的全部进程／端口／临时目录已清理、候选冗余副本已删除且旧包保留。[最终记录](../reports/assets/2026-11-26-system-network-reply-translation/delivery-verification.json)

人可读功能、边界与复核步骤见[本轮报告](../reports/2026-11-26-system-network-reply-translation.md)。窗口证据只包含隔离聊天与测试回环地址，未归档用户真实连接正文或凭据；源码及原始上游许可保持。未提交、未推送，保留现有分支及其他工作区修改。

<a id="summary-preview-card-20261126"></a>

## 2026-11-26 摘要内容卡片（R29／R65／R82／R96）

用户提供摘要近景和完整窗口截图后，顶部文字菜单改为圆形列表图标及 300px 内容卡片，18px 圆角、13px 字号、30px 来源行、16px 缩略图。复用 SourceRows、AttachmentPreviewDialog、Counts、原右栏、弹层定位、退出动画和键盘工具；没有新增依赖或复制私有客户端源码。

更改按 turnChangeMessageIDs 去重。已完成轮次与正文共用 readSnapshotChanges／useSnapshotChanges，逐项验证 checkpoint 和 path，汇总冻结差异；活动轮次显示已确认编辑。不完整证据隐藏完整合计，历史分页注明已加载，八秒超时显式失败并支持重试；切换会话或卸载取消请求，拒绝迟到结果。来源展示最近上传图片和生成文件，查看全部打开完整列表，图片居中、文档右栏。

`vitest run --config apps/desktop-client/renderer/chat-notices.vitest.config.ts`：52 文件、842 项通过，4.22 秒。桌面类型检查 5.02 秒退出 0；`npm run build --workspace @dravion/desktop-client` 19.96 秒退出 0。日志分别见 [UI](../reports/assets/2026-11-26-summary-preview-card/ui-tests-ready.log)、[类型检查](../reports/assets/2026-11-26-summary-preview-card/typecheck-snapshots.log)、[构建](../reports/assets/2026-11-26-summary-preview-card/build-ready.log)。

真实 Electron `--summary-card` 专项通过，涵盖空态、三项来源、实际冻结增删数、图片居中、文档右栏、查看全部、加号、跨会话隔离、草稿保留、键盘／外点、浅深色、760×640、减少动态效果和完整清理。测试没有使用真实模型；[逐项回执](../reports/assets/2026-11-26-summary-preview-card/window/result.json)、[几何](../reports/assets/2026-11-26-summary-preview-card/window/summary-card-geometry.json)、[清理](../reports/assets/2026-11-26-summary-preview-card/window/fixture-cleanup.json)和[人可读报告](../reports/2026-11-26-summary-preview-card.md)已保存。

仓库完整检查按四组执行，每组 60 秒硬上限。边界、许可、架构和前三组通过；第四组初次账号轮询超时，原账号用例独立 28 项通过。在允许回环监听的环境下第四组以 `--maxWorkers=2` 原断言复验，532 项通过、1 项跳过，27.91 秒；连同前三组合计 2,088 项通过、2 项跳过。[原回执](../reports/assets/2026-11-26-summary-preview-card/repository/verification.json)、[账号复核](../reports/assets/2026-11-26-summary-preview-card/codex-accounts-recheck.log)、[第四组最终](../reports/assets/2026-11-26-summary-preview-card/repository-shard-4-final.log)保留所有失败及复验口径。

原右栏 `--panel-launcher` 回归完成选择页、真实 PTY、浏览器状态保留及关闭清理，见[逐项回执](../reports/assets/2026-11-26-summary-preview-card/panel-regression/result.json)。签名候选包及 `/Applications/Dravion.app` 分别运行 `--summary-card`，29.553 秒和 21.502 秒退出 0，硬超时均为 60 秒；两次测试前后包摘要一致。[候选包](../reports/assets/2026-11-26-summary-preview-card/candidate/bundle-verification.json)、[安装版](../reports/assets/2026-11-26-summary-preview-card/installed/bundle-verification.json)和[安装版清理](../reports/assets/2026-11-26-summary-preview-card/installed/fixture-cleanup.json)均已归档。

0.1.0／20261126163320 签名打包 178.305 秒退出 0，严格验签通过。4,398 个构建输入在打包前后及交付时保持 SHA-256 `f5adb87b2a7bdc3c2a3836cb874d86cc2ba7c0cac11193c9da3df3278da581cf`；安装包 app.asar 为 `05f1dd7392a3dd0bfeefc78617d9f2611e370d7c81b3b12972373e09e8c7c84d`，原生宿主为 `b139a6b3ef9e627a9f5c69280588e77b37790f444cbb0c71ef0f1922d644d4b8`。[打包回执](../reports/assets/2026-11-26-summary-preview-card/package/build.json)、[交付源码](../reports/assets/2026-11-26-summary-preview-card/package/source-delivery.json)

保护安装完成，新主程序及原生宿主正常运行，没有调试参数。前后均为 398 条消息、179 项委派，消息、配置、知识库、知识文件与产物文件摘要逐项一致，数据库 quick_check 为 ok，活动或未确认任务为 0。旧版 20261126152750 保留在 `/Users/dragonfly/.Trash/Dravion-summary-preview-card-20261126/Dravion-replaced-20261126152750-by-20261126163320.app`，候选多余副本已删除；安装器未写业务数据、未清空废纸篓。[安装原始记录](../reports/assets/2026-11-26-summary-preview-card/installation.json)

最终 `python3 docs/reports/assets/2026-11-26-summary-preview-card/verify-delivery.py --root /Users/dragonfly/codeproject/Dravion --output docs/reports/assets/2026-11-26-summary-preview-card/delivery-verification-final.json` 退出 0：严格签名、安装摘要、4,398 个源码输入、日常主程序与宿主，以及十次测试的进程、端口和临时目录清理全部通过。初次收尾检查记录调试标记，随后复查无标记，保留[初次结果](../reports/assets/2026-11-26-summary-preview-card/delivery-verification.json)与[最终结果](../reports/assets/2026-11-26-summary-preview-card/delivery-verification-final.json)，未改写失败记录或产品源码。

<a id="model-picker-columns-20261123"></a>

## 2026-11-23 模型选择三列浮层（R29／R67／R72／R82／R96）

按[本次需求](../requirements.md#model-picker-columns-20261123)将 SourceModelMenu 改为客户端图标、搜索模型和垂直思考等级三列。ModelPicker 首选 520×376 像素，source 选择提交后保持打开；界面采用黑白主题变量，等级只来自当前供应商与模型的目录。兼容选择立即沿原队列保存，不兼容候选保留旧等级，明确选择默认或支持值后提交。

统一包还纳入用户明确确认的模型菜单品牌色恢复，仅删除两条去色规则。已复核增量与原三列 CSS 摘要的精确关系，最终三份产品文件基线见[源码审查](../reports/assets/2026-11-23-model-picker-columns/source-review.json)，颜色专项 109 项与浅深色 6 组窗口检查通过。[品牌色交接](../reports/assets/2026-11-23-model-brand-colors/handoff.json)

最终 `node node_modules/vitest/vitest.mjs run --config apps/desktop-client/renderer/model-access.vitest.config.ts` 5 文件、109 项通过，1.545 秒。`npm run build:ui -w @dravion/desktop-client` 17.851 秒通过，`npm run typecheck -w @dravion/desktop-client` 2.814 秒通过。命令、退出码与 60 秒测试硬超时记录分别保存于 [model-access-final-layout.json](../reports/assets/2026-11-23-model-picker-columns/model-access-final-layout.json)、[build-layout-final.json](../reports/assets/2026-11-23-model-picker-columns/build-layout-final.json) 和 [typecheck-ready.json](../reports/assets/2026-11-23-model-picker-columns/typecheck-ready.json)。

`DRAVION_WORKSPACE_FIXTURE=1 node apps/desktop-client/scripts/smoke-electron.mjs --model-picker` 26 项通过，`--composer-controls` 10 项通过。实际本地供应商 HTTP 夹具覆盖 401／403、目录分页、刷新禁写与恢复；保存后重载、同名不同来源、兼容与不兼容等级、Pi 默认等级、DSH 长名称、WorkBuddy 只读能力及上下文圆环均完成。浅深色 900×640 与 500×640 三列几何与按钮命中通过，常规列宽 48／330／142 像素，窄窗 40／336／108 像素。页面异常零，真实模型调用零，隔离进程与数据已清理。[模型回执](../reports/assets/2026-11-23-model-picker-columns/model-picker-compact/result.json)、[输入框回执](../reports/assets/2026-11-23-model-picker-columns/composer-controls-final/result.json)和[几何记录](../reports/assets/2026-11-23-model-picker-columns/model-picker-compact/model-picker-geometry.json)

整库 `npm run verify` 最终26.356秒退出0，134文件、1,771项通过，3文件与10项跳过。初次整库验证出现一个账号子进程启动等待超时，单独复跑28项通过；并行源码使清单过期后执行 `npm run architecture:snapshot`，最终整库通过。原生旧业务夹具拒绝目录读取后改用已有工作区验收入口，脚本补充入口自校验并等待菜单退出动画结束。三份生产文件 SHA-256 已记录，正式包核验复用同一审查记录。[最终整库回执](../reports/assets/2026-11-23-model-picker-columns/verify-refreshed.json)、[源码审查](../reports/assets/2026-11-23-model-picker-columns/source-review.json)和[交付报告](../reports/2026-11-23-model-picker-columns.md)

正式版本 `20261123220807` 已于 2026 年 11 月 23 日 22 时 33 分安装到 `/Applications/Dravion.app` 并重开，4,186 个构建输入稳定。真实包 26 项模型菜单检查通过，页面异常为零，隔离进程与数据已清理。安装后独立核验 ASAR、构建号、严格签名及三列资源均与候选一致。362 条消息、161 项分工及配置、知识库、附件核对保留，包含品牌色的最终截图已更新至报告。[包内验收](../reports/assets/2026-11-23-model-picker-columns/packaged-model-picker/result.json)、[安装版核验](../reports/assets/2026-11-23-model-picker-columns/installed-proof.json)和[安装回执](../reports/assets/2026-11-23-model-picker-columns/delivery/installation.json)

## 2026-11-23 D 字母精修应用图标交付（R29／R82）

按[本次需求](../requirements.md#refined-app-icon-20261123)使用前一聊天已生成的精修图，更新石墨黑圆角底、银白 D、青蓝上升笔画和右下蓝块。生成原稿实测 1254 × 1254 RGBA，原始字节保存到 `assets/brand/dravion-app-icon-refined-source.png`。用户参考图及 11 月 20 日龙形旧稿均保留，来源见 `docs/source-provenance.md` 本日登记。

继续复用 `scripts/generate-app-icons.py`。alpha 0–8 的背景残留归零、253–255 的实体区域设为不透明，中间值线性适配。输出画布 1024 × 1024，alpha 128 主体边界 `(101, 94, 925, 929)`，主体宽 824 像素、高 835 像素。macOS ICNS、Widget 十份 PNG、Windows PNG／ICO 和品牌 PNG 共 14 份资源沿既有打包路径更新。

系统 `iconutil` 最初对 16／32 像素 ARGB 条目的透明边缘回读产生 63／255 最大可见通道差。脚本为这两项写入正确的预乘 alpha 后，再由系统解码全部十个尺寸，透明度逐像素一致，黑白背景合成通道差均为零。48 像素及更大版本的四条外边全部透明，16–32 像素缩图因 Lanczos 滤波最高有 4／255 外边余量，各尺寸四角均透明。

最终执行 `python3 scripts/generate-app-icons.py --evidence-dir docs/reports/assets/2026-11-23-refined-app-icon`，0.464 秒、退出 0，输出 `outputCount: 14`、`transparentCorners: true`。随后执行 `python3 docs/reports/assets/2026-11-23-refined-app-icon/verify-icons.py`，退出 0，14 份文件哈希、27 张 Pillow 解码图像及十张系统 ICNS 回读通过。命令、版本与结果保存于[验证摘要](../reports/assets/2026-11-23-refined-app-icon/verification-summary.json)、[逐图验证](../reports/assets/2026-11-23-refined-app-icon/validation.json)及[系统回读](../reports/assets/2026-11-23-refined-app-icon/icns-roundtrip.json)。

精修原稿 SHA-256 为 `14c2c93c274c4dc60a2753f6970843efa2dc0c3b2f2a6ce48a2e2563ea7e141e`，交付 ICNS 为 `80b0e4c3af2983f47f3a82b2beb90b3aa96bb3f53c19e39f5127c4e537b25166`。其余输出摘要见[生成清单](../reports/assets/2026-11-23-refined-app-icon/generation.json)。首次沙箱内转换返回 `Invalid Iconset`，同组文件在获准于沙箱外执行后转换成功，[错误原文](../reports/assets/2026-11-23-refined-app-icon/initial-export-failure.txt)保留。

统一构建 0.1.0／20261123191629 已安装并重开，4,160 个源码输入在构建前后一致，严格签名通过。安装版 ICNS 与上述资源摘要一致，362 条消息、161 项分工及配置／知识／附件摘要在安装前后保持一致。[正式包核对](../reports/assets/2026-11-23-message-navigation/installed-proof.json)和[安装回执](../reports/assets/2026-11-23-message-navigation/delivery/installation.json)已保存。

本条交付包含图标资源、系统解码、尺寸预览、macOS 安装和[人可读报告](../reports/2026-11-23-refined-app-icon.md)。Finder／Dock 缓存外观未单独截图，Windows 已完成文件解码，实机外观待对应环境验收。工作区位于 `desktop/scheduler-visuals`，本任务未提交。

## 2026-11-19 续修完成记录：输入框窗口内布局（R82、R18）

用户澄清“整个输入框超出窗口底部”后，独立处理应用内部布局。`ChatView.tsx` 与 `GroupView.tsx` 将输入区加入纵向 flex 流，历史滚动区可收缩；移除悬浮布局的整块末尾占位及多层百分比高度。`terminal.tsx` 观察聊天容器、标题和输入区，按实际剩余空间限制终端，拖动与键盘操作使用同一有效高度。四家官方默认头像保留。

旧签名包 20261119230629 的隔离原生窗口在 1000×640、150% 缩放、终端拉高和多行草稿下复现内部裁切：输入区顶部 −19.33 CSS 像素。新版私人 Bot 同场景为 98.67，员工会话列表展开时为 157.67；输入区及操作行在窗口内，底边位于终端上方。这不是原截图完整状态的还原，不将顶部裁切写成底部现象已复现。旧版失败结果、几何与正常清理记录保存在 [before-native](../reports/assets/2026-11-19-chat-composer-viewport/before-native/result.json)。

定向命令 `timeout -k 5 60 npm test -w @dravion/desktop-client -- test/window-bounds.test.ts test/brand-avatars.test.ts test/character-avatars.test.ts`：3 文件／144 项通过，0.758 秒。桌面类型检查、构建通过；根 `timeout -k 5 60 npm run verify` 退出 0，91 文件／1152 项通过，2 文件／6 项既有跳过，Vitest 15.85 秒。记录见[验证摘要](../reports/assets/2026-11-19-chat-composer-viewport/validation.json)。

正式签名包 `smoke-window-lifecycle.mjs --chat-layout` 验证 24 个几何组合：浅深色 1280×840、1000×640、900×640，私人 Bot／员工会话列表／群聊的终端收起和展开，100%／125%／150% 原生缩放；长草稿和发送按钮可达性另做检查。`--composer-controls` 10 项、`--avatar-greetings` 19 项、`--employee-conversations` 9 项通过（含各 runner 的清理与输入摘要检查）。开发构建 `--mac-features` 20 项通过，覆盖真实 PTY 输入、标签、拖动／键盘高度、重载、会话切换及退出回收。原生截图、几何、各专项完整输出和临时数据清理记录都在[永久证据目录](../reports/assets/2026-11-19-chat-composer-viewport/)。

版本 0.1.0／20261119234315，ASAR SHA-256 `5337c0c8f73907f6f02c59dd67640147c136a899f16709c34c229d9a78df0e1e`，原生宿主 SHA-256 `bea3b2429bd1acb6039780b559d7d8d54d69acc2ca8d175dcbca3d956d866b5b`。21,168 个构建输入前后一致，打包 132.829 秒，严格深度验签通过。[安装记录](../reports/assets/2026-11-19-chat-composer-viewport/installation.json)确认 312 条消息及配置摘要、135 项委派数量一致，0 活动或未确认调用，数据库 ok；已正常启动本机主程序和原生宿主，无调试参数，旧包移入废纸篓，候选副本删除。

系统锁屏导致日常窗口 CUA 检查不可用，隔离签名包通过原生窗口接口及 CDP 验证。没有发起真实模型测试、改写服务端 403 策略或迁移业务数据；未提交、推送、切分支，保留其他已有改动。可读入口为[输入框窗口内布局报告](../reports/2026-11-19-chat-composer-viewport.md)。

## 2026-11-19 完成记录：底部可见范围与官方默认头像（R82）

按用户最新要求取消员工默认 Q 版渲染，复用现有四家官方素材，未自定义的既有员工同步生效。空图片及裁剪元数据不阻止默认投影，显式品牌／自定义选择、上传图片、私人助手球球和实际工作状态保留。删除仅供默认 Q 版使用的 `ProviderMascot.tsx`，更新来源说明及素材摘要。

截图未包含完整原生窗口，隔离旧版长错误详情本身可正常滚动。本轮在旧签名包复现窗口下沿移出屏幕可用区域 120px：窗口 y=524、高=960，屏幕可用底边=1364；新版相同操作后 y=404，底边完整落在 1364。创建、恢复、移动、调整大小与显示器变化共用 `window-bounds.ts`，算法复用本机 OpenMausBot 固定来源。未修改聊天业务或服务端 403 策略。

定向命令 `timeout -k 5 60 npm test -w @dravion/desktop-client -- test/window-bounds.test.ts test/brand-avatars.test.ts test/character-avatars.test.ts`：3 文件／144 项通过，0.815 秒；桌面类型检查与构建通过。根 `timeout -k 5 60 npm run verify` 退出 0，91 文件／1152 项通过、2 文件／6 项跳过，Vitest 15.55 秒。命令与结果见[验证摘要](../reports/assets/2026-11-19-chat-bottom-official-avatars/validation.json)。

正式包三组隔离验收通过。`smoke-window-lifecycle.mjs --bounds` 覆盖当前两块显示器共 4 项；`smoke-electron.mjs --chat-bottom` 在 1280×840、1000×640、800×640 的浅深色检查长诊断展开、最后一条错误、输入框工具行与发送按钮可达性，并验证多行草稿；`--avatar-greetings` 验证四家官方原图、招呼同步、活动状态、失焦、离屏、减少动态及球球回归。真实模型调用为 0，页面异常为 0，所有测试进程及临时业务数据清理完毕。各项截图和原始记录位于[永久证据目录](../reports/assets/2026-11-19-chat-bottom-official-avatars/)。

版本 0.1.0／20261119230629，ASAR SHA-256 `1a65b2b327cd497e5ec80cd78f3bb143493208698e1a927580fc4a4f76def00b`，原生宿主 SHA-256 `266c01420271b4d256c29af16c291b0a6f3bfb7ddc32c9147d4e6b1ad711bce5`，严格深度验签通过。构建前后 21,168 个源码输入相同；第一次包装脚本因将 942 项新输出计入源码而拒绝结束，精确核对只存在该输出目录新增后移至 `.build/`，重新全量核对，无源码例外。原始与恢复快照、恢复脚本和签名记录均保留。

已安全替换 `/Applications/Dravion.app`，312 条消息完整摘要、配置摘要及 135 项委派数量前后一致，数据库 quick_check 为 ok，无活动或未确认调用。旧版正常退出并移入废纸篓，新主程序和原生宿主正常启动，无调试参数；已删除测试候选副本。证据见[安装记录](../reports/assets/2026-11-19-chat-bottom-official-avatars/installation.json)，人可读入口为[交付报告](../reports/2026-11-19-chat-bottom-official-avatars.md)。保留原分支和全部其他已有工作，未提交、推送或迁移正式数据。

## 2026-11-10 完成记录：OpenManus 全量回归遗留

本次继续任务完成 R23／R29、R68／R78／R80 的验证遗留。五个测试夹具修正等待与清理：步骤重试、协作链及会话恢复按实际阶段等待，悬停按实际展开状态等待，重启失败后的清理保留原始异常；生产代码和原行为断言保持。R81 的四项既有失败由并行工作修正，本轮核对并纳入集成回归，不重复计作本轮生产实现。

最终 swift build --build-tests 退出 0，3.703 秒；定向 61 项／7 组通过，10.231 秒；未经筛选的 swift test --skip-build 完整 878 项／102 组通过，38.697 秒。RelayCore 742 项、RelaySession 108 项、WorkBuddyBridge 22 项、RelayBrowser 6 项；718 个 Swift／清单输入在构建及验证期间不变，所有测试进程组硬限 60 秒。

本轮 npm run verify 退出 0，17.010 秒，边界、来源、类型及 29 文件／248 项测试通过。早期的等待失败与一次测试清理崩溃均保留，未删除测试、拆分全量或全局串行；用例、准确命令、每次结果与源码摘要见 [完整验证记录](../reports/assets/2026-11-10-openmanus-regression-completion/validation.md)。

当前安装包由并行 R81 工作更新为 1.1.0／20261110180240；本轮只读核对严格深度验签通过，并确认包含 RelayFileLock 初始化与析构符号。主程序 SHA-256 为 05270854a9edf2e54e762be64dd05221301804d8f0129d816734af88b9cc4298，与 R81 安装记录一致。本轮只修改测试，不重复安装、不接管 R81 的真实模型验收。

用户入口为 [完成报告](../reports/2026-11-10-openmanus-regression-completion.md)。归档时并行 R81 的后续源码变化单列在 [归档源码核对](../reports/assets/2026-11-10-openmanus-regression-completion/delivery-source-check.json)，不在本次通过快照内；本轮五个测试文件保持一致。以下同日记录保留各自当时状态，旧报告与证据未改写，不提升其他 D 阶段状态。

## 2026-11-10 续验记录：来源阻断与文件锁生命周期（R23／R29）

OpenManus 实施后的两项遗留已继续处理。用户允许关闭研究预览后，将完整 OpenMausBot 仓库原子移动到 /Users/dragonfly/codeproject/OpenMausBot；90,456 个目录项元数据及许可摘要在移动前后相同，原 12 个进程正常退出。完整 npm run verify 退出 0，24.399 秒，边界、来源、类型检查及 29 文件／248 项测试通过；未放宽检查器或新增商业授权。

定位到 WorkforceDatabase 抢锁失败后的重复 close：旧版 LLDB 在失败初始化的析构入口读到 lock = 7，F_GETFD = -1。统一使用 RelayFileLock，只有成功加锁后才建立描述符所有权；协作数据库、知识库和媒体缓存复用，保留原错误与媒体 O_NOFOLLOW，增加 O_CLOEXEC。新析构入口读到 descriptor = 3，F_GETFD = 1。调试在断点退出，不计作测试通过；最初压力测试旧版也通过，未把它写成稳定复现。

swift build --build-tests 退出 0，4.062 秒；713 个登记输入构建前后相同。51 项文件锁／存储回归和 201 项原并发组合通过，分别 7.749、13.946 秒；后者命令与历史崩溃完全相同。全量原生 849 项中 5 项失败，6 条断言，36.089 秒：步骤重试等待用例复验 3.104 秒通过，R81 另外 4 项复验仍失败。所有测试进程组硬限 60 秒；全量没有再次出现描述符崩溃，但不宣称全量通过。

精确命令、用例、失败诊断、两处局部编译修正、源码和迁移摘要见 [验证记录](../reports/assets/2026-11-10-openmanus-verification-followup/validation.md)，用户入口为 [续验报告](../reports/2026-11-10-openmanus-verification-followup.md)。本轮未打包安装；正式 1.1.0／20261110162856 保持原摘要，不含本轮锁修复。其他会话继续开发 R81，后续变化单列，不算本轮交付；保留分支和已有改动，未提交或推送，不提升其他 D 阶段状态。

## 2026-11-10 完成记录：步骤摘要与一次性纠偏（R68／R78／R80／ADR-060）

按用户确认的 OpenManus 机制方案，Scheduler／WorkforceHost 的既有调用带入五字段步骤摘要，上限 500 估算 tokens，稳定背景继续去重。连续三次完整结果重复且无新证据时，只在已有下一次调用附一次纠偏，原 run／assignment 持久保存消费，暂停、重启、协作分支不重置额度；权限、预算、模型时段及未知结果保护保持。工具错误区分参数、权限和未知结果，网关长输出先判错再截断，回读保留原截断说明。

最终原生定向 47 项／8 组通过，进程 11.674 秒；回归 171 项／11 组通过，13.837 秒。网关 27 项、根单测 248 项通过，类型检查通过；每个测试进程组硬限 60 秒。完整 npm run verify 被已有 third_party/openmausbot 未登记来源阻断；较大原生并发组合曾在快照管道抛 Bad file descriptor，未修复或声明原生全量通过。完整命令、用例、失败原文及修正见 [验证记录](../reports/assets/2026-11-10-openmanus-step-guidance/validation.md)。

真实 Codex CLI 对照使用 gpt-6-astra／max，两组各两次调用且文件问答验收均通过。有步骤组发送提示估算比无步骤组多 466 tokens；真实用量完整，但固定顺序与缓存差异不能证明总体节省。详见 [原始对照](../reports/assets/2026-11-10-openmanus-step-guidance/benchmark.json)。

Release 1.1.0／20261110162856 打包 212.618 秒通过并已安装，1,038 个登记输入安装前不变；发行与安装主程序 SHA-256 为 75448fe0c5335163c75fe02924264b32560fff856f25dc9902a1b8419f20e459，严格验签通过。原生浅色 1240×820、深色 1020×700 九项检查通过，浅色两次恢复仅第二次调用附纠偏，两组协作与后续消息顺序完成；夹具和工具重开边界均记录在验证原文。

旧 PID 201 正常退出并保留回退包，新 PID 86032 已启动。替换前后 164 条消息、47 项委派、29 项任务、23 份输入历史及状态配置内容摘要一致，员工仅 memoryImport 字段摘要变化。全部 QA 退出，未发送正式测试消息或复制用户数据作为证据。人可读入口为 [交付报告](../reports/2026-11-10-openmanus-step-guidance.md)；保留已有工作，未提交或推送，不扩大 D 整体状态。

## 2026-11-10 完成记录：会话 route、员工全局暂停与队列（R80／ADR-058）

普通会话通过逐调用授权的 route 持久分工；负责人释放项目后执行协作者，原线程只汇总一次，后续消息按原顺序等待。员工 paused 为全局实时状态，取消该员工的聊天和项目调用，保留其他员工可独立执行的步骤；未确认结束不重放。输入框上方展示原消息队列，空输入暂停、有内容发送，只有尚未开始的消息可移除。

本次续接在实际窗口发现协作回复沿用当前员工姓名，改为逐条依据 message.authorID 解析姓名，既有会话切换测试仅适配构造参数。来源沿用已登记 Relay 组件，未新增依赖；[续接差异](../reports/assets/2026-11-10-conversation-routing-queue/continuation-author-fix.diff) 和 [源码摘要](../reports/assets/2026-11-10-conversation-routing-queue/source-sha256.json) 已保存。

最终 swift build --build-tests 退出 0，5.830 秒；定向 110 项（界面 15、核心 95）通过，14.450 秒。另有前一轮调度 20 项通过，10.322 秒，此后未修改调度代码；合计相关验证 130 项。根 npm run verify 退出 0，边界、许可、类型检查及 29 文件／242 项通过，17.430 秒。测试进程组硬限 60 秒，原生全量未重跑；完整命令、用例与输出见 [验证原文](../reports/assets/2026-11-10-conversation-routing-queue/validation.md)。

Release 1.1.0／20261110145137 打包通过，212.322 秒，909 个登记输入在打包和安装检查时不变。发行与安装 Relay SHA-256 均为 38b251c8e24fbc13dfcf8241657c2eac01984a8b22383c12b0c6be6e7975c9f4，严格深度验签通过；两个重签名 QA 与发行包的 __TEXT,__text 摘要一致。旧 PID 98978 正常退出并保留回退包，新版 PID 201 已启动，见 [安装记录](../reports/assets/2026-11-10-conversation-routing-queue/installation.json)。

macOS 27.2／Xcode 27.2 下，浅色 1240×820、深色 1020×700 原生窗口完成 15 项操作检查，正式安装后另有 4 项控件检查。两组隔离执行均验证原请求暂停后 attempts=2、唯一协作者与汇总、汇总回原 thread、后续消息顺序执行及最终全部 idle；姓名由实际窗口 AX 与截图证明，未发送真实模型协作请求。截图工具 -3811、测试辅助 AX 限制和落盘观察时序均在验证原文说明。

替换前后 164 条消息、47 项委派、29 项任务内容与 23 份输入历史内容摘要保持。启动后 connections 和 employee 档案摘要变化，缺少旧字段级基线，未宣称所有设置相同；旧版退出时输入历史字节摘要已变化，内容基线取自退出后、替换前，见 [数据比较](../reports/assets/2026-11-10-conversation-routing-queue/data-comparison.json)。QA 全部退出，无本轮调试浏览器，未复制正式聊天、数据库或记忆正文作为证据。

用户入口为 [交付报告](../reports/2026-11-10-conversation-routing-queue.md)。保留原分支和已有工作，未提交、推送或创建工作树；本条只完成 R80，不提升 D 阶段其他能力的状态。

## 2026-11-10 排查记录：配置警告与自然语言跨员工协作（R61／R26）

用户询问 Codex 未知配置警告与“跟 DeepSeek 一起执行”未派发的原因。只读核对本机实际执行器 `0.167.0-alpha.3.2`，严格配置诊断指向全局 `config.toml:3:1` 的 `disable_response_storage`；进度中两条相同警告尚未合并。10:54:34 私聊记录为 `asTask=false`／`directExecution=true`，11:17 核对仅 Codex 一个关联调用、DeepSeek 启用且消息后新增委派为 0。

源码确认普通私聊按显式 @ 路由、无 @ 交给当前员工；Codex 原生子 agent 与 Dravion 员工调度没有跨执行器桥接，能力目录只提供 list／describe。既有“作为任务”才能进入正式派发路径。自然语言当前会话协作是尚未实现的功能缺口，本记录不标记为修复完成。证据与限制见 [排查报告](../reports/2026-11-10-codex-delegation-diagnosis.md) 及 [诊断摘要](../reports/assets/2026-11-10-codex-delegation-diagnosis/diagnostic.json)。未修改配置、发送员工消息、重启应用或改产品源码。

## 2026-11-10 完成记录：工程师会话切换空白修复（R63／R65／R66）

正式应用与纯合成夹具均复现：从短／空会话切到长用户消息、短系统回复混排的历史，标题与滚动条更新但消息区空白，滚动后出现。原 `LazyVStack` 未测量行的估算使内容高度达到 18,116 点、视口偏移 17,540 点；八次自动切换中的四次长会话检查失败，见 [原失败记录](../reports/assets/2026-11-10-session-switch-render/regression-before.txt)。

`WorkbenchPeople.swift` 新增 `RelayDirectMessageList`，进入会话时先测量最近 20 条，早期历史继续懒加载；初始分界固定，后续回复留在实际布局部分。私聊每轮只读取一次消息，继续复用原消息行、草稿与 `RelayFollowBottom`。共享滚动文件与开工备份字节一致，首次强制滚动、改锚点等无效实验已撤销；未新增延时刷新、第二份消息或依赖。

`swift build --build-tests` 通过；过滤器 `RelayConversationSwitchTests|RelayFollowBottomTests|RelaySessionNavigationTests|RelayNavigationHistoryTests|RelayMessageDocumentTests|RelayInputHistoryKeysTests` 最终 24 项／6 组通过，测试进程耗时 7.001 秒。新增 `switchingFromEmptyAndShortConversationsDisplaysHistoryWithoutScrolling` 的 906×744 浅色、686×624 深色参数用例及 `appendedAndGrowingRepliesFollowWhileReadingOldHistoryStaysPut`，覆盖切换、追加、同条流式增长及历史阅读位置。测试等原生首帧后 200ms 再检查，不主动布局或滚动触发切换显示。完整用例与命令见 [测试原文](../reports/assets/2026-11-10-session-switch-render/targeted-results.txt) 和 [执行摘要](../reports/assets/2026-11-10-session-switch-render/targeted-result.json)。

根 `npm run verify` 退出 0，边界、许可、类型检查和 29 文件／242 项测试通过，17.459 秒，见 [仓库原文](../reports/assets/2026-11-10-session-switch-render/repository-results.txt)。两组测试进程硬限均为 60 秒；原生全量未重跑，不消除既有全量时序问题。

`python3 Scripts/bundle.py` 210.744 秒退出 0，Release 1.1.0／20261110095658，Relay SHA-256 `220b5a61a6afaab371e00f62e35d10493c8dee06857b1014e19066c6867a27e9`。669 个登记输入在构建和交付检查时不变，发行与安装主程序一致、严格深度验签通过。QA 重签名副本与发行 `__TEXT,__text` 摘要均为 `ed94415b3f5d490f8fe867e1496cf48e4a29bc1671ad5c3bd065ae3d1a8889fc`，见 [构建](../reports/assets/2026-11-10-session-switch-render/build-result.json)、[交付输入](../reports/assets/2026-11-10-session-switch-render/delivery-input-check.json) 与 [候选包](../reports/assets/2026-11-10-session-switch-render/candidate.json)。

浅色 1240×820、深色 1020×700 原生窗口各实点 Codex、WorkBuddy、Claude、Codex，并从空 DeepSeek 切回 Codex；十项消息可见检查通过，Claude 草稿往返及深色重启恢复。正式安装后再次点击 DeepSeek、Codex、WorkBuddy、Codex，未动消息滚轮即可显示。截图只使用合成夹具，正式数据仅记录角色与控件计数，见 [隔离操作记录](../reports/assets/2026-11-10-session-switch-render/ui-checks.json)、[正式操作记录](../reports/assets/2026-11-10-session-switch-render/installed-ui-checks.json) 和 [报告截图](../reports/2026-11-10-session-switch-render.md)。实测 macOS 27.2／Xcode 27.2，没有 macOS 14／15 实机结果。

更新前无执行、排队或未确认调用，旧 build 20261110085730 正常退出并保留回退包。新版 PID 98978 已启动，QA 全部退出，无本轮调试浏览器。安装前后 158 条消息与 44 项委派完整摘要、29 项任务数量及状态一致；八组设置摘要一致，员工设置已通过仅重排星期集合还原原摘要。任务快照及模型时段摘要不同，缺少逐字段基线，未宣称全部内容完全一致，也未写回配置。见 [安装记录](../reports/assets/2026-11-10-session-switch-render/installation.json)、[数据核对](../reports/assets/2026-11-10-session-switch-render/data-comparison.json)、[星期集合核对](../reports/assets/2026-11-10-session-switch-render/weekday-order-check.json) 和 [清理](../reports/assets/2026-11-10-session-switch-render/qa-cleanup.json)。

交付入口为 [人可读报告](../reports/2026-11-10-session-switch-render.md)，完整过程见 [验证记录](../reports/assets/2026-11-10-session-switch-render/validation.md)。保留原分支及其他已有工作，未提交、推送或新建工作树，不扩大 D 整体完成状态。

## 2026-11-10 完成记录：项目状态精简与图片悬浮（R65／R66／R70／ADR-057）

项目状态去掉内容大标题、路径与任务总数，任务切换移到顶部紧凑菜单。图片由唯一的 `RelayArtifactPreviewState` 投影到根级居中遮罩层，不占右栏，不关闭底层网页；背景禁用并从辅助功能树隐藏。图表、差异与网页继续原侧栏，缩放、切图和外部打开复用既有查看器。

最终 `swift build --build-tests` 退出 0（17.018 秒）；定向过滤器 `RelayArtifactPreviewTests|RelayNavigationHistoryTests|KnowledgeNavTests|RelaySessionNavigationTests|RelaySessionListTests|RelaySessionSelectionTests|RelayInputHistoryKeysTests|RelayTerminalTests|RelayTurnPresentationTests` 共 37 项通过（界面 28、核心 9），7.196 秒。根 `npm run verify` 退出 0，29 文件／242 项，22.857 秒。测试进程组硬限 60 秒，未运行原生全量；完整用例见 [定向原文](../reports/assets/2026-11-10-image-overlay/targeted-output.txt)、[仓库原文](../reports/assets/2026-11-10-image-overlay/repository-output.txt) 与 [验证记录](../reports/assets/2026-11-10-image-overlay/validation.md)。

最终 Release 1.1.0／20261110085730 打包通过（211.106 秒），严格深度验签成功，Relay SHA-256 `9f9b5e76e3fa385fc8cffb4f43f75e9d1f2f3912bcce44f6d1abd78de0c8e8e2`。817 个登记输入从构建到安装全部一致，QA 与发行包的 38 个文件内 Mach-O 节相同，见 [输入核对](../reports/assets/2026-11-10-image-overlay/build-input-check.json)、[节摘要](../reports/assets/2026-11-10-image-overlay/qa-section-sha256.json) 与 [构建结果](../reports/assets/2026-11-10-image-overlay/bundle-result.json)。

原生浅色 1240×820、深色 1020×700 验收覆盖居中遮罩、图片不占右栏、键盘左右切图及边界、125% 缩放、适应窗口、Esc／按钮／背景关闭、Bot 草稿与私聊详情保留、图表侧栏、项目状态布局和菜单。首次蓝色焦点外框已修正并重打包；菜单 AX 点击曾超时，结束该隔离实例后，真实坐标点击复核通过。没有宣称实时网页、外部预览应用及复杂多层弹窗现场通过。

正式应用正常退出并更新后，29 项任务、44 项委派、158 条消息、7 位员工、6 个连接和全部登记内容及设置摘要一致。安装器未写用户数据目录，正式正文未存入证据。QA PID 31232、43040 正常退出，37845 因工具超时结束，全部确认不再运行；没有启动调试浏览器。详见 [安装记录](../reports/assets/2026-11-10-image-overlay/installation.json)、[清理记录](../reports/assets/2026-11-10-image-overlay/qa-cleanup.json) 和 [人可读报告](../reports/2026-11-10-image-overlay.md)。保留原分支及既有改动，未提交或推送，不扩大 D 整体完成状态。

## 2026-11-10 完成记录：统一工作台层级与导航历史（R65／R66／ADR-057）

外层会话入口并入工作台；同一侧栏分会话与项目，项目展开任务群聊，保留统一搜索、历史、置顶、空项目和原项目操作。执行图谱与控制留在“项目状态”，与群聊共用侧栏及选择。Logo 移到 Dravion BOT 前，顶部增加后退／前进及其右侧的侧栏开关。历史记录实际目的地，容量 100，回放不新增条目，新访问截断前进分支；初次恢复会话不记录空白页面。

最终 `swift build --build-tests` 通过（7.476 秒）；联合定向 `RelayNavigationHistoryTests|KnowledgeNavTests|RelaySessionNavigationTests|RelaySessionListTests|RelaySessionSelectionTests|RelayInputHistoryKeysTests|RelayTerminalTests|RelayTurnPresentationTests` 共 34 项通过（界面 25、核心 9），6.778 秒。`npm run verify` 完整通过，29 文件／242 项，23.984 秒。逐项用例和原始输出见 [定向原文](../reports/assets/2026-11-10-workspace-navigation/targeted-output.txt) 与 [仓库原文](../reports/assets/2026-11-10-workspace-navigation/repository-output.txt)；测试进程组硬限 60 秒，未重跑原生全量。

首轮及启动边界修正后的重测各出现一次 `ctrlCResizeAndTabSwitchKeepTheInteractiveShell` 时序失败，中间原样复跑通过。根因是仅等待重定向文件存在，未等尺寸写入及前台进程交接；现有测试改为读取尺寸内容并检查前台进程组，Ctrl+C 后等 shell 重新拥有前台再发送命令。终端产品代码未改，最终重编译后联合测试通过。两次失败原文随报告永久保留。

最终 Release 1.1.0／20261110005526 打包成功（193.578 秒），严格深度验签通过，主程序 SHA-256 `cc33163c84ddd08e3139c67952596ffe29b33f53f6c571a4942b7e13ecb5e14b`。817 个登记输入中仅终端测试在 Release 构建期间更新，其他 816 个及发行运行源码、资源未变；最终测试已重新编译。QA 改 bundle ID 后重签名，38 个文件内 Mach-O 节与发行包一致。证据见 [构建输入核对](../reports/assets/2026-11-10-workspace-navigation/build-input-check.json)、[节摘要](../reports/assets/2026-11-10-workspace-navigation/qa-section-sha256.json) 与 [候选包](../reports/assets/2026-11-10-workspace-navigation/candidate.json)。

原生实点验收浅色 1240×820、深色 1020×700：群聊／状态往返、跨员工页及私聊前后导航、初始及终点禁用、分支截断、群聊／私聊草稿恢复、搜索、折叠、项目菜单及空项目通过。终端 PID 43473 在换页后不变，退出 QA 后消失；QA PID 22519／42467／45011 已结束，没有启动浏览器。截图、AX、图像清单和清理记录在 [报告证据目录](../reports/assets/2026-11-10-workspace-navigation/)。

正式更新前有一条 queued／idle 委派，最初检查停止；确认无执行中或未确认调用，检查正常退出及恢复源码后允许保留持久队列更新。安装后 29 项任务、44 项委派、157 条消息、7 位员工、6 个连接全部保持，任务、消息、委派完整对象、设置与连接逐字段摘要一致。没有写用户数据目录；旧包保留，新包已启动。见 [安装记录](../reports/assets/2026-11-10-workspace-navigation/installation.json)。

人可读交付见 [工作台导航报告](../reports/2026-11-10-workspace-navigation.md)。来源复用已登记，无新增依赖。保留 desktop/scheduler-visuals 与全部已有改动，未提交、推送或新建工作树，不扩大其他 D 阶段的完成声明。

## 2026-11-09 完成记录：工作头像与 Codex 工具过程（R53／R71／R78）

续接两条既有聊天的最后追加项。员工头像由 `RelayWorkingEmployees.roleIDs` 统一投影实际宿主调用和调度中的任务调用，第二席位归一到原员工；暂停、排队、未确认、孤立恢复记录排除。共用头像增加 2.4 秒旋转高光和轻呼吸光晕，最多 30 帧／秒；离屏、失活、减少动态效果及减少透明度沿用统一门控。修正前序侧栏半成品引用不存在的 `employeeID`，从唯一 `selection` 取私聊员工，视觉及 AX 共用结果。

Codex 工具过程使用原生调用 ID 合并开始、增量、结束和重放，迟到开始不回退完成；同命令不同 ID 保留。命令、读文件、搜索、网页、工具发现、图片、计划和压缩来自真实协议字段，详情展示输入输出、退出码及耗时，失败与缺少结束回执保持明确状态，长记录明确截断。公开过程说明和最终回答按身份分开，结束自动折叠。没有增加模型路由器、监督调用或第二套队列，旧版丢弃的详情不能恢复。

Swift debug 构建已通过；最终联合 `swift test --skip-build --filter 'WorkingEmployeesTests|RelaySessionListTests|RelaySessionNavigationTests|ToolActivityTests|WorkforceProgressTests|WorkforceActivityTests|TurnChangesTests|RelayCodexTests|CodexCLITests|RelayTurnPresentationTests|RelayFollowBottomTests|RelayTerminalTests'` 退出 0，用时 35.066 秒，60 秒进程组硬限未触发。界面产品 16 项、核心产品 81 项，共 97 项通过。完整名称、输出见 [逐项原文](../reports/assets/2026-11-09-employee-working-glow/targeted-results.txt) 和 [命令结果](../reports/assets/2026-11-09-employee-working-glow/targeted-result.json)。

新增头像用例为 `chatRequiresBothLiveWorkerAndUnfinishedCall`、`taskExcludesQueuedPausedUnconfirmedAndRecoveredCalls`、`employeeStaysWorkingUntilLastSeatFinishesAcrossChatAndTask`。工具回归包括 `aNativeCallOwnsOneRowAcrossInterleavingUpdatesAndReplays`、`identicalCommandsWithDifferentIDsAndUnkeyedCallsAreNotDropped`、`commentaryDeltasAndFinalSnapshotsStayCompleteAndAppearOnce`、`webToolDiscoveryAndImagesUseActualPayloads`、`plansAndCompactionAreUpdatedByIdentity`、`boundedDetailIsExplicitAndOldRecordsStillDecode`、`dynamicFailureAndMissingToolCompletionAreNotSuccess`，其余用例在逐项原文中保留。

根 `npm run verify` 两次均在 60 秒整体硬限被停止；边界、许可、类型检查已通过，测试停在 Temporal 测试服务准备，单独 `TestWorkflowEnvironment.createTimeSkipping()` 35 秒也未完成。没有将原因推定为网络或信号问题。排除 `automation-workflow.test.ts`、`task-workflow.test.ts`、`child-tasks.test.ts`、`workforce-workflows.test.ts` 四个依赖服务的套件后，25 文件／205 项通过，2.161 秒。见 [根验证输出](../reports/assets/2026-11-09-employee-working-glow/repository-output.txt)、[两次超时之一](../reports/assets/2026-11-09-employee-working-glow/first-repository-result.json)、[最终超时](../reports/assets/2026-11-09-employee-working-glow/repository-result.json) 和 [独立测试](../reports/assets/2026-11-09-employee-working-glow/repository-without-temporal.json)。本轮未重跑原生全量，不写完整验证通过。

`python3 Scripts/bundle.py` 207.595 秒退出 0，Release 1.1.0／20261109231233，主程序 SHA-256 `bff6a45fe73f5135a38e42277d2c03b96e7ce8e7950cd25d2fa946bdc9d25eec`，严格深度验签通过，保留既有编译及模拟器版本警告。29 项登记文件在最终构建与安装前一致，后续只补文档与证据；JolyUI MIT 许可及 NOTICE 与归档源字节一致。QA 仅改 bundle ID 后重签名，38 个文件内 Mach-O 节与发行包一致；去签名后整个文件摘要仍不同，不宣称整包字节相等，见 [最终核对](../reports/assets/2026-11-09-employee-working-glow/delivery-verification.json) 与 [节摘要](../reports/assets/2026-11-09-employee-working-glow/qa-section-sha256.json)。

最终发行包派生的浅深色原生窗口已实点检查命令输入输出、工具发现、图片右侧预览、完成折叠及单份回答。真实宿主搭配受隔离数据与 `/usr/bin/false` 双重限制的本地执行器，不发真实模型请求。浅色保持会话页释放调用后头像原地熄灭；深色已挂载私聊页面发起后立即亮起，两张连续帧的同一头像高光位置不同。浅色近邻帧无可辨位移，不作为时序证明；八张固定 phase 图仅证明外观及辅助功能。最后深色结束观察在 Bot 页面，已更正 bot-postprivate 文件名，不记为私聊同页结束验证。所有 JPEG 编码截图解码像素不变地转为 PNG，完整清单在两个报告证据目录。

正式应用空闲、0 未确认后正常退出，保留旧版 20261109212752 回退包，替换并启动新包；窗口显示 0 执行／0 排队。29 项任务、43 项委派、155 条消息、7 位员工、6 个连接以及登记关键配置一致，任务及消息正文摘要一致。完整连接对象摘要变化使安装脚本在成功启动后的全字段断言退出 1；没有其余字段逐项基线，不能精确归因，也未改写数据消除差异。证据见 [安装原始结果](../reports/assets/2026-11-09-employee-working-glow/installation.json) 与最终核对；所有 QA 已退出，正式应用保持运行。

人可读入口为 [员工工作光效报告](../reports/2026-11-09-employee-working-glow.md) 和 [Codex 工具过程报告](../reports/2026-11-09-codex-activity.md)。两套源码补丁、哈希、截图、测试原文及可复跑脚本永久保存；临时日志与回退包位于 `/tmp/dravion-two-task-final-20261109/`，随系统清理。素材依据为同日 Border 分类 77 个示例中的 Liquid Metal Button／3,519 收藏，非全站排名。保留 desktop/scheduler-visuals 和已有改动，未提交、推送或新建工作树，不扩张其他阶段验收结论。

## 2026-11-09 完成记录：纯图标侧栏与悬浮反馈（R65／ADR-051）

按用户最新要求取消同日添加的常驻中文标签。52pt 导航栏使用 36pt 方形按钮和 19pt 图标，主入口间距 6pt；当前 9 个直接入口完整显示，后台工作、收件箱固定收进“更多”，设置与本机工作空间固定底部。完整悬停及无障碍名称保留，原导航顺序、唯一入口和 12 项收纳门槛保持。

悬浮采用中性高亮与 1.06 倍图标缩放，名称停留 350 毫秒后在 180 毫秒内淡入、向右移动 4pt，最终距按钮右边缘 12pt。减少动态效果时取消缩放与位移；移开、点击、菜单开始、禁用、窗口失活和离屏取消提示。图标 label 内持有局部指针状态，提示单独管理计时资格，避免 Menu 外层缩放或动态环境值破坏原生菜单跟踪。选中标记不缩放，滚动容器允许名称向右延伸。

`swift build --build-tests` 27.581 秒退出 0；`swift test --skip-build --filter 'KnowledgeNavTests|RelaySessionNavigationTests'` 4.400 秒退出 0，7 项通过，测试进程组 60 秒硬上限未触发。用例为 `settingsKeepTheirPagesWithoutDuplicatingApplications`、`primaryEntriesFollowTheApprovedRailOrder`、`fixedOverflowDoesNotCountTowardTheTwelveEntryThreshold`、`everyCanonicalDestinationHasExactlyOneNavigationEntry`、`categoriesKeepIndependentSearchSelectionAndScroll`、`externalJumpsRevealHistoryEvenWhenItWasAlreadySelected` 和 `pinsAndOpenedChatsSurviveRestartWithoutPersistingConversationData`，见 [原始结果](../reports/assets/2026-11-09-sidebar-icon-hover/delivery-navigation-tests-results.txt)。根 `npm run verify` 18.014 秒退出 0，边界、许可、类型及 28 文件／231 项测试通过。没有重跑原生全量，既有时序问题不记为解决。

`python3 Scripts/bundle.py` 208.652 秒退出 0，1.1.0／20261109194203 已安装。正式主程序 SHA-256 为 `6572150d364a9102188157bf59a4e15cc3eee3e1cca1316a0a9c99af2b6241b0`，严格深度验签通过。浅深色 QA 与发行程序移除签名后的 SHA-256 均为 `6e3606206f7a2be301ee395782ebfe79bb096d0d7369fe03b15c5c9a1ce7e2f4`；最终构建期间 829 个登记输入一致，三个导航文件到安装后仍一致。构建后的两个聊天滚动文件改动由其他工作流继续，保留在工作区，未计入本轮固定包，见 [源码核对](../reports/assets/2026-11-09-sidebar-icon-hover/delivery-workspace-audit.json)。

最终浅深色 1020×700 点原生窗口实点验证“更多”菜单、后台工作与收件箱跳转、员工入口切换，以及内容侧栏收起／恢复。六张原生 JPEG 与转换后的 PNG 解码像素一致；另有六张生产组件固定状态图覆盖浅深色 resting／hover／reduced。工具禁止读取 Codex 本体且没有独立 hover 操作，因此没有逐帧复刻或自动化实测真实悬浮时序；静态图仅证明外观与布局。中间两版菜单失败和修正保留在 [验证记录](../reports/assets/2026-11-09-sidebar-icon-hover/verification-notes.md)，最终证据以 delivery 前缀为准。

安装前确认空闲，正常退出后保留旧版 20261109172244 回退包再替换，正式应用已启动并显示 0 执行／0 排队。150 条消息、41 项委派、29 项任务及内容摘要一致；员工、连接、路由、模型策略、项目、分组六组设置规范化摘要与逐字段摘要一致，只将 weekdays 集合排序。未改写配置或发送模型消息；所有本轮 QA 已退出，没有本轮调试浏览器或终端 GUI 会话。

人可读入口为 [纯图标与悬浮反馈报告](../reports/2026-11-09-sidebar-icon-hover.md)。[安装](../reports/assets/2026-11-09-sidebar-icon-hover/delivery-installation.json)、[数据保留](../reports/assets/2026-11-09-sidebar-icon-hover/delivery-data-preservation.json)、[运行状态](../reports/assets/2026-11-09-sidebar-icon-hover/delivery-runtime.json)、[图像清单](../reports/assets/2026-11-09-sidebar-icon-hover/delivery-image-manifest.json) 和 [本轮源码补丁](../reports/assets/2026-11-09-sidebar-icon-hover/navigation-changes.patch) 均永久保存。中间产物与回退包随构建目录清理；未提交、推送或切分支，不扩大其他 D 项目的验收结论。

## 2026-11-09 完成记录：中文导航、指定收纳与榜单恢复（R65／R33／R79）

按最新要求为图标增加 9pt 中文短名称，主按钮统一 44pt，当前 9 个直接入口与“更多”在 1020×700 点窗口完整显示，设置／本机固定底部。后台工作、收件箱固定收纳，其他入口独立计算 12 项门槛，达到时保留前 8 项；分区与顺序由唯一列表推导。“更多”使用按钮菜单保持图标上、文字下，无障碍入口唯一，两个菜单项目实际打开既有页面。

GitHub 两榜上限为 50。临时 HTTP／网络失败最多 3 次、每次 15 秒、等待 1／2 秒，失败保留旧数据和各自真实成功日期。空快照、错误或跨日数据重新打开页面可恢复，自动尝试间隔至少 60 秒。页内切换不取消页面抓取，项目用途原文、完整说明及文档入口可用。只读联网用例 4.827 秒退出 0；最终 QA 和正式应用均取得今日 9 项、总星 50 项、无错误，第 50 项 `github/gitignore` 可见，日榜数量限制明确展示。

最终 `swift build --build-tests` 12.841 秒退出 0；定向 `GitHubRankingTests|KnowledgeNavTests|RelayTerminalTests` 实际通过 24 项，2 项联网条件跳过，6.008 秒、测试进程组硬超时 60 秒。根 `npm run verify` 16.486 秒退出 0，28 文件／231 项通过；没有重跑原生全量，既有时序问题不记为解决。新增恢复用例为 `persistedEmptyListRetriesOnReopenAndStopsAfterRecovery`、`reopenRefreshUsesEachListsSuccessDayAndKeepsRecentAttemptsThrottled`；收纳阈值用例为 `fixedOverflowDoesNotCountTowardTheTwelveEntryThreshold`，完整名称见永久测试原文。

`python3 Scripts/bundle.py` 201.640 秒退出 0，1.1.0／20261109172244 已安装。发行和安装 Relay SHA-256 均为 `7a3c2d7b542df2a7da52f162b20202ac4317f9fb21b07f1803ef842ed92fd22b`，严格深度验签通过，737 个登记输入在构建及安装期间不变。浅深色 QA 与发行主程序移除签名后的摘要均为 `e657dc5e771643bf00b712d81cd16611062ca01c02c5301f339d4c641b55d4f4`。最终真实 PTY 写读中文文件，收起及换页后 PID 15894、草稿和目录保留；两种外观的 QA 正常退出，所属 shell 均清理。

替换前确认无活动或未确认调用，旧应用正常退出后保留回退包再替换，正式应用已回到助手页。148 条消息、40 项委派、29 项任务及状态保持，路由／项目／分组摘要相同；员工设置差异已证明仅为星期集合保存顺序。连接和模型时段的原始摘要不一致，安装前仅留摘要，未取得完整逐字段一致性证明，不能宣称六组设置全等；没有为通过摘要检查而修改配置。具体边界见数据核对记录。

人可读入口为 [导航与榜单修复报告](../reports/2026-11-09-navigation-github-fix.md)。完整命令、用例、截图性质、失败修正与数据核对限制见 [最终验证记录](../reports/assets/2026-11-09-navigation-github-fix/completion-validation.md)，[测试原文](../reports/assets/2026-11-09-navigation-github-fix/completion-test-results.txt)、[构建](../reports/assets/2026-11-09-navigation-github-fix/completion-build.json)、[安装](../reports/assets/2026-11-09-navigation-github-fix/completion-installation.json)、[数据核对](../reports/assets/2026-11-09-navigation-github-fix/completion-data-preservation.json) 均永久保存。本轮未提交、推送或切分支，不扩张其他 D 项目的验收结论。

## 2026-11-09 完成记录：最新 Release 安装、旧产物清理与内存实测（R18）

按用户要求重新构建当前源码并更新正式应用。`python3 Scripts/bundle.py` 退出 0，Release 版本 1.1.0／`20261109131641`，主程序 SHA-256 `a7032dcee69c3228237c0c93056d85384c61a4d81f6653652860a32823b1faff`；正式安装与发行包一致，两处严格深度验签退出 0。构建与安装前后 976 个源码和资源文件完全一致，没有业务代码改动。

`npm run verify` 19.075 秒退出 0，边界、许可、类型检查与 28 个文件／231 项测试通过。没有重跑原生全量或真实模型任务，本记录不消除既有原生全量时序超时。安装前确认无执行、排队或未确认调用；旧应用正常退出后替换并重开，原生窗口显示 7 位员工及 0 执行／0 排队。146 条消息、39 项委派、29 项任务及状态保持，角色、连接、路由、模型策略、项目、分组六类设置语义一致。

确认新版正常后删除 50 份旧 App 和一份过期冻结构建缓存，逐项占用合计 15,653,872 KiB（14.93 GiB），发行目录仅剩最新 `Dravion.app`。删除前检查无运行进程来自这些路径；当前 SwiftPM 缓存、依赖、源码快照、用户数据及永久证据保留。APFS 共享块与其他磁盘活动使该合计不等于精确物理释放量。此前记录中的旧验收应用和打包副本已按本次授权清理，历史永久证据仍可阅读。

13:30 的三次空闲采样：主程序物理 footprint 183.1–183.2 MiB，小组件 14.0–17.2 MiB，末次合计约 197.3 MiB；主程序此轮记录峰值约 1.0 GiB。单份 App 磁盘占用 257,740 KiB（251.70 MiB），常规文件总字节 263,149,413。内存值采用 `vmmap`，另存 `ps` RSS，不能混用口径或将空闲值当作任务峰值。

人可读入口为 [重建清理与内存报告](../reports/2026-11-09-desktop-rebuild-cleanup-memory.md)。[构建摘要](../reports/assets/2026-11-09-desktop-rebuild-cleanup-memory/build.json)、[安装与状态](../reports/assets/2026-11-09-desktop-rebuild-cleanup-memory/formal-state-after.json)、[清理清单](../reports/assets/2026-11-09-desktop-rebuild-cleanup-memory/cleanup-plan.json)、[清理结果](../reports/assets/2026-11-09-desktop-rebuild-cleanup-memory/cleanup-result.json)、[内存采样](../reports/assets/2026-11-09-desktop-rebuild-cleanup-memory/memory-after.json) 和源码指纹均为永久证据。两份临时私有配置快照已删除；未提交、推送或切换分支。

## 2026-11-09 完成记录：输入框下方的本机终端（R79／ADR-056）

按用户最新截图要求，主窗口右上角提供终端展开／收起按钮，真实 PTY 终端位于当前聊天输入框下方。共用多标签、目录、字号和可调整高度；收起及切换页面保留 shell 与草稿。Command+T 新建、终端聚焦时 Command+W 关闭标签、Control+反引号展开；关闭标签及退出应用回收所属会话前后台作业。会话详情及预览侧栏布局保持。

引擎复用 SwiftTerm v1.20.0／5d14406844143538cd8f8851d2d8a67c1fe443e5（MIT），65 个导入文件的原始哈希登记完整，只有 Pty.swift 与 LocalProcess.swift 修改；Ghostty 用作视觉参考。宿主改动位于 Terminal 目录及导航、菜单、退出、打包接入，未增加 Agent 工具或改变既有日志和调度权限。

原生终端六项测试通过（3.775 秒），覆盖 TTY、目录／环境、中文双宽字符及输入协议、Tab／历史、Ctrl+C、行列变化、多标签、关闭回收、失败退出、文件描述符／信号隔离。同轮各目标报告 22、94、585、5 项；三个条件跳过，Core 六项等待超时，完整命令 57.635 秒退出 1，60 秒硬上限保留。六项失败独立复跑全部通过（0.327 秒），全量时序根因尚未定位，不记为原生全量通过。根仓库边界、许可、类型和 28 个文件／231 项测试通过（15.17 秒）。

签名调试构建 1.1.0／20261109123359 保留在 `platforms/desktop/release/local-terminal/Dravion.app`，主程序 SHA-256 为 `53d4ed0fd746fb893ac051d58f292b6c48a20e1fafab283eb14b89d4e6fe3e5c`，严格深度验签退出 0，资源和许可齐全。真实隔离浅色 1240×820 点及深色 1020×700 点窗口通过中文读写、草稿、收起／换页、多标签、快捷键与高度检查；正常退出后验证应用及所属 shell 全部消失。没有替换日常安装版、提交、推送或切分支。

人可读入口为 [本机终端报告](../reports/2026-11-09-local-terminal.md)，完整用例、失败与复跑、命令和边界见 [验证记录](../reports/assets/2026-11-09-local-terminal/validation.md)，原始结果行见 [测试摘要](../reports/assets/2026-11-09-local-terminal/test-results.txt)，签名和来源见 [构建核对](../reports/assets/2026-11-09-local-terminal/build-and-provenance.json)。截图与交互记录均保存在同一永久证据目录。

## 2026-11-09 完成记录：Codex 示例角色源码接入（R18／R26／R61／R71，运行验收未完成）

按用户要求，在既有原生工具接入上添加 pr_explorer、reviewer、docs_researcher、code_mapper、browser_debugger、ui_fixer 六个示例职责。官方文档与 rust-v0.167.0 源码已核对；以 `dravion_` 前缀和独立 config_file 注册，复用 CLI／App Server 的逐调用配置，新建与续接一致。资源仅有名称、描述和指令，不改父调用模型、等级、权限、MCP 和用户配置，不新建调度器。

构建退出 0（18.49 秒）。首次定向因生成的测试包嵌入旧资源失败；仅清除四个测试包的旧资源 bundle 后由 SwiftPM 重建（0.54 秒）修复，最终 62 项／7 suites 定向通过。根 `npm run verify` 退出 0，28 文件／231 项通过（测试 14.90 秒）。两套官方运行时 0.167.0 和 0.166.0-alpha.6 的配置预检退出 0；验证期间 582 个源码与资源文件哈希不变。

真实 CLI 指定 dravion_pr_explorer 的验收被账号并发超限阻塞，420.016 秒退出 1，未取得子结果。默认全量核心 570 项／57 suites、43.054 秒／7 个超时 issue，其他目标 22、85、5 项通过；未改变测试上限或宣称全量通过。角色逐一运行、真实 App Server、共享桌面服务和抖音实测仍未完成。本轮没有安装、重启、提交、切分支、推送或部署。

Bot 分享链接的实际路径已核对：隔离 WebKit、snapshot、media、video_frame、必要时 screenshot；下载使用既有 video-download／yt-dlp，不含自动音频转写。普通聊天不自动提取链接开页；角色不增加登录或浏览器权限。报告见 [角色与视频链接](../reports/2026-11-09-codex-example-agents.md)，完整命令、用例、失败清单及永久证据见 [验证记录](../reports/assets/2026-11-09-codex-example-agents/validation.md)。

## 2026-11-09 完成记录：Codex 开源工具运行接入（G2／G3／R18／R26／R61／R71）

按用户“集成开源的部分”的要求，沿用官方 Codex CLI／App Server 独立运行内核。统一逐调用的原生子 agent 与计划配置，新建和续接一致；补充计划和本地图片查看事件。普通 Codex 聊天允许按要求在原调用内协作，仍禁止另建 Dravion 任务，用户禁止委派优先。模型、批准策略、只读阶段和外部 MCP 边界保持。

真实验收发现计划工具默认关闭、不同原生协作版本的结束接口差异，以及 Swift 后台线程的 SIGCHLD 屏蔽被执行器继承。后者经无模型测试先复现失败，再由 `RelayProcessRunner` 在 `posix_spawn` 边界清空信号屏蔽；不改变权限、进程组或既有文件描述符隔离。诊断条目中的配置警告保留为提示，不当作工具失败。

最终构建退出 0（6.542 秒）；88 项／6 个 suite 定向通过（10.779 秒），包括新建／续接、权限、事件、聊天不派发、真实子进程退出信号及取消回收。根仓库 `npm run verify` 退出 0：边界、许可、类型及 28 文件／231 项测试通过（17.19 秒）。验证前后 649 个 Swift 文件哈希一致。

官方安装包 CLI `0.166.0-alpha.6`、`gpt-6-astra`／low 的隔离真实验收最终 100.405 秒退出 0，输出 `CODEX_NATIVE_TOOLS_AND_RESUME_PASSED`。子 agent 结果经官方 `thread/read` 精确匹配随机标记，MCP 读取 1 次，计划、命令、文件修改／复读和原会话续接均通过。此前四次失败、问题修正及脱敏结果均留证。

最终默认原生全量仍退出 1，命令 51.191 秒，核心目标 568 项／57 个 suite、48.000 秒／8 个超时 issue；另三个目标 22、85、5 项通过，2 项原条件跳过。没有放宽超时、删测试或声称全量通过。App Server 真实模型、共享服务、安装版界面、图片实读和跨子线程独立用量／时段检查未验收；没有安装、重启、提交、切分支、推送或部署。

人可读入口为 [接入报告](../reports/2026-11-09-codex-open-source-integration.md)，用例、命令、失败清单、源码及日志摘要见 [验证记录](../reports/assets/2026-11-09-codex-open-source-integration/validation.md)。本轮补齐实际调用配置与验证，不覆盖下一节早期事件接入时的历史结论。

## 2026-11-09 完成记录：Codex 原生子 agent 事件接入（G2／G3／R18／R26／R71）

本机 `codex-cli 0.167.0` 与官方开源协议确认已有原生子 agent 能力，Dravion 沿用既有 App Server／CLI 运行入口。`RelayCodexConnector` 补收 `collabAgentToolCall` 与 `subAgentActivity`；`RelayWorkforceProgress` 兼容 CLI snake_case，区分协调调用结束、子任务返回与主轮次完成，缺失结果、错误和中断不冒充成功。父轮次过滤、去重与原有权限保持，普通会话不改成自动分工。

构建通过；针对性 41 项／3 个 suite 通过，根仓库验证 28 文件／231 项通过。保留其他会话的并行改动后，当前源码再次构建与定向复核通过，验证前后 642 个 Swift 文件哈希一致。原生全量两轮均退出 1、各 6 项调度或本地 HTTP 超时，两轮失败并集的 7 项单独复核通过；未据此声称全量通过，原因仍待定位。没有真实模型调用、发行打包、安装、提交、切分支、推送或部署。

源码接入已经完成，完整运行验收尚未完成。范围、官方来源与限制见 [报告](../reports/2026-11-09-codex-native-tools.md)，可复现结果见 [验证记录](../reports/assets/2026-11-09-codex-native-tools/validation.md) 与 [协议核对](../reports/assets/2026-11-09-codex-native-tools/protocol.json)。

## 2026-11-08 完成记录：新版安装与旧包清理（R18）

用户明确要求安装新版并清理此前版本。解锁后确认旧版 0 执行、0 排队、0 等待，正常退出并安装 1.1.0／20261108031946。源包、安装副本和正式主程序 SHA-256 均为 `6e900f9c71810b3d2b44a89938b4ebc47929b608913252c02969e28858cbf51e`，严格签名校验退出 0；主程序与小组件构建号一致。正式进程从 `/Applications/Dravion.app` 运行，“关于”窗口、聊天／项目任务、折叠历史及详情默认收起均已核对。

最终包隔离原生私聊通过 Shift+Enter 换行、员工与设置页切换、两行草稿恢复；连续 Return 两次并长按 900 毫秒只保存一条用户消息，原生输入框清空，发送按钮禁用。执行器均为 `/usr/bin/false`，未发真实模型消息。证据见 [发送回归](../reports/assets/2026-11-08-desktop-install-cleanup/return-regression.json)。

确认未运行后，将 34 个旧包和临时应用移至废纸篓，并对其执行启动注册注销；累计普通文件大小 8,491,432,835 字节，废纸篓未清空，不计为已释放磁盘空间。另一会话仍在使用同版本的导航 QA 与最新发行源包，予以保留；本轮安装 QA 已退出并清理。清理前登记的 1,675 个源码、测试和既有报告文件均保留，应用源码无改动；文档状态和图像尺寸清单的有意更新由保留校验逐项记录。

升级前的 18,631 个用户数据文件启动后均存在，工作数据库各表数量一致，包括 121 条消息和 74 条对象。运行产生的状态、额度缓存、WAL 和输入历史写入据实列出，不把运行中数据宣称为逐字节不变。核对只保存数量和文件名，不复制用户正文或凭据。

状态、安装信息和逐项清理路径见 [交付报告](../reports/2026-11-08-desktop-install-cleanup.md)、[安装清单](../reports/assets/2026-11-08-desktop-install-cleanup/installation.json)、[清理清单](../reports/assets/2026-11-08-desktop-install-cleanup/cleanup.json)、[数据保留](../reports/assets/2026-11-08-desktop-install-cleanup/user-data-preservation.json) 与 [保留校验](../reports/assets/2026-11-08-desktop-install-cleanup/preservation-check.json)。本轮未提交或推送。

## 2026-11-07 完成记录：Bot 回车发送补齐（R63）

Bot 原先仅有 Command+Enter 和鼠标发送，漏接会话的普通 Return 处理。已把现有处理抽成 `RelayComposerSubmitModifier`，Bot 与其他会话共用；按键与按钮共用发送条件，空内容或未选可用员工不提交。界面提示改为 Enter 发送、Shift+Enter 换行。

`python3 Scripts/test.py` 退出 0，四个目标报告 22、56、435、2 项，两项既有跳过；核心耗时 30.777 秒，保留 60 秒测试硬超时。`npm run verify` 的边界、许可、类型检查及 28 文件／231 测试通过，测试耗时 15.26 秒。原生编辑器自动测试覆盖中文组合态，未宣称系统拼音候选窗实测。

隔离原生 Bot 窗口验证普通 Enter、Shift+Enter、空回车、1 秒长按及连续回车、Command+Enter、上下键历史召回和无员工时保留草稿。数据库恰好落入三条预期测试消息，第二条保留换行，无重复或空消息；连接均为 `/usr/bin/false`，无真实模型调用。最终 Release 的浅深色输入提示布局通过。

签名版 1.1.0（20261107234059）已安装并重开 Bot，主程序 SHA-256 为 `1b33a9c3e815c47b994157fcec176cf31d4f14a6eca17b1deecf89462d84f8bf`，安装与发行包一致、严格签名通过；原员工选择和空草稿状态保持。报告见 [Bot 回车修复](../reports/2026-11-07-bot-enter-send.md)，命令、按键、签名及证据见 [验证记录](../reports/assets/2026-11-07-bot-enter-send/validation.md)。

## 2026-11-07 完成记录：DeepSeek headless 配置修复（R18／R29／R57）

Bot 的 `deepseek/deepseek-flash` 在调用前被拒，原因是服务商只在 desktop profile 声明，安装版 headless 组合配置缺少对应路由。本机 headless 已添加同一服务商的模型声明和既有凭据引用，原并发配置逐项保持；真实 `RelaySmoke assistant` 返回正常回复，无项目、任务或个人记忆写入。

菜单与调用前检查复用 `RelayProviders.dshConfigurationIssue`；desktop 专用模型和失效缓存项不可选。新增三项用例均通过，原生四目标报告 22、56、435、2 项（两项既有跳过），核心 29.206 秒；最终针对性复验 4 项通过，`npm run verify` 的 231 项通过。测试进程组仍为 60 秒硬上限。

签名安装版为 1.1.0（20261107232446），主程序 SHA-256 为 `da5d7e011ec77f5fdf04a9923f09475b2da39dc9fb1fd04c5f71527e707bcc9d`。安装包与本机一致，严格签名通过；浅深色配置提示与更新后的 Bot 入口已核对。完整证据与首次旧探针失败说明见 [验证记录](../reports/assets/2026-11-07-deepseek-headless-fix/validation.md)，用户入口见 [修复报告](../reports/2026-11-07-deepseek-headless-fix.md)。

## 2026-11-07 完成记录：R63 会话交互

本机应用已更新到 1.1.0（20261107222725）：会话支持 Enter 发送与 Shift+Enter 换行，右栏改为成员／轨迹／事件全高标签，员工启停显示明确状态；历史后台读取和按需构图减少切换时主线程工作。最终全量原生测试、仓库验证及严格签名通过，原生发送只在隔离数据中执行。

对应 FE 完成记录包含精确测试数量和时序失败复核，详情见 [会话交互报告](../reports/2026-11-07-session-interactions.md) 与 [验证记录](../reports/assets/2026-11-07-session-interactions/validation.md)。本项不改变 D 其他阶段的完成状态。

- 状态：**D1 可用，D5／D6 首版已完成（截至 2026-10-31）**：详见本文件同日完成记录；D6 Pack、产物上传、设备可用时段／管理及完整部署联调仍待做，纳入 E7。其余 D 项按各自记录推进。
- **2026-10-31 用户决定（ADR-029）**：桌面端是唯一继续开发的用户前端，网页端 scaffold-vue 冻结（不删除、不加功能）；管理功能留在网页端。联调顺序改为 **D5 → D6 先做**（桌面运行器），注册设备先用 admin 现有的账号密码登录，D2 的 OAuth 推后；D3 客户端模式随后。
- 平台：① 统一管理平台的第二个前端，加上 ③ 执行平台的一种新运行时。
- 覆盖需求：R18（新增）、R03、G2、R06、G3。
- 决策：ADR-026（本文 §4.1–§4.3 的依据）。

2026-11-01 扩展：保留现有桌面功能，新增长期员工、持久群聊、后台宿主、工作流、回执／快照与工作树，详见 [E 开发文档](/Users/dragonfly/codeproject/Dravion/docs/milestones/E-digital-workforce.md)。新 Routine／普通对话默认 turn、新分支默认 receipt；旧任务保持 verified。下文启动时的“两前端”规划按 ADR-029 修订，历史验收保持原样。

## 1. 目标

2026-10-29 用户进一步明确：**桌面端与平台是两个独立产品，可独立，可联调**。桌面端用来调度本机的开发工具（Claude Code、Codex、DeepSeek Harness 等）完成开发任务；平台负责总 Agent 调度子 Agent 与自动化；联调的方式是平台网页端把任务派到桌面端执行。优先把桌面端做到能用，因为用户要先用它来开发 Dravion 本身。

Dravion 现在只有网页端（BS），桌面端（CS）要补齐两种形态并存，就像 ChatGPT、Codex 都有网页版和桌面版一样（R18）：

1. **同一个后端，两个前端**：网页端是 scaffold-vue 控制台，桌面端是 macOS 原生应用。两者使用同一套 Dravion API 和同一份数据，在哪一端创建的任务，另一端都能看到、审批和继续处理。
2. **本机调度保留**：桌面端沿用 Relay 的本机调度，可以离线、不经过 Dravion 服务端，直接用本机的 Claude、Codex、DeepSeek Harness、WorkBuddy 完成任务。
3. **服务端可以调用桌面端执行**：Dravion 的任务可以派到用户的电脑上，用本机的 CLI 和本机目录执行；调度、审批、预算和审计仍然由服务端负责。

## 2. 范围

| 做 | 不做（第一版） |
| --- | --- |
| macOS（Apple Silicon，macOS 14+）原生应用，SwiftUI | Windows、Linux 客户端。需要时另立任务，用 Relay 的 Electron 基线或跨平台方案 |
| 客户端模式：登录、切换工作区、对话/任务、事件流、审批、回答提问、自动化（M4-interfaces §5–§10） | 桌面端独有的业务功能。所有业务都走 Dravion API |
| 本机模式：Relay 原有的角色、项目、规划→执行→测试→复审、模型时段策略、流水线图 | 把本机任务同步成 Dravion 任务（只提供“提交到 Dravion”，生成一个新任务） |
| 桌面运行器：设备注册、领取服务端派来的 Run、回传事件与产物、取消 | 让桌面端直接连 Temporal、数据库或模型网关的管理接口 |
| api-use 小组件与菜单栏：模型用量、任务状态、待审批数 | 应用内购买、自动更新以外的分发渠道 |

## 3. 复用来源

| 组件 | 来源 | 许可 | 用法 |
| --- | --- | --- | --- |
| Relay 原生版 | 本机 `~/codeproject/test/agent-console/native`（用户自有项目，Codex 正在开发） | 用户自有，迁移时补 LICENSE | 整体拷入 `platforms/desktop`：`RelayCore`（状态、执行器、子进程、项目锁、调度、模型策略）、`Relay`（SwiftUI 界面、语音和文字输入、流水线图）、`Widget` |
| api-use（Pulse，显示名 DragonFly API） | 本机 `~/codeproject/api-use`，提交 `0a66c2e` | Apache-2.0 | Relay 已经拷入 387 个 Swift 文件，并在 `Vendor/api-use-source-manifest.json` 记录了 457 个文件的校验和；迁移时随 Relay 一起带过来，保留版权声明 |
| Sparkle | `Vendor/Sparkle.xcframework` | MIT | 自动更新；私有化部署时使用自建 appcast |
| OpenCode | 1.19.5，以 sidecar 形式打包 | MIT | 本机模式下连接任意 API 的执行器 |
| openswarm | `9fdd6d2`，只作参考 | Apache-2.0 | 不拷贝 |
| Relay Electron 版 | 同一目录的 `src/`、`electron/` | — | **不迁移**，只作为迁移基线保留在原目录 |

全部为 A 类许可，没有 AGPL 代码。迁移时按 ADR-023 在 `docs/source-provenance.md` 的登记表里补登记。

## 4. 设计

### 4.1 两套调度并存，但每个任务只有一个权威

| 任务类型 | 谁说了算 | 数据在哪 | 经过 Dravion 的审批、预算、审计吗 |
| --- | --- | --- | --- |
| 本机任务（Relay 模式） | 桌面端的 `RelayCore` 调度器 | 本机 `~/Library/Application Support`，密钥在钥匙串 | 不经过。界面上明确标为“本机” |
| Dravion 任务 | Temporal（ADR-001） | 服务端 | 经过 |
| Dravion 任务，派到桌面端执行 | 仍然是 Temporal；桌面端只负责执行 | 状态和审计在服务端，工作文件在本机 | 经过；本机文件操作的边界见 §4.4 |

规则：

- 一个任务从创建起就确定由谁管理，以后不会转移。“把本机计划提交到 Dravion”是新建一个 Dravion 任务，原来的本机任务保持不变。
- 不做双向同步，所以不存在两边状态冲突的问题。
- 两种任务显示在同一个界面里，但来源标识、筛选和图标都分开，用户一眼能看出是哪一种。

### 4.2 客户端模式（和网页端对等）

- **登录**：
  - 用系统浏览器走 OAuth 2.0 授权码 + PKCE，回调地址是本机回环地址（RFC 8252）；
  - 由 admin 平台签发 RS256 访问令牌和刷新令牌，刷新令牌存在钥匙串里；
  - 续期规则和网页端一样（到期前续期，401 时只发一次续期请求）；
  - 需要 admin 平台新增授权端点（见 D2）。
- **接口**：只使用 `M4-interfaces.md` §5–§10 已有的接口，不另建桌面专用 API。Swift 侧新建 `DravionKit` 模块，负责 API 客户端、SSE 和工作区切换。
  - SSE 必须原样回传 `id:`（`<attempt>.<seq>`），seq 从 0 开始。网页端在这一点上出过错，见 M6 进度记录。
- **桌面端独有的体验**：
  - 待审批和 `user_ask` 提问会弹出系统通知，可以直接在通知里批准或打开对应任务；
  - 菜单栏常驻，显示运行中的任务和待处理的事项；
  - 小组件：任务状态、模型用量（api-use 的用量组件原本就是给 new-api / DragonFly API 用的，正好对应 Dravion 的模型网关）；
  - 语音和文字输入框，以及可以点开分支的流水线图。图里的数据来自 RunEvent 和子任务（§9 `parentTaskId`）。
- **私有化部署**：服务地址可以配置；不同部署分别登录，令牌互不共用。

### 4.3 服务端派任务给桌面端执行（桌面运行器）

用户的电脑通常在 NAT 后面，服务端连不进来，所以**所有连接都由桌面端主动发起**。

```text
用户在桌面端开启“允许 Dravion 在本机运行任务”
  → POST /v1/devices                  注册设备，上报可用的 CLI 及版本、允许使用的目录；返回设备凭据（存钥匙串，可吊销）
  → GET  /v1/devices/me/leases (SSE)  长连接，等待服务端派活

任务的 AgentProfile 为 runtime=desktop（目标设备：默认是任务创建者的设备）
  → Temporal 的 runOnDevice activity 写入一条 Run 租约（lease）
  → 桌面端领取租约（同一个租约只能领取一次）→ 定期发心跳 → 用 RelayCore 的执行器在本机运行
  → POST .../leases/{id}/events       回传 RunEvent（与沙箱运行时是同一个契约）
  → 产物用预签名地址上传 → POST .../leases/{id}/outcome
  → activity 跟随租约的心跳；心跳丢失按基础设施失败处理（默认不重试，因为本机可能已经产生副作用）
  → 取消：Temporal 取消 activity → 租约被标记为取消 → 桌面端在长连接里收到通知，终止子进程
```

边界：

- **Pack 工具仍然经过 Tool Gateway**：桌面端执行时拿到的是这次 Run 的 Run token 和网关的公网地址，所以审批、预算、审计、幂等都不变（ADR-004 / 005）。
- **本机的文件和命令操作不在 Dravion 沙箱里**，相当于用户自己在电脑上运行。为此：
  - 事件里记一条 `sandbox_started{ runtime: "desktop", degraded: true }`；
  - 要求强隔离的 Pack（例如 `rea`，ADR-019）不能派给桌面端，由服务端在派发前拒绝；
  - 只能在用户允许的目录里运行；同一项目的写任务串行执行（沿用 Relay 的项目锁）。
- **模型凭据**：
  - 平台 Key 模式：发 new-api 的 Run 令牌，照常计量；
  - 自带 Key 或个人订阅模式：用本机 CLI 自己的登录，用量由桌面端上报，标为“未经网关核实”。
  - 订阅模式受 ADR-012 约束：只能用于本人创建的任务；SaaS 部署默认关闭；**Claude 订阅不提供**。所以服务端不会把需要 Claude 订阅的 Run 派到桌面端。本机模式不受影响，因为那是用户在自己电脑上自己使用。
- **模型可用时段**（Relay 的 `RelayModelPolicy`）：
  - 本机模式下照旧由 RelayCore 执行；
  - 派发模式下由设备上报当前是否可用。不可用时，服务端视为“没有可用设备”，任务保持排队并写明原因，不会自动换模型。
- **权限**：
  - 设备凭据只能访问租约相关的接口；
  - 设备只会收到它的主人有权访问的工作区里的任务；
  - 吊销设备后，它手上的租约立即失效。

### 4.4 代码归属与目录

| 位置 | 内容 |
| --- | --- |
| `platforms/desktop/` | 迁移来的 Relay 原生版：`Sources/RelayCore`、`Sources/Relay`（含 `APIUse`）、`Widget`、`Vendor`、`Tests`；新增 `Sources/DravionKit`（Dravion 客户端与运行器的 Swift 代码），另附 `AGENTS.md` |
| `packages/contracts/src/device.ts` | 设备、租约、领取、心跳、回传的契约 |
| `packages/db` | `devices`、`run_leases` 两张表（强制 RLS） |
| `apps/api` | 设备与租约的路由；设备凭据鉴权 |
| `apps/orchestrator` | `runOnDevice` activity：派发前检查（隔离、凭据模式、设备是否在线），并跟随租约心跳 |
| `platforms/admin` | OAuth 授权码 + PKCE 端点；在“我的设备”页查看和吊销设备 |

核心代码（`apps/`、`packages/`）不认识 Relay 的角色、提供方等概念，只认识设备、租约和 RunEvent（ADR-005 边界检查照常生效）。

## 5. 任务清单

| # | 任务 | 前置 | 验收 |
| --- | --- | --- | --- |
| D1 | 迁移：把 Relay 原生版拷入 `platforms/desktop`，登记来源，在仓库内构建 | Codex 完成原生版 | 本仓库里 `swift build`、`swift test` 和 Widget 构建都通过；本机模式的原有验收（模型策略、依赖排序、持久化、暂停和恢复、取消、项目锁）全部通过 |
| D2 | admin 平台：OAuth 授权码 + PKCE，回环地址回调 | — | 桌面端拿到 RS256 令牌；刷新令牌被重放时失效；吊销后桌面端立即失效 |
| D3 | `DravionKit` 客户端模式 | D1、D2 | 契约测试：桌面端客户端调用真实 API，覆盖 §5–§10，SSE 断线续传 |
| D4 | 桌面端独有体验：通知、菜单栏、小组件（任务和用量） | D3 | 在通知里批准后，任务状态变化；小组件的数据与 API 一致 |
| D5 | 设备与租约（服务端） | — | 集成测试：注册、领取（同一租约只能领一次）、心跳丢失、取消、吊销、跨工作区访问被拒 |
| D6 | 桌面运行器（RelayCore 执行器接到租约上） | D1、D5 | 端到端：网页端创建 runtime=desktop 的任务 → 桌面端执行 → Pack 写工具在网页端审批 → 完成；取消能在 5 秒内终止本机进程 |
| D7 | 派发前的限制 | D5 | `rea` 这类要求强隔离的 Pack、Claude 订阅、未开启订阅模式的 SaaS 部署，都在派发前被拒绝，并写明原因 |
| D8 | 两个前端一致 | D3、D6 | 同一个任务在网页端和桌面端看到的状态、事件、产物都相同（和 M6 的 6.8 一起验收） |

## 6. 验收标准

D1–D8 全部通过。本机模式的原有测试不能退化。所有派给桌面端的 Run 在审计里都能看出是在桌面端执行的，以及用了哪种凭据模式；负面测试中没有出现绕过审批或隔离的情况。

## 7. 风险

| 风险 | 对策 |
| --- | --- |
| 两种任务被用户混淆 | 来源标识和筛选分开；本机任务不显示 Dravion 的审批和审计入口；“提交到 Dravion”明确写“新建” |
| 本机执行的安全边界弱于沙箱 | 只在允许的目录里运行；强隔离 Pack 不派发；事件标记 degraded；默认关闭，需要用户在本机明确开启 |
| 订阅条款 | ADR-012 原样适用；Claude 订阅不派发 |
| Codex 原生版未完成就迁移，代码分叉 | 按用户决定，等它完成再迁移；迁移前对比 api-use manifest 的校验和 |
| 只支持 macOS | 第一版的明确取舍；接口全部走 Dravion API，以后做其他平台的客户端不需要改服务端 |
| Apple 签名与公证 | 需要用户提供 Developer ID；没有时只能本机签名自用 |

## 8. 需要用户提供

- Apple Developer ID（签名、公证、Sparkle 发布）。
- Windows 客户端是否要做、什么时候做。
- Codex 完成原生版后通知 Claude 开始 D1。

## 9. 进度记录

### 2026-10-28 · 设计（Claude）

- 用户决定：
  - 桌面端的本机调度与服务端调度并存，服务端可以把任务派给桌面端执行；
  - 等 Codex 完成 Relay 原生版后再迁移源码。
- 已核实的现状：
  - Relay 的 Electron 版已完成并打包；
  - 原生版的 `RelayCore` 约 2000 行，已写完；
  - api-use 已拷入 387 个 Swift 文件（manifest 记录了 457 个文件），Relay 自己的 SwiftUI 界面还没写；
  - 目录里的文件 23:11 仍在变化，Codex 23:16 开始了新的“继续完成”会话。
- 已写入 ADR-026、需求 R18，并更新 ADR-022 的状态。

### 给 Codex 的一段话（Relay 原生版仍在开发，可以直接贴给它）

> Relay 以后会迁移进 Dravion 仓库的 `platforms/desktop`，同时作为 Dravion 的桌面客户端和本机执行器。为了方便迁移，请保持这几点：
> 1. `RelayCore` 不依赖任何 UI；执行器（Providers、ProcessRunner）可以单独调用，输入一个任务、输出事件流和结果，不要和 Scheduler 绑死；
> 2. 调度器只管 Relay 自己的本机任务，不要假设所有任务都来自它；
> 3. 事件保留时间戳和递增序号；
> 4. 密钥只放钥匙串；
> 5. 补一个 LICENSE 文件；
> 6. api-use 的 manifest 保持最新。
>
> 完成后告诉用户，由 Claude 来迁移。

### 2026-10-29 · D1 迁移、品牌、真实执行器验证（Claude）

Codex 的 Relay 线程停在打包签名和界面验收这一步（被限流）。用户把剩下的工作交给 Claude，所以“等 Codex 写完”这个前提已经满足。

- **迁移**：原生版迁入 `platforms/desktop`（641 个文件，9.5 MB）。
  - 两个二进制不进 git：Sparkle 改用 SwiftPM 固定 2.9.6；OpenCode 1.19.5 在构建时下载并校验 sha512。
  - 迁移前在原目录留了快照：`output/claude-baseline-20261029`。
  - 已扫描，没有带入密钥、数据库、日志或会话数据。
- **品牌**：
  - 显示名、窗口、菜单、通知、小组件都改为 Dravion；
  - 主题色取自品牌色板（Magenta 为主色，Ember → Magenta → Violet 渐变），侧栏图形标按 `dravion-mark.svg` 的路径原生绘制；
  - 应用图标和小组件图标换成品牌图标；
  - 内部 bundle ID 和数据目录不变，所以已有配置和 App Group 不受影响。
- **修复 Claude 返回 403**：
  - 原因：从访达启动的应用没有 shell 的代理变量，而 CLI 只认这些变量、不认 macOS 系统代理。
  - 修复：`RelayEnvironment.child()` 在没有代理变量时补上系统代理（`NO_PROXY` 包含本机地址；已有变量时以已有的为准），并清掉 `CLAUDE_CODE_*` 变量，避免被误认为嵌套会话。
  - 补了单元测试。
- **冒烟测试**：单次时限从 25 秒放宽到 90 秒。现在 Codex 最简单的一轮也要约 21 秒，加上续接原会话一共约 54 秒。

验证：

| 项目 | 结果 |
| --- | --- |
| `python3 Scripts/test.py` | 21 项通过（原 20 项 + 代理） |
| `python3 Scripts/bundle.py` | 主应用和 WidgetKit 小组件签名校验通过，输出 `release/Dravion.app` |
| 真实客户端冒烟（`env -i`，模拟从访达启动） | Claude Code、Codex、DeepSeek Harness 都通过，包括续接原会话；WorkBuddy 需要用户先登录（`Authentication required`） |
| 界面 | 启动后截图核对：调度台、项目与会话（能读到本机真实的 Codex 会话）、品牌主题都正常 |

当时未完成：联调（D2–D8）、界面点击验收、迁移后的三种 API 协议冒烟。后两项已在本文末尾的 2026-10-29–30 补验收中完成；D2–D8 仍未开始。

### 2026-10-29 · 界面规范与模型时段（Claude）

用户的要求：
- 图标和主题参照本机的 DSH 和 Codex，但图标用品牌原色、不用蓝色，底色用奶白；
- 侧边栏配色不变，主页面用黑色字体，与 Codex 一致；
- 侧边栏换成更精致的图标；
- 模型时段要设在客户端里的具体模型上，例如 WorkBuddy 内置的 DeepSeek 在非高峰期 5 折。

上述规则已经写进 `platforms/desktop/AGENTS.md`（界面规范、模型时段规则），根目录 `AGENTS.md` 也要求修改桌面端时必须遵守。

- **界面**：
  - 侧边栏：中性灰底、单色 Phosphor 图标、墨色图形标、`DESKTOP` 标签、通栏“新建任务”按钮；
  - 主页面：黑色字体，墨色主操作；空状态是 Codex 风格的输入框，下面是图标块列表；
  - 应用图标和小组件图标：奶白色圆角底，配品牌渐变图形标。
- **图标库**：检索后选用 Phosphor Icons（MIT，2.1.1）：线性风格，和 Codex、DSH 一致；有 6 种字重，选中项可以用 duotone。已登记来源。
- **模型时段**：
  - 每个模型可以设多个时段；旧配置能照常读取；
  - 提供“WorkBuddy DeepSeek 非高峰（5 折）”预设：周一至周五 0–9 点、12–14 点、18–24 点，加上周末全天，时区 Asia/Shanghai。规则取自 WorkBuddy 自己的配置（`ds-discount` 促销），模型旁边会显示原文；
  - 连接可以设置 `allowedModels`。WorkBuddy 一键“只用 DeepSeek 模型”后，角色既不能选其他模型，也不能沿用默认模型；
  - 时段页改为“客户端 → 模型”分组，可以给任意一个内部模型添加时段。
- **验证**：
  - 单元测试 23 项通过，新增两项：多时段的非高峰判定（含周五晚到周一 09:00 的跨周末连续时段、旧数据兼容），以及允许模型列表对角色和连接的约束；
  - 打包签名通过，截图核对了调度台。
  - 时段页和连接编辑器在这个环境里没法点开，没有截图核对，需要你实际用一遍。

### 2026-10-29 · 会话与任务并发上限（Claude）

**背景（用户观察到的问题）**：一次往 inbox 投了 4 个 `create`（4 个不同项目），4 个 run 在同一秒建出来；每 run 的 `architect`（总调度）、`claude·执行`、`reviewer` 三个角色都挂在 Claude 连接上，Claude Code 里短时间出现 3–4 个会话同时消耗 token。用户的明确要求：**调度是为了省 token，会话数必须可限制**；一个写文档、一个执行任务就够，其余任务分给别的 Agent。

**根因**：
- 调度器只限制「同时几个 run」（硬编码 `workers.count >= 2`），没有限制「同一个连接同时几个会话」。一个连接被多个角色共用时，会话数不受控。
- 4 个 run 一次建出来是 inbox 批量投递的正常行为（`RelayInbox` 每轮处理一个文件），不是 bug；真正没上限的是连接级并发。

**改动（都在 `platforms/desktop`）**：

| 文件 | 改动 |
| --- | --- |
| `Sources/RelayCore/Models.swift` | `RelayConnection.maxConcurrentSessions: Int?`（nil = 1）；`RelayRouting.maxConcurrentRuns: Int?`（nil = 2）。两个都是可选字段，旧 `state.json` 不需要迁移 |
| `Sources/RelayCore/Scheduler.swift` | 新增 `connectionCalls` 计数、`acquireConnection`/`releaseConnection`：每次调用执行器前按连接排队（每 200ms 复查、可取消），`defer` 释放；`tick()` 里 `workers.count >= 2` 改为读 `routing.maxConcurrentRuns`；新增默认常量 `defaultMaxCallsPerConnection = 1`、`defaultMaxConcurrentRuns = 2` |
| `Sources/Relay/RelayForms.swift` | 连接编辑页新增“最大同时会话数”Stepper（1–4）+ 说明 |
| `Sources/Relay/RelayConfigurationViews.swift` | 调度设置页新增“同时运行任务数上限”卡片（1–4）+ 说明 |
| `Tests/RelayCoreTests/RelayCoreTests.swift` | 新增 `oneConnectionRunsOneCallAtATime`、`connectionSettingRaisesConcurrentCalls`、`runsSettingLimitsSimultaneousTasks`；`TestWorkspace` 增加 `setRoot(_:for:)`，让两个不重叠项目能真正并行 |
| `IMPLEMENTATION.md` | 调度不变量改为两条可配上限 |

**配置入口**：
- 「角色与连接 → 编辑连接 → 最大同时会话数」：默认 1。要“一个写文档、一个执行任务”就设 2。
- 「调度设置 → 同时运行任务数上限」：默认 2。设 1 就一次只推进一个任务（最省 token）。
- 两级叠加：任务数上限之内，每个连接再按自己的会话上限排队。

**验证**：

| 项目 | 结果 |
| --- | --- |
| `python3 Scripts/test.py` | 28 项通过（原 25 项 + 3 项并发） |
| 变异检查 | 把连接上限临时改回硬编码 2 → `oneConnection…` 失败（peak 2）；把任务上限改回硬编码 2 → `runsSetting…` 失败（peak 2）。确认三项测试真的在测上限，不是恒真 |
| `python3 Scripts/bundle.py` | 签名通过，输出 `release/Dravion.app`；二进制里能查到“最大同时会话数”“同时运行任务数” |
| UI 截图 | **没做**：这个会话拿不到屏幕录制权限（`screencapture` 报 `could not create image from display`），两处入口需要人工点一遍 |

**给下一位的提醒**：
1. 这两个上限是**配置项**，不要再改回常量；要更省 token 就配 1。
2. 连接上限是「每个连接」，不是全局：Claude 只是其中一个连接，Codex / DSH / WorkBuddy 各自独立计数。
3. 角色分配才是 token 大头：`architect`、`claude·执行`、`reviewer` 同时挂在 Claude 上，就算上限设 1 也只是串行、不减少总量。要真正省，把复审/执行角色换到便宜连接。
4. 验证 UI 文案时 `strings` 查不到短字面量是正常的：Swift 对 ≤15 字节的字符串用 **small string 内联**，根本不写进二进制的数据段（实测 `take("成功率")` 编译后 0 字节，27 字节的长串才会出现）。别把“查不到”当成编译失败。
5. 另有一处**不在仓库里**的改动：为了同样的省 token 目的，DSH 的三个 profile 补丁层（`~/.dsh/profiles/{web,headless,desktop}/cordis.patch.yml`）设了 `agent-loop.maxParallelToolCalls: 2` 和 `workflow-ptc.maxConcurrentAgents: 2`，备份是同目录的 `cordis.patch.yml.bak-20261029`。这与桌面端无关，不要混在一起看。

### 2026-10-29 · 项目群与分组统计（Claude）

**需求原话**：「群聊需要可创建不同的项目群，执行任务时可以选择不同的项目群进行执行调度，然后需要统计对应的项目群消耗的 token 和缓存命中，也就是查看对应的效率问题，这样如果执行力差的分组，人工可以选择删除或者优化。」

**做了什么**：

| 层 | 改动 |
| --- | --- |
| 数据模型 | 新增 `RelayGroup`（`id` / `name` / `projectID` / `plannerID` / `executorIDs` / `testerID` / `reviewerID` / `createdAt`）；`RelayState.groups` 是**可选**字段（旧 `state.json` 不用迁移，`groupList` 返回空）；`RelayRunInput.groupID` 记录任务所属群 |
| 缓存 token | `RelayAgentResult.cachedInputTokens`：Claude `usage.cache_read_input_tokens`、Codex `usage.cached_input_tokens`、DeepSeek Harness `cachedInputTokens`/`cached_input_tokens`/`cache_read_input_tokens`、OpenCode/API `tokens.cache.read`；`RelayRun.cachedInputTokens` 逐次累加，事件里也显示“缓存命中 N” |
| 统计 | 新文件 `Sources/RelayCore/GroupStats.swift`：`RelayGroupStats.of(groupID:runs:)`、`.overall(runs:)`、`.all(groups:runs:)`（按效率分排序） |
| 存储 | `RelayStore.saveGroup`（校验项目存在、角色存在、名称唯一）、`deleteGroup`（只删群，任务保留并归“未分组”）；删除角色时自动从群里摘掉；`validate` 增加群 ID 唯一性检查 |
| 界面 · 群聊 | 顶部新增「项目群」选择（全部任务 / 各群 / 未分组）+ 统计条（任务、成功率、Token、缓存命中、每成功任务 token、token 每分钟）+「删除这个群」 |
| 界面 · 新建任务 | 新增「项目群」选择：选中后套用群的项目与角色分工；「保存为项目群…」把当前项目 + 角色分工存成新群 |
| inbox | `create` 新增可选 `group` 字段（id 或名称）：没写 `project`/角色时从群里取 |

**统计口径（写死在 `GroupStats.swift`，UI 只展示）**：

- `totalTokens = inputTokens + cachedTokens + outputTokens`（缓存命中算进总量，避免“省了钱但看起来没用量”）
- `cacheHitRate = cachedTokens / (inputTokens + cachedTokens)`
- `successRate = succeeded / (succeeded + failed + cancelled)`（进行中的任务不计入分母）
- `tokensPerSucceededRun = totalTokens / succeeded`
- `tokensPerActiveMinute = totalTokens / activeSeconds × 60`
- `efficiencyScore = 0.6 × 成功率 + 0.25 × 成本项 + 0.15 × 缓存命中率`，成本项 = `min(1, 50000 / 每成功任务 token)`；**只用于排序**，不参与任何调度决策。

**语义边界**：项目群只决定「默认项目 + 默认角色分工」和「统计归属」，不改变调度、预算、审批和模型时段规则。删群不删任务，历史任务的群 ID 会变成悬空值，统计里落到“未分组”。

**验证**：

| 项目 | 结果 |
| --- | --- |
| `python3 Scripts/test.py` | 30 项通过（新增 `groupStatsSumTokensAndCache`、`stateDecodesWithoutGroupsAndGroupsPersist`） |
| `python3 Scripts/bundle.py` | 签名通过，输出 `release/Dravion.app`；二进制里能查到「项目群」「保存为项目群」「未分组」「缓存命中」 |
| UI 截图 | **没做**：本会话无屏幕录制权限（`screencapture` 报 `could not create image from display`），群聊统计条和新建任务里的群选择需要人工点一遍 |

**给下一位的提醒**：

1. 群统计依赖 `RelayRun.cachedInputTokens`，旧任务没有这个字段（按 0 处理）。要看真实缓存命中率，必须用新版本跑过的任务。
2. `efficiencyScore` 是经验公式，只用来排序；要调整请在 `GroupStats.swift` 里改，并同步更新本文档的口径。
3. 群不参与调度：删群、改群都不会影响正在跑的任务；任务只认 `RelayRunInput.groupID`（创建时快照）。
4. 新增统计字段时优先加到 `RelayGroupStats`，不要在 View 里另算一套。

### 2026-10-29–30 · D1 桌面交付补验收（Codex）

接续 Relay 原生版未完成的打包与实机验收，在迁移后的 `platforms/desktop` 完成。保留已有界面、项目群和并发设置改动，没有接管各工作目录中的服务端任务。

**本次修复**：

- API 冒烟脚本仍引用迁移前的 `../../scripts/api-fixture.mjs`，启动即报 `ERR_MODULE_NOT_FOUND`，sidecar 与输出目录也指向旧布局。复用原协议夹具，改为本目录导入，统一使用 `.sidecars` 与 `.build`。
- 实机发现 DeepSeek Harness 压缩会话报 `Relay.DSHZstdDecoder.Failure错误0`。签名探针确认：hardened runtime 应用无法加载没有 Team ID 的 Homebrew 动态库。打包时带入 Zstandard 1.5.7 并与主应用同证书签名；应用只从自己的 Frameworks 加载，开发/测试进程才使用原有明确的本机路径。保持库签名校验，解码失败显示具体原因。
- 新增两个会话回归测试：压缩元数据读取与副本去重、损坏记录的明确错误。错误提示测试先在旧实现失败，再在修复后通过。来源、许可及输入校验和已登记。

**验证结果**：

| 项目 | 结果与证据 |
| --- | --- |
| 原生测试 | `python3 Scripts/test.py` 通过：`RelayCoreTests` 30 项、`RelaySessionTests` 2 项；日志 `.build/native-tests.log` |
| 仓库检查 | 根目录 `npm run verify` 通过：边界、许可、类型检查及 17 个文件中的 130 项测试；完整命令设 60 秒硬超时 |
| 三协议冒烟 | Chat Completions、Responses、Anthropic Messages 全部成功；均有真实工具写文件、实际测试退出码 0、质量检查与复审阶段结果；目录 `.build/native-api-smoke-1793287322862` |
| 打包 | `python3 Scripts/bundle.py` 成功，主应用、WidgetKit 扩展和依赖签名通过；主应用与 Zstandard 的 Team ID 相同，未启用 `disable-library-validation` |
| DeepSeek 会话 | 同一台机器的签名应用实测：会话总数从 307 增至 328，DeepSeek 压缩记录正常显示；新任务按项目筛选后可选对应原会话 |
| 表单与配置 | 实际点击新建任务必填校验、项目群与自由角色、已有会话、模型时段和调度设置；连接并发入口、WorkBuddy 模型目录/折扣说明、角色模型刷新可用 |
| 图谱与切换 | 实际展开执行角色、6 个子任务分支与详情；打开切换接入对话框检查后取消，未提交新任务或切换原任务 |
| 用量与组件 | API Use 窗口能打开并显示真实本机 Token 记录；小组件入口说明与已签名扩展具备。未改变桌面组件摆放，未验收系统异步刷新 |
| 历史任务 | 重启前后 11 条任务 ID、状态、当前步骤与有效运行时长一致（4 暂停、6 失败、1 取消）；未通过验收操作触发业务任务执行 |

模型回复来自明确标记的本机协议夹具，不能把三协议结果表述为真实云端多模型全流程成功。Claude 当时周额度已耗尽；本轮未重跑 WorkBuddy 的真实 CLI 鉴权，因此此前的 `Authentication required` 只代表当时的结果。语音入口已检查，未录音验收。此次没有修改界面样式，截图采用当前深色外观。

**重启交接**：现有持久化逻辑会把暂停任务的 `automatic` 改为 `false`，并提示“应用已重启，请手动恢复”。本轮 4 条暂停任务均符合这一行为，原记录的恢复时间为 2026-10-30 09:01（Asia/Shanghai）。额度恢复后需手动继续，不应把它们描述为仍会自动恢复，也不应为了验收点击“恢复”立即重试。

截图、构建日志和重启状态比较保存在 `platforms/desktop/.build/desktop-acceptance-20261029`，仅留本机、不提交。使用与复现入口见 [桌面 README](../../platforms/desktop/README.md)；交付为 `platforms/desktop/release/Dravion.app`。D2–D8 服务端联调不属于本次完成范围。

### 2026-10-30 · 常驻会话、连接器与可视化续接（Codex）

对应 **R18、R03、G2、G3**。本轮继续优先完成本机客户端，不扩展服务端。用户确认 Claude 全局最多保留两个托管会话，换项目时手动替换；见 ADR-028。以上 2026-10-29 的并发说明是历史记录，当前约束以本节与 `platforms/desktop/IMPLEMENTATION.md` 为准。

**本轮实现**：

- 员工拖放和岗位菜单共用同一分工组件，接入员工页、新建任务和调度设置。原“角色与连接”拆为“员工与分工”“连接器与会话”；保持中性侧栏、墨色操作和 Phosphor 导航。离屏检查发现 macOS `Menu` 把卡片图标按原尺寸绘制，已将菜单移到卡片独立控件，岗位按实际数量均分宽度。
- 常驻会话按客户端、连接、项目、模型和用途匹配，跨任务续用，租约保证互斥。Claude 文档/审查与执行每用途一个席位，全局上限不能超过 2；同用途不匹配时等待用户释放。原会话失败先重试，再受限顺序换新并传入交接，不增加名额。
- 连接器提供 CLI、独立 Codex App Server、共享 Codex 控制 socket；显示最近检测结果和原会话入口。JSONL 适配核对线程/轮次，处理提前事件、重复响应、提问、中断、失败和 token。共享连接的外部请求不被误答，权限扩大请求明确拒绝。控制路径同时用于预检和启动，支持 `CODEX_HOME`。
- 共享调用退出无法确认时保留项目锁与原席位，禁止自动恢复、换新或释放。用户停止后才收到断线错误、或写日志失败时，仍先保存保护状态；需在原客户端停止并明确确认后解除。配置或凭据变化使旧检测失效；未结束任务或常驻席位引用的连接禁止直接改类型/API 地址。
- 主窗口展示当前员工、步骤、模型来源、客户端声明、思考级别、会话 ID、调用时间线和分项 token。质量异常依据调用失败、模型声明差异和实际验收结果，不增加模型探测。主窗口复用 APIUse 的账户读数与组件，和菜单栏共用同一实例，不增加轮询。
- 团队群聊按项目群显示正确任务和统计。提问以明确协议或客户端工具事件触发，结束本次调用后冻结预算；回复匹配当前问题 ID，在原会话继续。手动暂停、等额度、等席位、等回复分别显示；停止清除问题。
- 任务详情显示依赖、验收、输出、代码与事件。Ghostty 配色终端移除装饰红黄绿圆点，保留完整命令输出、退出码、写入内容和差异。打开任务加载完整保存历史，支持搜索、较早记录和长输出展开；新日志不再按 64 KB 截断。单条日志 16 MB、子进程输出 12 MB 上限触发明确失败，旧版本已经丢弃的内容无法补回。
- Token 将普通输入、缓存读取、缓存写入和输出分开，失败调用仍入账；未报告单独计数，不按零补齐。旧状态字段可兼容读取，旧角色分项不回填推算。所有真实暂停任务保持原状，没有为验收恢复它们。

**验证证据**（均在 `platforms/desktop` 下，日志和夹具不提交）：

| 项目 | 结果与证据 |
| --- | --- |
| 原生回归 | `python3 Scripts/test.py`：59 项通过（Core 46、Codex 协议 9、会话与 UI 状态 4）；完整测试进程组硬超时 60 秒，Core/协议测试约 9 秒。日志 `.build/native-tests.log` |
| 关键边界 | 提问期间零新增调用且预算不增长；回答复用原会话；停止清除问题；原会话重试/顺序换新；Claude 每用途唯一席位；失败 token 入账；停止后共享状态不明或日志写入失败仍锁项目；API 地址变更保护；完整长输出与 600 条以前历史恢复 |
| 协议管道 | 临时 Python JSONL peer 实测初始化、新建/续接、提前/重复/其他线程事件、用量去重、提问、权限拒绝、忙碌线程、断线、超时和取消；进程输入关闭与 1 MB 上限。回复均为显式本机夹具 |
| 本机 Codex | `RelaySmoke probe .build/continuation-20261030/connector-probe .sidecars codexAppServer` 成功，真实 `codex-cli 0.165.0-alpha.1.2` 握手和模型目录返回 1 项；没有调用模型 |
| 三协议冒烟 | `node Scripts/smoke-api.mjs`：Chat Completions、Responses、Anthropic Messages 全部通过；实际走 Swift 调度器、OpenCode 写文件及测试，测试退出码 0。日志 `.build/continuation-20261030/api-smoke-final.log`，产物 `.build/native-api-smoke-1793322883128` |
| 根仓库检查 | `npm run verify`：边界、许可、类型检查和 17 个文件的 130 项测试通过；命令硬超时 60 秒。日志 `.build/continuation-20261030/verify-final.log` |
| 原生打包 | `python3 Scripts/bundle.py`：主应用、WidgetKit、Sparkle 与 Zstandard 签名校验；交付 `release/Dravion.app`，日志 `.build/continuation-20261030/bundle-final.log` |
| 浅深色布局 | 以绝对 `RELAY_DATA_DIR` 指向 `RelaySmoke ui-fixture` 生成的数据，以 `--ui-test --render-fixture` 在新建的内存视图生成员工、调度、常驻会话、用量、输出两种外观共 10 张 PNG，检查文字、卡片和终端对比度。目录 `.build/continuation-20261030/renders-final` |
| 真实交互 | 解锁后已补验收菜单分配、移除、保存与重启保留分工、连接器配置、常驻会话、群筛选、提问回复、任务下钻以及浅深色真实窗口。模拟拖放未产生变化，仍待真实鼠标核对；详见下节。只操作独立 bundle ID 的夹具，未操作原 Dravion 窗口 |

**运行范围与限制**：独立 App Server 的事件会实时显示在 Dravion，原生会话可在 Codex 打开；原客户端同步“执行中”须接入同一个已开放的服务。本机已检查的 Codex 桌面进程使用 stdio，未开放共享 Unix socket，不能把独立进程说成已同步桌面实时状态。Claude、DeepSeek Harness 和 WorkBuddy 的 CLI 提供会话记录，不承诺其原客户端实时刷新。三协议冒烟的模型回复是合成数据，不代表真实云端模型的完整开发任务已经验收。浅深色离屏渲染不代替真实交互测试。

### 2026-10-30 · 解锁后的原生交互补验收（Codex）

- 使用最终应用的可执行文件和资源，另签名为 `local.relay.native.interaction-fixture`，窗口为“Dravion · 界面验证”。数据位于 `.build/continuation-20261030/ui-fixture-interactive/data`；不读取真实账户，不恢复用户暂停任务。
- 员工菜单分配、移除和保存通过；重启后分工与磁盘配置一致。新建任务表单正确带入默认分工，关闭表单未创建任务。
- 连接器/常驻会话切换、原生会话 ID 和项目归属显示通过；Codex 共享服务选项显示 socket 配置及适用条件。
- 项目群切到“其他项目”时，任务、统计和输入状态切换到该群，桌面群的问题不再出现在会话中；切回“桌面开发”恢复其问题。选择回答后按钮启用，提交回答写入事件并清除待答问题。夹具续接在项目归属预检中明确停止，没有执行模型；原会话续接依然以自动测试为证据。
- 从群聊进入调度台，再下钻已完成子任务，能看到完整 Swift 代码、末行、命令、夹具输出和退出码 0；其他子任务只显示自己的事件。浅色与深色真实窗口中的员工页、连接器及代码/输出详情已截图检查。
- 实机发现侧栏获得焦点后使用系统蓝色选中态；侧栏 List 增加灰色 `accentColor`，保留现有系统选择行为。修订包已生成，普通选中态的浅深色截图正常；真实键盘焦点下的颜色仍待核对。
- **待核对：真实拖放与键盘操作。** 原生工具的模拟拖动没有改变分工，普通滚轮也未滚动，无障碍滚动和点击正常。未把菜单成功当作拖放成功，也未据此改写原生拖放实现。已请求用户在独立夹具中手动拖放 WorkBuddy 员工。
- 收尾时原生工具再次返回锁屏，停止 UI 操作并关闭独立测试进程。本轮 CDP proxy 已停止；未创建浏览器标签，也未关闭用户的 Chrome 或原 Dravion。

修订包：`release/Dravion.app`，版本 `1.0.0`、构建号 `20261030103139`。`python3 Scripts/test.py` 的 59 项和 `npm run verify` 的 130 项再次通过；构建与签名通过。证据：`.build/native-tests.log`、`.build/continuation-20261030/{bundle-interaction.log,verify-interaction.log,interaction-acceptance.md}`，实际窗口截图在本次原生工具记录中。D2–D8 仍未实现；QQ 登录本轮仅核对并说明接入方案。

### 2026-10-30 · 调度台项目栏、节点产物与执行动效（Claude）

- **项目栏**：调度台顶部按项目列出有任务的项目（`RelayProjectBar`），显示任务数，运行中的项目带呼吸点、等待中的带橙点；点项目切到它最近未结束的任务，项目下有多个任务时出现任务条。切换时整页淡入。
- **节点产物**：点执行图谱里的节点，展开 `RelayNodeInspector`，分四页：文件（从 Claude `Edit/MultiEdit/Write` 和 Codex `file_change` 事件汇总，含新建标记、+/− 行数、diff、在访达中显示）、代码与结果（规划拆分、子任务输出、实际测试、质检/复审结论）、命令（带输出和退出码）、执行记录（该节点的 Ghostty 日志）。全部读取已有事件和结果，不额外调用模型。
- **节点状态与动效**：节点分未开始/正在执行/等待恢复/已完成/失败（`RelayRun.nodeState`）。正在执行的头像有环绕的洋红彗星环和呼吸光晕，完成弹出绿色对勾；连线完成后变实线，执行中有流动虚线和沿线移动的光点。图谱上方的 `RelayLiveAgentBanner` 显示当前员工、文字扫光、跳动三点、最新一条动作（新事件淡入替换）和四段阶段进度。所有动效遵守“减少动态效果”。
- 新增 Phosphor 2.1.1 图标 `file-code`、`files`、`folder-open`、`git-diff`（regular + duotone）。界面夹具加了第二个项目和两条文件修改事件，离屏渲染新增 `node` 页。
- 验证：`python3 Scripts/test.py` 通过，`npm run verify` 130 项通过；浅深色离屏渲染已检查项目栏、图谱和节点详情。**未验证**：动画只能在运行中的任务上看到，夹具只允许静止数据，需在真实运行任务中目测。

### 2026-10-30 · 用量页“按会话”可点开（Claude）

- 原因：用量页直接嵌入 api-use 的 `TokenSpendView`，上游的会话行只是展示用的 `SettingsRow`，没有点击动作。
- 改动：`TokenSpendView` 加可选宿主回调 `openSession`（不传时行为和上游一致，已登记到 `Vendor/NOTICE.md`）；`RelaySpendSection` 传入回调，点会话打开 `RelaySessionDetail`。
- 详情显示：会话 ID（Claude 取 `sessionId`，Codex 取 `session_meta.id`，读不到时从记录名末尾的 UUID 解析）、记录名、记录文件位置、模型、目录、用量，可复制 ID；Codex 可“在 Codex 中打开”，有文件的可“在访达中显示”。
- 会话内容：只读解析 Claude Code / Codex 的 JSONL，分成用户、助手、思考、工具调用、工具结果、系统几类，支持搜索和分页加载（每次 200 条）；超过 24 MB 只读末尾。其他客户端按通用字段尽力读取；记录不是单独文件的（数据库、导出汇总）会说明无法展开。
- 验证：用本机真实的 Claude Code 和 Codex 记录各跑一次解析器，会话 ID、模型、目录和各类条目数正确；`Scripts/test.py`、`npm run verify` 通过。**未做**：没有打包后在真实窗口点开截图（夹具默认不读取本机用量记录）。

### 2026-10-30 · 时间预算改为检查点，单次调用按无输出判断卡住（Claude）

- 原问题：① 时间预算到点直接以 `budgetExceeded` 终止任务，正在运行的子任务被标成失败，只能“重新运行”从头规划；② 预算还会压缩单次调用的超时，最后几分钟发出的调用会在改代码中途被杀；③ 单次调用固定 900 秒墙钟上限，真实开发步骤常常超过；④ 实际测试被硬性截在 60 秒。
- 现在：预算只在步骤之间检查，到时暂停（可追加 30 分 / 1 小时 / 2 小时，或不限时继续，也可“到此结束”），运行中也可从“时间”菜单调整；新建任务可关掉“限时”。单次调用改为连续无输出才判为卡住（沿用 `maxCallSeconds` 的值，界面改名“无输出上限”），第一次自动续接原会话重试；整次调用另有 4 小时安全上限。测试上限放宽到 30 分钟。旧的 `budgetExceeded` 任务可“追加时间继续”。
- 验证：新增 3 项测试（预算在步骤间暂停且不缩短调用、追加后完成；不限时与旧任务续做；有输出的进程不被打断、静默进程被判卡住）；`Scripts/test.py` 65 项、`npm run verify` 130 项通过。实现中发现并修正：未启用的 dispatch 定时器被释放会触发 libdispatch 断言。**未做**：没有用真实客户端跑一次超预算的长任务。

### 2026-10-30 · D1 收尾：拖放、侧栏选中色与核对记录（Claude）

对应 **R18**。只改本机桌面端，不涉及 D2–D8。

**改动**：

- **分工计算抽成纯函数**：新增 `Sources/RelayCore/Assignment.swift` 的 `RelayAssignment`，负责解析拖入内容（只认 `dravion-role:` 前缀、过滤停用员工、去重、单人岗位取第一个）、分配到岗位、移除、清空和“直接分配”时的单人替换。`RelayAssignmentBoard` 的拖放、岗位菜单、移除和清空都调用它，再写回原来那组绑定。拖动内容仍用纯文本：没有在 Info.plist 声明的自定义 UTType 会让 macOS 静默丢弃拖放。
- **拖放加固**：四个岗位从 `LazyVGrid` 改为普通 `HStack`（仍按岗位数均分宽度），整张岗位卡片都是放下区域，放下后清除悬停高亮。
- **拖放未生效的原因**：未能用真实鼠标复现，不能断定唯一根因。证据指向测试工具：上轮工具发出的普通滚轮也没有生效，而无障碍点击、滚动正常；无障碍接口没有拖动动作，拖动只能由真实鼠标事件触发。代码链路（拖出纯文本 → 放下解析 → 写回菜单同一组绑定）已由单元测试覆盖。
- **侧栏选中色**：侧栏 List 获得键盘焦点时，AppKit 用系统强调色（蓝）画选中行，`accentColor`/`tint` 在此状态下不生效。改为不使用 List 的系统选中：每个栏目是按钮，选中背景由界面画成 `RelayStyle.sidebarSelection`（`Color.primary.opacity(0.09)`），有无焦点都一样；侧栏可获得焦点，上下方向键切换栏目，关掉系统焦点框；保留无障碍“已选中”标记和选中项 duotone 图标。界面规范未改。
- 离屏渲染新增 `window` 页（整窗含侧栏）；会话测试新增 Claude/Codex 记录解析（会话 ID、模型、目录、条目分类、Codex 文件名 UUID）。

**验证**：

| 项目 | 结果与证据（均在 `platforms/desktop/.build/finish-20261030/`，不提交） |
| --- | --- |
| 原生测试 | `python3 Scripts/test.py` 通过：65 项（Core、Codex、额度、分工 4 套件）+ 会话 5 项，共 70 项；新增分工 5 项、会话解析 1 项。`native-tests-final.log`。另一会话同时在改调度器时，中途两次运行崩溃（signal 5，`native-tests-1/2.log`），对方改完后重跑通过 |
| 根仓库检查 | `npm run verify`：17 个文件、130 项通过。`verify.log` |
| 打包 | `python3 Scripts/bundle.py` 成功，`codesign --verify --deep --strict` 通过，Team ID `GLW4LC32UW`（含 Zstandard）；构建号 **`20261030130745`**。`bundle-final.log` |
| 离屏渲染 | `RelaySmoke ui-fixture` 生成数据，`--ui-test --render-fixture` 生成浅深色各 10 张 PNG，目录 `renders/` |

**四项真实窗口核对**：本会话 `AXIsProcessTrusted` 为 false，`screencapture` 报 `could not create image from display`，无法向窗口发送鼠标/键盘事件或截图，四项都**未能在真实窗口核对**：

| 项 | 结果 |
| --- | --- |
| 员工拖放 | 未能核对。分工逻辑有单元测试；真实拖动需用户手动试 |
| 键盘焦点下的侧栏选中色 | 未能核对焦点态。离屏 `light-window.png`、`dark-window.png` 显示普通状态下选中行为中性灰、无蓝色；焦点态依据是实现已不使用系统选中 |
| 用量页“按会话”详情 | 未能核对界面。解析器单元测试通过（会话 ID、条目分类）；搜索与分页只是视图里的过滤和截取，未测 |
| 项目栏、节点详情、运行中动效 | 离屏 `*-dashboard.png`、`*-node.png` 显示项目栏、图谱、Live 横幅和节点详情。动效未核对：渲染器只接受静止夹具，没有运行中的任务 |

离屏渲染的已知失真：浅色侧栏图标偏淡（未改动的“新建任务”图标同样如此），深色整窗顶部有一条白边；不代表真实窗口。

没有打开或操作原 Dravion 窗口，没有恢复用户暂停的任务，没有调用模型。

**仍待用户核对**：在打开的 Dravion 里 ① 把员工卡片拖到各岗位；② 点侧栏后按方向键，看选中色是否保持灰色；③ 额度与用量 → 按会话，点一行，看会话 ID、分类、搜索和“加载更早”；④ 跑一个任务时看彗星环、流动连线和 Live 横幅。

### 2026-10-30 · 并行执行、里程碑分阶段、失败续做、版本管理、微信远程与界面配色（Claude）

- **并行**：同一任务内，依赖已满足、分给不同员工的子任务同时执行（默认 2，可在调度设置改为 1–4）；图谱和步骤里多个员工同时显示为执行中。
- **里程碑分阶段**：默认开启。总调度先列出里程碑，只拆第 1 阶段任务；每阶段通过测试和复审后停止调用，显示“项目里程碑”（已完成/进行中/未开始与各阶段小结），等你确认或改写下一阶段目标再继续，也可“到此结束”。
- **失败续做**：`MALFORMED_RESPONSE` 这类客户端临时错误在原会话自动续接最多 3 次；失败的任务新增“从失败处继续”，不再只能从头重新运行。
- **沙箱授权**：员工报“写入被沙箱拒绝”时显示目录和“允许写入并继续”按钮（可记到项目），回答等待中的问题或恢复任务。
- **执行图谱改模型**：每个节点下显示当前模型和思考级别，点开弹出配置卡，运行中也能改，下一次调用生效，可选同时存为员工默认。
- **客户端版本**：调度设置新增版本管理：Claude Code、Codex、OpenClaw 用 npm 升级；DeepSeek Harness 读官方更新源，校验 sha512 和签名后替换（旧版进废纸篓）；WorkBuddy、Claude 桌面版打开应用内更新。本机检测到 Codex CLI 缺少 arm64 可执行文件，可用“修复”重装。
- **微信远程**：调度设置新增“微信远程（OpenClaw 微信 ClawBot）”，三步引导、读取已登录微信用户、安装 OpenClaw 技能、测试发送；收件箱新增 answer / confirm / instruct / extend / grant / status。
- **界面**：KPI 色块、阶段色、任务步骤改为步进条（脉冲、扫光、自画对勾、进度环）、token 一律带单位、执行记录可拖选复制（原生文本视图）、最近任务可归档、点“本机工作空间”打开个人面板（概况、技能、记忆库、归档任务）。
- 验证：`Scripts/test.py` 70 项通过（新增并行、阶段确认、临时错误续接与失败续做、沙箱目录识别等测试）；浅深色离屏渲染检查了调度台。**未验证**：没有装 OpenClaw，微信收发未端到端测试；版本升级按钮没有实际执行（会改动全局安装）；动画只在运行中的任务上可见。

### 2026-10-31 · D5 设备与租约（服务端）完成（Claude）

- **契约** `packages/contracts/src/device.ts`：设备能力（可运行的客户端、是否当前可用、允许的目录）、注册、凭据、租约载荷、长轮询结果、心跳回复、事件与结果。`AgentProfile` 新增 `runtime: "sandbox" | "desktop"`；`TaskSpec` 新增 `createdBy`（API 建任务时写入，子任务继承），派发给创建者本人的设备；Pack 清单新增 `isolation: "standard" | "strong"`。
- **数据库** 迁移 `1793181600000_devices.sql`：`devices`（只存凭据的 SHA-256；RLS：本人 `app.user_id` 或设备自己 `app.device_id`）和 `run_leases`（RLS：所属工作区或被派给的设备；`offered` 只能被领取一次）。
- **API** `apps/api/src/device-routes.ts`：
  - 用户令牌：`POST /v1/devices`（注册，凭据只返回一次）、`GET /v1/devices`、`DELETE /v1/devices/:id`（吊销，凭据立即失效）。
  - 设备凭据（`Authorization: Device dvd_…`）：`POST /v1/devices/me/presence`（上报能力）、`GET /v1/devices/me/leases?waitSeconds=25`（**长轮询**，代替原设计的 SSE：同样由设备主动连接，更不怕代理断连）、`POST …/leases/:id/claim | heartbeat | events | outcome`。事件沿用沙箱的 RunEvent 契约，seq 0 留给服务端的 `sandbox_started{runtime:"desktop",degraded:true}`。
- **编排** `apps/orchestrator/src/desktop-run.ts`：`runAgent` 遇到 `runtime=desktop` 时先做派发前检查（D7 的规则一并实现）：没有创建者、Claude 订阅（ADR-012 永不）、未开启订阅模式、强隔离 Pack、有 Pack 但没配置对外的 Tool Gateway 地址，一律拒绝并写明原因；然后在创建者在线的设备上写租约并跟随心跳：120 秒无人领取 → `NO_DEVICE`；领取后 60 秒无心跳 → `DEVICE_LOST`（不重试，本机可能已改文件）；取消 → 设备在长轮询和心跳里收到，15 秒内不回报就按取消结束。不发模型网关令牌（本机客户端自己的登录付费）；有 Pack 时照常签发 Run token 走 Tool Gateway。
- **配置**：`DRAVION_DESKTOP_RUNNER=1` 才出现 `desktop-codex`、`desktop-deepseek` 两个 profile；**不提供 Claude**（服务端分不清本机 Claude 是订阅还是 API Key）。`DRAVION_DESKTOP_SUBSCRIPTIONS`、`DRAVION_TOOL_GATEWAY_PUBLIC_URL` 见 `.env.example`。
- **验证**：单元测试覆盖派发前拒绝的每一条；集成测试在**临时 Postgres**（不碰共享开发库）上走完真实 RLS：只有本人看得到自己的设备、错误凭据 401、别的设备看不到也领不到租约、同一租约只能领一次、seq 0 不许设备写、事件落库、结果回到编排、取消经长轮询和心跳送达。`npm run verify` 与 db/api 全部集成测试通过。
- 未做：D6 桌面端执行（下一步）；产物上传（预签名地址）；吊销设备的“我的设备”页面（网页端已冻结，放到桌面端）。

### 2026-10-31 · D6 桌面运行器（桌面端）完成第一版（Claude）

- 新模块 `platforms/desktop/Sources/DravionKit`：`DravionClient`（设备与租约接口；注册前用 admin 现有的账号密码 + 验证码登录拿一次令牌，令牌不保存）和 `DravionRunner`（长轮询 → 领取 → 每 10 秒心跳 → 用 RelayCore 现有执行器在本机运行 → 事件按 RunEvent 回传 → 回报结果）。设备凭据只存钥匙串（`ai.dravion.desktop.device`）。
- 设置页新增“平台联调：在本机执行平台任务”卡片：平台 API、管理平台地址、本机名称、**允许的目录**（只在这一个目录里跑）、登录注册、开关、状态和最近记录。
- 规则：一次只跑一个租约；本机 Relay 任务占着同一项目时不领取；只认 `codex`、`deepseek-harness`（不派发 Claude）；带 Pack 工具的租约暂时如实回报 `PACKS_NOT_SUPPORTED`（本机客户端还没接 Tool Gateway 的 MCP）；平台取消时在长轮询或心跳里收到，立即停止本机进程并回报“已取消”。
- 验证：Swift 单测核对事件和结果的 JSON 与服务端契约一致；**真实端到端**：`tests/e2e/desktop-runner-server.ts` 用真实设备路由和编排跟随逻辑跑在临时 Postgres 上，Swift 测试扮演 Mac 注册、领取、执行、回报，服务端收到 `sandbox_started(desktop, degraded) → agent_message → tool_call → usage` 和 `finished/end_turn`。运行方法：起服务脚本后 `DRAVION_E2E_API=http://127.0.0.1:3399 swift test --filter DravionRunnerTests`。
- 未做：Pack 工具接入（把 Tool Gateway 的 MCP 地址和 Run token 配给本机客户端）、产物上传、设备可用时段上报（目前总是报可用）、桌面端的“我的设备”列表与吊销页、真实部署（admin + API + Temporal）下的联调。

### 2026-11-01 · 会话右侧轨迹面板（R38）（Claude）

**来源判定**：用户问 Lancer 的 GitTree 是谁做的。核对结果：这是 **Lancer 这个 fork 自己扩展的功能**，不是上游 pi-gui 的。证据是 Lancer 的 `NOTICE`（标明衍生自 `minghinmatthewlam/pi-gui` v1.0.1）、上游全量文件树（932 个文件）检索 `process|relay-tree|gittree|video-learn` 零命中，以及上游唯一的 `apps/desktop/src/features/conversation/tree-modal.tsx` 只是会话 fork／检查点跳转弹窗，不是这张图。上游给的是会话轨迹数据，图是 Lancer 画的。

**落点**（用户在三个选项里选的“任务会话右侧轨迹面板”，只读、范围最小）：

| 文件 | 内容 |
| --- | --- |
| `Sources/RelayCore/Trajectory/RelayTrajectory.swift`（新增） | 纯数据＋纯函数构建器：`RelayTrajectory.build(run:events:)` 把 `RelayRun`／`RelayEvent` 变成 `lanes`（你／总调度／执行员工／质检／复审，按流水线顺序，执行员工按任务里的顺序）＋`nodes`＋`edges`；`RelayTrajectoryLayout` 给车道宽 112、行距 34、节点 100×22、表头 32 的坐标公式。不依赖 SwiftUI，可单测 |
| `Sources/Relay/RelayTrajectoryPanel.swift`（新增） | 面板：表头“轨迹 · N 条车道 · M 步”、车道表头、`Canvas` 画车道虚线与连线、`ForEach` 叠放胶囊节点；节点多时自动滚到最新一步，车道少于面板宽度时水平居中 |
| `Sources/Relay/RelayRunThread.swift` | 会话页改成左右并排（对话＋轨迹面板），面板宽 352（三条 112 车道＋两侧等边距）；顶部新增“轨迹”开关；点节点把对话滚到对应那一段并高亮该节点 |
| `Tests/RelayCoreTests/TrajectoryTests.swift`（新增） | 11 项：目标落在“你”车道、车道按流水线排序且丢掉空车道、同一轮连续事件并成一个节点、同一员工换子任务另起节点、追加要求进“你”车道、目标与首条同样内容不重复显示、无归属的状态行不算步骤、标题优先用子任务名否则用步骤类型、连线串起全部节点、只有最新一步在跑、坐标公式 |
| `Sources/RelaySmoke/RelayUIFixture.swift` | 夹具补了总调度一轮（拆解＋写 plan.md）与执行员工的一次测试，让轨迹出现跨车道接力 |

**规则**（都写在 `RelayTrajectory.swift` 里，界面只画）：

- 分组口径与对话页的“一轮”一致：同一员工、同一子任务的连续事件并成一个节点；`error` > 测试 > 工具 > 回复 决定节点类型；详情取最后一条回复的首行。
- 目标先落在“你”车道；如果第一条指令和目标是同一句话，只显示一次。
- 用量行和没有员工归属的状态行不算步骤。
- 没有节点的车道不显示（否则会空出一堆列）。
- 只读：面板不改任何状态，点节点只做滚动；不新增存储字段，全部从已有事件推导。

**验证**：

| 项目 | 结果与证据 |
| --- | --- |
| 原生测试 | `swift test`：**132 项 / 9 个套件全部通过**（21.3 秒），其中新增 `Relay trajectory` 11 项 |
| 构建 | `swift build` 通过 |
| 浅深色布局 | `RelaySmoke ui-fixture` + `--ui-test --render-fixture` 生成 30 张 PNG，新增 `light-thread-calm.png`／`dark-thread-calm.png`（会话页加无遮挡的轨迹面板）。核对：三条车道标题与副标题、四枚节点、跨车道曲线、两侧留白对称（左右各 13–14 pt） |
| 真实窗口 | **未做**：本轮没有屏幕录制权限，也没有在真实窗口里点节点试滚动；点击跳转只有代码路径，没有实测 |

**给下一位的提醒**：

1. 会话页的 `-thread` 截图里必然压着“需要你确认”卡片，看轨迹面板要用 `-thread-calm`（渲染器会先把夹具里等待回答的任务收口）。
2. 离屏渲染有已知失真：窗口底色与卡片底色会被压成同一层灰（约 `#C7C7C7`），**颜色不可信、几何可信**。判断配色要看像素值，不要看放大图。
3. 第一版不做返工分支（`attempts`／`round` 现在只是同一列里的新节点）、不做项目群汇总和时间轴回放。要继续做，先改 `RelayTrajectory.build`，别在视图里加逻辑。
4. 本机构建环境这轮有两处坑：`swift build` 在沙箱里会**假装成功但不落盘**（二进制时间不变），必须无沙箱执行；而且命令行工具链的 SDK 里没有 `libSwiftUIMacros`，用 `/Library/Developer/CommandLineTools` 会报 `@State` 找不到 `SwiftUIMacros` 插件，要 `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer` 再 `xcrun swift build`。

### 2026-11-02 · 会话图例、轨迹事件与 Lancer Light UI（R38）

续接“设计知识库 UI 布局方案”聊天中的用户确认：保留任务会话右侧轨迹图，顶部增加可展开的“图例 · 轨迹事件”，复用 Lancer 光线效果。

| 位置 | 本轮实现 |
| --- | --- |
| `Sources/RelayCore/Trajectory/RelayRunTimeline.swift` | 会话与轨迹共用一次事件分组；阶段状态行结束前一轮，节点 ID 取首事件，历史加载不重命名现有节点；排除其他任务和重复事件 |
| `Sources/RelayCore/Trajectory/RelayTrajectory.swift` | 图和事件列表来自同一投影，每个事件保留对话定位 ID；连线表示记录顺序，不冒充依赖关系或 Git 提交 |
| `Sources/RelayCore/Trajectory/RelayTrajectoryEvent.swift` | Lancer 16 类图例加本机 6 类基础事件；映射有依据的工具／修改／错误、模型切换、交接、等待和重试；未知类型保持普通记录 |
| `Sources/Relay/RelayTrajectoryPanel.swift` | 顶部图例展开／收起，轨迹与事件切换、类型与内容筛选；点车道聚焦员工，点节点或事件定位对应对话 |
| `Sources/Relay/RelayRunThread.swift` | 共享分组、定位高亮与滚动请求；历史加载完成后才建立动效基线，向上阅读时不强制跟随新内容 |
| `Sources/RelayCore/Trajectory/RelayLightGeometry.swift`、`Sources/Relay/RelayLightEffects.swift` | 原生移植稳定贝塞尔路线、飞线拖尾、发射圈、到达圈、运行边框和选中关联线；只向可见锚点发射，最多同时 4 条飞线，支持减少动态效果，非活动窗口停止动态效果 |

**本次收尾修复**：原 `RelayLightTracker` 只记住上一份投影，旧节点暂时消失后重新出现会被当成新增。新增 `returningHistoryDoesNotReplaySeenNodes` 先复现两处失败，再将已见 ID 保留到当前视图生命周期结束；新事件仍可播放，恢复的历史不会重播。修复前日志为 `.build/knowledge-ui-20261102/returning-history-before.log`。

**复用来源**：Lancer `4dd8fe7134cd663a85f9a815ad90bb2685760da9` 的 `packages/light-ui`；5 个源码文件、README、LICENSE、NOTICE 共 8 项 SHA-256 核对一致。原始文件在 `third_party/lancer-light-ui`，MIT 许可与 NOTICE 随应用打包并逐字节核对。GitTree 的 16 类标记参照同版本 `process-tree.tsx`；登记见 `docs/source-provenance.md`。

**验证**：原生 142 项／10 套件通过（20.905 秒），根目录 `npm run verify` 的边界／许可／类型检查及 163 项测试通过。轨迹专项覆盖共享定位、阶段分隔、重复与跨任务事件、空车道、事件类型证据、运行节点；光线专项覆盖稳定路线、进度、零距离、移动锚点、历史基线、突发上限和旧节点重现。最终签名包、构建号、校验和、30 张浅／深色截图与日志见 `.build/knowledge-ui-20261102/`；图例和事件列表为 `screenshots/*-trajectory-legend.png`、`*-trajectory-events.png`。

**保持的边界**：图例里缺少真实记录的类型显示零；普通测试输出不写成测试通过，提交／检查点／分叉／合并等图例的存在不代表对应执行能力已经接通。返工分支、项目群汇总和时间轴回放仍未实现。实际窗口点击与实时飞线观感因 Mac 锁屏未验收，离屏渲染不代替这两项。代码未提交、未推送。

### 2026-11-02 · 输入 @ 选员工（第一期）

**纯函数。** `Sources/RelayCore/Workforce/RelayMention.swift` 新增 `RelayMention`：从光标前的文本识别“@查询词”，按中文名、全拼或拼音首字母过滤；替换时保留光标后的文本；从消息里解析 `@名字`／`@id`，邮箱形式的 `@` 不触发。SwiftUI 的 TextField 不暴露光标，界面用一次编辑的公共前缀／后缀推断位置，纯函数也可直接接收光标。

**浮层。** `Sources/Relay/RelayMentionPicker.swift` 新增 `RelayMentionPicker` 和 `RelayMentionModifier`。候选在输入框上方以普通卡片出现，不用 popover 或 sheet；每行显示头像、职责、连接和实时状态，支持 ↑↓、回车、Tab、Esc 和鼠标点击，标题使用 Phosphor 的 `at`，选中底色是中性灰。

**接入。** 任务群聊（`RelayTeamView`）、协作区群聊（`WorkbenchChannels`）、私聊（`WorkbenchPeople`）和项目会话底部输入栏（`RelayRootView` 的 `RelayInstructionBar`，`RelayRunThread` 复用）都接入了同一组件。任务群聊和项目会话选中后同步原有 `RelayPillMenu` 的 `recipient`；私聊和协作区群聊把 `@名字` 写回要求，沿用现有派发点名逻辑。原有收件人下拉、附件、图片和拖放保留。

**验证。** `RelayMentionTests` 6 项覆盖查询识别、中文与拼音过滤、替换保留后缀、光标推断、点名解析、邮箱排除和选中后的群聊路由。`RelayCoreTests` 230 项／18 套件、`RelaySessionTests` 12 项／3 套件全部通过；签名包版本 1.1.0、构建号 `20261102173552`、`codesign --verify --deep --strict` 通过。截图和日志见 [2026-11-02 报告](/Users/dragonfly/codeproject/Dravion/docs/reports/2026-11-02-knowledge-recall-and-mentions.md)。真实窗口里的按键与鼠标点击未验收，原因是没有申请辅助功能／屏幕录制权限。

### 2026-11-03 · Windows 端：本轮不做，留结论与共用第一步

用户提问「这个只适配 mac，是否可以适配 win 端」，回答后决定本轮不投入，写进 [ADR-041](../decisions.md) 备用。

**结论。** 现在不能直接适配，卡的是界面不是逻辑。`Sources/RelayCore` 14,101 行只有 Foundation、CryptoKit、SQLite3 与少量 Darwin／Security 依赖；`Sources/Relay` 112,616 行里有 43 个文件直接用 AppKit、SwiftUI、WidgetKit、Accessibility，另有 Sparkle 自动更新与 WidgetKit 小组件，`Package.swift` 写死 `platforms: [.macOS(.v14)]`。

**三条路线与代价。** A：复用已有的跨平台 Node/TS 栈（`apps/runtime-host`、`apps/orchestrator`、`apps/tool-gateway`），Windows 上补一个本地 runner，界面用 Electron 或 Tauri，把 RelayCore 的规则按对照移植到 TypeScript。B：Swift on Windows 移植 RelayCore 并更换 UI 技术栈，UI 等于重写。C：只做平台客户端（网页端＋Windows runner），与 ADR-029 的「网页端冻结」冲突，要先改那条决策。

**共用第一步。** 无论走哪条，都要先把 RelayCore 的平台依赖抽成协议（钥匙串、文件锁、加密、进程与路径），加 `#if canImport(Darwin)` 分支，让逻辑模块在非 Apple 平台能编译。这一步不动 Mac 版本行为，也不会改变现有测试。

**验证边界。** 这台机器只有 macOS，产不出 Windows 构建。真做时用 CI（windows-latest）或 Windows 机器产真实构建产物才能声称适配，不在文档里写成已通过。

### 2026-11-04 · 排队原因、认证拒绝与真实任务恢复（R18、R29、R37、R43）

旧任务因 Claude 认证 403 暂停后仍持有项目锁，后续任务因此排队，但界面只显示“等待恢复”。本次修复让排队原因可见、可处理；旧占用经应用正常停止，后续 Codex 任务已经恢复并返回真实进展。

实现复用现有调度、项目锁、停止命令和 UI 夹具。`RelayScheduler.blockingRun` 与 `queueWaitReason` 同时用于准入和界面解释，展示占用任务、暂停原因或并发名额；仅在原因变化时写状态事件。`RelayLiveAgentBanner` 增加“查看占用任务”，排队状态不再误用会话等待字段，等待期间不计有效运行预算。

真实恢复另暴露了认证拒绝被错误重试的问题。`RelayRecovery.isSessionFailure` 与 `isTransientFailure` 先排除认证失败，403 正文即使包含 `upstream` 或 `stream disconnected` 也只调用一次并明确暂停。现有项目串行、暂停持锁、停止后等待进程退出及外部调用未确认保护均保留。

最终原生测试由 `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer python3 Scripts/test.py` 完成，测试进程组硬上限 60 秒。RelayCore 316 项／27 套件通过（26.279 秒），RelaySession 12 项／3 套件通过（0.013 秒）。本轮续接核对了最终日志和源码时间，未重复执行已通过的全量测试。关键用例如下。

| 用例 | 结果与边界 |
| --- | --- |
| `authenticationRefusalInsideAStreamDoesNotRetryAsATemporaryFailure` | 通过，0.454 秒；403 包含流错误词时只调用一次，暂停原因为 authentication，非自动恢复 |
| `authenticationPauseExplainsTheQueueAndStoppingItReleasesTheSuccessor` | 通过，3.480 秒；显示旧任务与 403、重复 tick 不刷屏、停止后后续任务成功、原事件保留 |
| `concurrencyLimitExplainsWaitingAndClearsWhenCapacityReturns` | 通过，1.094 秒；不同项目受并发上限约束，名额释放后自动继续 |
| `anUnconfirmedSharedExitAfterStopRestoresTheProjectLock` | 通过，2.102 秒；未知外部调用继续阻塞，并能指出占用任务 |
| `stoppedProcessKeepsProjectLockUntilItExits` | 通过，0.324 秒；停止操作后进程未退出时仍保留项目锁 |

根目录 `npm run verify` 的边界、许可、类型检查和 231 项／28 文件测试全部通过（43.11 秒）。最终包版本 1.1.0，构建号 `20261104162111`；续接时重新运行 `codesign --verify --deep --strict --verbose=2 platforms/desktop/release/Dravion.app`，退出码 0。主程序 SHA-256 为 `184448a6ae1a3bd9c325d10c83f92f915c0c1cd7151e314fdaaf8e5a65c939fa`。

真实窗口与状态观察按 Asia/Shanghai 记录：16:06 正常停止旧任务，保留其记录与文件，后续任务开始；原 Codex App 接入遭服务端“仅接受官方客户端”403，改用已有官方命令行能力，期间遇到 429／503 并明确暂停。17:19:38 点击“继续”后同一任务进入 planning；17:19:58、17:21:12、17:22:57 连续收到真实源码检查进展。验收止于排队解除和恢复输出，原业务任务的移交功能继续独立执行，未宣称其已完成。

可读报告为 [排队故障修复报告](../reports/2026-11-04-queue-blocker.md)。[验证摘要](../reports/assets/2026-11-04-queue-blocker/verification.txt) 保存测试结论、签名、校验和及最小观察记录；[浅色图](../reports/assets/2026-11-04-queue-blocker/light-queue.png) 和 [深色图](../reports/assets/2026-11-04-queue-blocker/dark-queue.png) 为隔离夹具离屏渲染，已逐张查看，只证明文字与布局。真实用户数据库、任务正文和完整运行日志没有复制进仓库。

完整构建日志位于 `platforms/desktop/.build/native-tests.log`、`platforms/desktop/.build/queue-fix-verify.log`、`platforms/desktop/.build/queue-fix-bundle.log`，随构建目录清理。全部改动保留在已有分支 `desktop/scheduler-visuals`，未提交、未推送；续接没有新建聊天或子 agent。

### 2026-11-04 · Codex 授权目录与配置失败暂停（R18、R29、R37、R43）

任务进入执行阶段后，Dravion 把额外可写目录经 `RelayJSON.text` 编码为 JSON，再放入 Codex 的 TOML 配置覆盖参数。JSON 的 `\/` 转义不符合 TOML 字符串语法，Codex 将解析失败的值当成字符串，报 `sandbox_workspace_write.writable_roots` 期望序列。错误发生在启动阶段，每个会话重试 3 次、最多换新 5 次无法改变结果。

`RelayProviders` 改用官方重复参数 `exec --add-dir <目录>`，续接时放在 `resume` 前；只读调用不附加写目录。`RelayError.configuration` 将本地启动配置错误带过失败用量记录，`RelayScheduler.invoke` 在所有重试、换会话和模型错误处理之前一次暂停，保留进度、原会话和诊断，不生成模型不可用记录。MCP 配置检查保留经遮密的退出诊断，非法 JSON、非服务列表和缺失服务名称明确停止；已经启动会话的工具错误继续作为执行错误处理。

新增 `CodexCLITests.swift` 复用真实进程管道、临时 Store、`ScenarioRig` 和既有执行器夹具。修改前目录测试两组均失败（1.265 秒）；修复后针对性 6 项测试、13 组场景通过（5.218 秒），明细如下。

| 用例 | 场景与结果 |
| --- | --- |
| `writableDirectoriesSurviveNewAndResumedCalls` | 新调用、续接 2 组；空格、中文、引号与反斜杠路径原样到达子进程，审批与沙箱约束保持；1.478 秒 |
| `readOnlyStagesNeverGainExtraWriteAccess` | 规划、质检、复审 3 组；无额外写目录，沙箱为只读；0.769 秒 |
| `startupFailuresKeepTheirDiagnostics` | MCP 检查与执行启动，分别覆盖旧版 config.toml 和新版 bootstrap 诊断，共 4 组；1.886 秒 |
| `invalidMCPDiscoveryStopsBeforeExecution` | 非法 JSON 与错误响应结构 2 组；不启动执行；0.771 秒 |
| `anErrorAfterTheThreadStartsKeepsItsExecutionFailure` | 会话启动后的工具诊断不误归类为启动失败；0.250 秒 |
| `configurationFailurePausesOnceAndResumesTheSavedStep` | 第二步配置失败只调用一次，不换会话、不重新规划；保留成功的第一步，修正后续接同一会话完成；0.060 秒 |

`python3 Scripts/test.py` 通过，RelayCore 322 项／28 套件（27.077 秒）、RelaySession 12 项／3 套件（0.011 秒），测试进程组硬上限 60 秒。根目录 `npm run verify` 的边界、许可、类型检查和 231 项／28 文件测试通过，整次命令 17.36 秒。没有修改此前排队解释与 403 处理逻辑，相关回归包含在本轮全量测试中。

真实 CLI 无模型检查覆盖 ChatGPT.app 自带的 `0.166.0-alpha.6` 和 Homebrew 的 `0.166.0`。两个版本的旧目录覆盖参数均退出 1 并报 expected a sequence；本机原配置的 MCP 服务列表正常读取，新调用与续接的 `--add-dir` 参数语法均通过。Python 标准 TOML 解析器也验证了旧转义非法、正常数组可解析。这些检查不改写用户配置，不代表模型已执行文件写入。

`DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer python3 Scripts/bundle.py` 成功，包版本 1.1.0、构建号 `20261104211220`。对最终包重新执行 `codesign --verify --deep --strict --verbose=2` 退出 0；主程序 SHA-256 为 `1570659c7304da97228f61f6f42bc5ea752d0780b65ceb6051233ebe0e7dff1c`。

真实恢复按 Asia/Shanghai 记录：经原生 UI 正常退出旧版，确认进程退出后启动新版；21:18:26 对原任务点击“继续”，21:18:27 从已保存的 execution 阶段启动 executor 调用，21:18:28 建立真实 Codex 会话，21:21:34 收到开始处理原“基线与隔离验证入口”子任务的实际工作说明。

21:21:39 只读核对：同一任务保留 7 个步骤（1 个运行、6 个待执行）及 5 个授权目录，原记录 28 次调用增加为 29 次，模型仍为客户端配置的 gpt-6-astra。当前发布包启动的 Codex 子进程确有 5 个 `--add-dir`，没有旧 `writable_roots` 覆盖参数。恢复通过应用正常命令完成，未手改任务数据库、配置或进度。

随后遇到新的上游阻塞：21:24:08 Codex 返回 HTTP 429，应用按原策略自动暂停；21:25:10 续接同一会话，21:25:17 再次限流，下一次自动恢复定在 21:26:17。应用保留进度等待服务端接受请求，原业务任务尚未完成；目录类型错误没有再出现。具体观察见[真实恢复记录](../reports/assets/2026-11-04-codex-writable-roots/recovery.txt)。

21:27:14 最后核对时，自动续接后的任务状态为 executing／execution，最新调用仍在运行且尚无错误记录；7 个步骤与 5 个授权目录均保留。这是本轮的执行状态观察，原业务任务完成与否继续以其后续记录为准。

可读报告为 [Codex 启动故障修复报告](../reports/2026-11-04-codex-writable-roots.md)，持久证据为[验证摘要](../reports/assets/2026-11-04-codex-writable-roots/verification.txt)和[真实 CLI 参数检查](../reports/assets/2026-11-04-codex-writable-roots/cli-parsing.txt)。完整日志在 `platforms/desktop/.build/codex-writable-roots-*.log` 与 `platforms/desktop/.build/native-tests.log`，随构建目录清理。未复制用户配置、凭据、数据库或完整运行日志；改动保留在原分支，未提交、未推送。


### 2026-11-04 · 进行中移交第一期基线（s1-p1-baseline，Codex）

本轮只交付任务 4C0C09BF-E1F4-42E0-9DFC-3E5DCE6BEBED 的基线子任务，关联 R18、R19、R21、R23、R26、R29、R38。真实进行中移交、18:00 切换与第二期实现均未验收，未修改生产行为。

固定分支 desktop/scheduler-visuals、HEAD 39c72810e674be3d0eed98c057410423a62fafff，保存原有 18 个修改或未跟踪文件的 SHA-256，包括排队及 Codex 启动修复。为 DeepSeek、WorkBuddy、UI、API、工作时间建立五组仓库外项目、独立 data 及证据分工；DeepSeek 只写项目，Codex 负责归档。基线及写入前保存检查见 [baseline.json](../reports/assets/2026-11-04-handoff-phase1/baseline.json) 和 [保存检查](../reports/assets/2026-11-04-handoff-phase1/checks/baseline-verification.json)。

本次在 21:44（Asia/Shanghai）执行现有 RelaySmoke probe-client：DeepSeek 退出 0、3.361 秒，仅证明 CLI 版本检测；WorkBuddy 退出 1、0.028 秒，原文“Dravion 还没有辅助功能权限。请在 系统设置 → 隐私与安全性 → 辅助功能 里打开 Dravion，然后重新检测。”桥响应为 E_ACCESSIBILITY_REQUIRED。辅助功能与屏幕捕获预检均为 false；/bin/ps 被沙箱拒绝。模型调用数 0，未启动测试 GUI 或浏览器。命令和原文见 [preflight.json](../reports/assets/2026-11-04-handoff-phase1/preflight.json)。

既有包版本 1.1.0／20261104211220，主程序 SHA-256 1570659c7304da97228f61f6f42bc5ea752d0780b65ceb6051233ebe0e7dff1c；本次 codesign --verify --deep --strict 返回 1、CSSMERR_TP_NOT_TRUSTED，不能复用旧的签名通过结论。未构建、重签名、发布或重启日常应用。

源码核对确认 canReassign 与 reassignTask 均限制 running；工作时间候补与提前 10 分钟在 invoke 新调用前检查。真实默认员工 DeepSeek 工作日 09:00–18:00、候补 WorkBuddy；WorkBuddy 显式模型 deepseek-v4.1-flash 不命中保存的 workbuddy::@default 时段。当前运行快照未变更，18:00 已过，下一工作日观察只写为建议，未预约。源码摘录及哈希见 [source-evidence.json](../reports/assets/2026-11-04-handoff-phase1/source-evidence.json)。

本子任务不重复全量回归，不以历史测试计本期通过；npm run verify 与原生 Scripts/test.py（单测进程组 60 秒上限）留给 s1-p1-checks。报告为 [第一期基线报告](../reports/2026-11-04-handoff-phase1.md)，入口和文件探针输入见 [复现说明](../reports/assets/2026-11-04-handoff-phase1/probe-runbook.md)。本轮没有提交、切分支、推送、部署或写知识库／收件箱。

### 2026-11-05 · WorkBuddy 界面读取报错与完成状态修复

本轮关联 R18、R26、R29、G3。用户报告重复出现“读不懂当前 WorkBuddy 界面”。旧实现把 `E_UI_TOO_LARGE`、`E_UI_UNSUPPORTED` 和 `E_UI_CHANGED` 合并成同一句提示，原截图本身不足以辨别具体错误码。

实机检查 WorkBuddy 5.9.3 的同一个已完成任务：收起执行过程时 621 个节点，`busy=false, finished=true`；展开后 781 个节点，变成 `busy=true, finished=false`。外层是 `cr-collapse--completed`，内部历史工具行是没有完成标记的 `cr-collapse--compact-process`。检查结束恢复原先的折叠状态，没有发送模型消息。

根因是桥在提取回答时排除执行过程，却在建树时完整读取其后代，同时把每一层折叠行都纳入运行状态判断。修复在 `cr-collapse` 保留外层节点并停止遍历其详情；正文的 70 层／20,000 节点限额、超时、无关网页隔离、停止按钮和页脚判定仍保留。三个错误分别保留可操作提示与原始代码，页面等待失败不提示无条件重发。

新增独立 `WorkBuddyBridgeTests`，合成输入调用生产 `readTree` 和 `readView`，不依赖真实辅助功能权限。8 项用例如下，修复前前 3 项和最后 1 项失败，修复后全部通过：

- `expandedCompletedProcessDoesNotKeepConversationBusy`
- `deeplyNestedToolOutputDoesNotPreventReadingTheAnswer`
- `largeToolOutputDoesNotConsumeTheConversationNodeBudget`
- `runningProcessStillBlocksCompletionEvenWithAFooter`
- `completedProcessStillNeedsAFooterAndNoStopButton`
- `embeddedWebPagesAreNeverTraversed`
- `oversizedConversationContentStillFailsExplicitly`
- `uiFailuresKeepDistinctActionableDiagnostics`

`python3 Scripts/test.py` 最终退出 0：桥测试 8 项／0.010 秒，界面与会话测试 12 项／0.008 秒，RelayCore 322 项／25.413 秒，总计 342 项；单测进程组硬超时 60 秒。第一次与平台验证并行运行时既有 `gracefulTimeoutKeepsItsTimeoutReason` 失败，未经代码修改的全量重跑通过，此记录不隐去首次失败。

`npm run verify` 退出 0：boundaries ok（2 packs），licenses ok（35 sources），类型检查通过，28 个测试文件／231 项通过，测试耗时 15.94 秒。`python3 Scripts/bundle.py` 退出 0，生成 1.1.0／20261105000740，签名严格校验和两个 Info.plist 校验通过。打包桥接器无效请求冒烟返回 `ok=false,error=E_BAD_REQUEST`，未访问真实界面。

源码／二进制 SHA-256、命令与结果摘录见 [validation.json](../reports/assets/2026-11-05-workbuddy-ui-reading/validation.json)，用户截图和说明见 [修复报告](../reports/2026-11-05-workbuddy-ui-reading.md)。完整原始测试／构建日志在 `.build/workbuddy-ui-fix/`，随构建目录清理；长期证据使用前述仓库内文件。未自动重启应用，未重新派发用户任务，真实续跑未验收。原分支和已有工作保留，未提交、未推送。


## 2026-11-05：OpenBot 刘海屏组件（R48）

已将 OpenBot 刘海屏适配到 SwiftUI／AppKit 宿主，提供屏幕顶部任务摘要、问题与待处理提醒、未读完成提醒，以及原会话／收件箱定位。菜单“显示”与调度设置共用显示开关；空闲显示和外接屏显示可配置。此记录只覆盖 R48，不改变其他 D／FE 阶段的验收状态。

四个原生文件位于 `platforms/desktop/Sources/Relay/Notch/`。状态投影复用 Store、RelayAttention、收件箱和已有已读状态；优先级为问题、待处理、失败、工作、未读完成、等待、空闲，最多显示三行。等待席位时保留其他实际运行调用，排队不计为执行。点击沿用已有导航，没有新增模型通道、执行器或完成判断。

形状、安全区与交互来自 OpenBot `0406f1b99c09359483a4e62b31afd9d8b2f8b6bc`，八份源码及 LICENSE／NOTICE 原文保存在 [来源目录](../../third_party/openbot-notch/)。10 个文件的 SHA-256 和 Git blob 均与 [固定版本清单](../../third_party/openbot-notch/source-manifest.json) 一致；使用已有授权 `AUTH-20261101-USER`，两份声明随签名应用打包并逐字节核对。

`python3 Scripts/test.py` 退出 0，单测进程组硬超时 60 秒，总计 352 项通过。分组原文如下。

```text
✔ Test run with 8 tests in 1 suite passed after 0.010 seconds.
✔ Test run with 22 tests in 4 suites passed after 0.217 seconds.
✔ Test run with 322 tests in 28 suites passed after 25.149 seconds.
```

其中 `RelayNotchTests` 新增 10 项，全部通过；以下用例覆盖状态、几何与时序，不替代实体屏幕验收。

| 用例 | 验证内容 | 结果 |
| --- | --- | --- |
| `aQuestionInterruptsWorkingWithoutChangingItsSource` | 问题优先于工作，保留来源与原始状态 | 0.006 秒，通过 |
| `failuresAndApprovalsPrecedeWorkAndOnlyThreeRowsAreShown` | 审批／异常优先、摘要最多三行 | 0.006 秒，通过 |
| `queuedAndAutomaticWaitsNeverClaimAnEmployeeIsWorking` | 排队与自动等待不计为员工执行 | 0.006 秒，通过 |
| `activeCallsAreListedEvenWhileAnotherSeatIsPending` | 等待其他席位时仍列出现有调用 | 0.006 秒，通过 |
| `openingAResultClearsOnlyItsExistingUnreadMarker` | 打开结果复用已有已读标记，后续失败重新提醒 | 0.006 秒，通过 |
| `cancelledArchivedAndReadHistoryStayOffTheIsland` | 取消、归档及已读历史不留在面板 | 0.006 秒，通过 |
| `thePhysicalNotchIsPreservedAcrossScaledAndExternalDisplays` | 不同尺寸与屏幕坐标的几何约束（单测） | 0.006 秒，通过 |
| `aQuickPointerPassDoesNotOpenAndReentryCancelsCollapse` | 快速经过不展开，重新进入取消收起（时序单测） | 0.216 秒，通过 |
| `keyboardOpenSurvivesPointerExitAndShutdownCancelsPendingHover` | 键盘展开不受移出影响，关闭时取消悬停任务 | 0.110 秒，通过 |
| `explicitDisplayPreferencesSurviveARestart` | 显示、空闲与外接屏偏好持久化 | 0.005 秒，通过 |

原聊天的全量测试在 `gracefulTimeoutKeepsItsTimeoutReason` 曾失败：`RelayCodexTests.swift:122:9` 等待 `turn/interrupt` 的断言未满足，2.438 秒后失败。本次未改该测试或连接器，完整重跑通过（0.408 秒）；记录此次结果，不宣称已修复其偶发性。前后结论原文均保存在 [验证记录](../reports/assets/2026-11-05-openbot-notch/verification.json)。

根目录 `npm run verify` 退出 0，本次命令设 60 秒硬超时。边界、许可和类型检查通过，28 个测试文件／231 项测试通过，测试耗时 14.63 秒。关键输出如下。

```text
boundaries ok (2 packs checked)
licenses ok (36 registered sources, 3 restricted, 3 authorized)
> tsc -b
Test Files  28 passed (28)
Tests  231 passed (231)
Duration  14.63s (tests 89%, import 9%, transform 1%)
```

`python3 Scripts/bundle.py` 成功生成 `platforms/desktop/release/Dravion.app`，版本 1.1.0、构建号 `20261105085929`。对最终包重新执行 `codesign --verify --deep --strict --verbose=2` 退出 0，输出 `valid on disk` 和 `satisfies its Designated Requirement`；主程序与小组件的 Info.plist 校验均为 `OK`。主程序 SHA-256 为 `9d6561314d84fcf6bf228b4f2b89953f88f131660b770d0a6a72d53687fec666`。

长期证据为 [R48 交付报告](../reports/2026-11-05-openbot-notch.md) 及 [29 张截图和验证记录](../reports/assets/2026-11-05-openbot-notch/)。22 张离屏图由最终签名包重新生成，覆盖浅深色的工作、问题、等待、失败、完成、空闲和设置；7 张真实窗口图使用隔离夹具，验证展开／收起、任务定位、收件箱定位与浅深色布局。真实捕获的 JPEG 已按解码像素转存 PNG，逐张比对像素一致。

真实窗口通过独立测试应用 `local.relay.notch-check` 检查，数据与日常任务隔离，所有连接器为 `/usr/bin/false`。菜单关闭／开启和调度设置同步已观察；没有发送模型请求、回答问题或执行审批。展开后收起的疑点经临时诊断确认为面板外鼠标点击触发，诊断已移除，相关两份源码与此前测试及签名构建使用的内容逐字一致。

已正常退出旧版并启动本项目的最终签名包，确认“显示”菜单存在两个刘海入口，面板显示“已就绪”，可以展开与收起。精简后的 [新版菜单](../reports/assets/2026-11-05-openbot-notch/live-release-menu.txt) 和 [新版面板](../reports/assets/2026-11-05-openbot-notch/live-release-panel.txt) 不含用户业务正文。隔离验证进程均已退出，最终新版保持运行。

实体摄像头遮挡、不同缩放的现场观感、多屏热插拔与纯鼠标悬停尚未实机验收。当前窗口验证使用无刘海模式，控制工具无独立 hover 动作；对应几何与悬停测试不能记作这些硬件项目通过。复核步骤见报告第 6 节。OpenBot 的浮层内回复／审批、服务器筛选、表情轮播和尺寸调节未移植，操作继续由 Dravion 原会话与收件箱承担。

完整日志为 `platforms/desktop/.build/notch-continuation-native-tests.log`、`notch-continuation-root-verify.log`、`notch-continuation-bundle.log`、`notch-continuation-render.log`；之前失败的日志为同目录下 `notch-final-native-tests.log`，这些均随构建目录清理。长期验证记录已摘录结论，并保存源码、声明、截图与日志哈希。工作保留在 `desktop/scheduler-visuals`，原有改动保留，未提交、未推送。

## 2026-11-05：WorkBuddy 会话定位与恢复读取（R18、R26、R29、G3）

上一条 WorkBuddy 修复覆盖了执行历史超限及完成误判，未验收真实失败后的定位与恢复。此次用户再次报告同一句错误，核对其截图为 2026-11-04 22:26 的历史记录；同时复现了仍未修正的侧栏项目识别、自动标题关联和发送状态恢复问题。

### 现场与根因

WorkBuddy 5.9.3 的任务卡片把标题放在内部 group，原桥只找按钮直属文字，并可能退回其他项目的同名卡片。原任务的登记标题有 1,770 字，是最初发送的完整消息；WorkBuddy 后来生成了 14 字正式标题。登记标题与当前 1,751 字用户消息去掉空白和 FEFF 后完全相等。

侧栏收起时，桥能读出回答，却把项目返回为空。旧连接器只比较前 60 字、连续完成判定可能只观察到一次完成，还会吞掉最多 40 次读取错误；发送后没有持久化待读状态，恢复可能再次发送。

桥现在按 `conversation-list-content` 内项目 section 识别嵌套 `conversation-agent-card`，用选中卡片确定项目，缺少项目时按需通过 AX 展开侧栏。导航等待原消息加载；发送前再次核对项目、完整原消息、轮次、模型及草稿。重名和未知结构明确失败，不跨项目选择。

连接器在调用发送桥之前原子保存 `PendingTurn`，只在确认尚未发送的失败时清除意图。旧标题迁移要求项目、完整消息及说明文件目录均相符。恢复只读原消息，连续两次完成且回答一致才交付；临时读取错误最多三次并逐次记录。外部执行未确认时沿用调度器项目锁，进程重启也保留保护与具体错误。

### 回归原文与用例

初始针对性回归在旧实现上有 3 项用例、5 个断言失败。最终针对性测试为桥 14 项、连接器 13 项，均通过。桥新增的项目归属、完整消息、模型限制、导航和提交前检查用例与原 8 项读取用例共同运行。

连接器的 13 项用例如下，真实子进程使用合成桥响应，且夹具在收到发送请求时检查发送意图已经落盘。未读取模型账户或调用模型。

- `renamedTaskNeedsTwoConsecutiveCompletedReadings`
- `interruptedObservationResumesWithoutAnotherSend(stage:)`：分别验证读取错误和回执丢失。
- `aProvenPreSendFailureDoesNotLeaveAnUnconfirmedTurn`
- `continuingATaskPassesThePreviousTurnToTheFinalSendCheck`
- `lostOrCorruptSessionRecordsNeverCreateReplacementTasks`
- `anotherScopeCannotOverwriteAnUnreceivedResponse`
- `aLegacyInitialTitleRecoversItsExactBriefWithoutSending`
- `recoveryWithoutAPendingResponseCannotSend`
- `anotherConversationOrTurnCannotSupplyTheResult(changed:)`：项目、消息、轮次三种变化。
- `temporaryReadFailuresAreBoundedAndVisible`
- `cancellingObservationPreservesTheExternalTurn`
- `anUnreceivedWorkBuddyResponseKeepsTheSchedulerProjectLock`
- `restartingDuringWorkBuddyExecutionStillRequiresReconciliation`

`python3 Scripts/test.py` 最终退出 0，总计 371 项。原文如下，单测进程组硬超时 60 秒。

```text
✔ Test run with 14 tests in 1 suite passed after 0.011 seconds.
✔ Test run with 22 tests in 4 suites passed after 0.217 seconds.
✔ Test run with 335 tests in 29 suites passed after 25.589 seconds.
```

首轮全量测试记录 3 处超时失败：WorkBuddy 的读取中断场景和 Codex 的续接参数／只读阶段场景。WorkBuddy 夹具时限由 5 秒改为 20 秒后，其全部用例通过，第二轮仍有 Codex 只读复审场景超时。该非时间用例的夹具同样调整为 20 秒后，全量通过；产品超时策略和单测进程组 60 秒上限均未修改。

`npm run verify` 在 60 秒进程组硬上限内退出 0，原文为：

```text
boundaries ok (2 packs checked)
licenses ok (36 registered sources, 3 restricted, 3 authorized)
> tsc -b
Test Files  28 passed (28)
Tests  231 passed (231)
Duration  14.78s (tests 89%, import 10%, transform 1%)
```

失败与通过的结论摘录、原始临时日志 SHA-256 见 [test-results.json](../reports/assets/2026-11-05-workbuddy-strict-adaptation/test-results.json)。日志原文在 `platforms/desktop/.build/workbuddy-strict-adaptation/`，随构建目录清理；长期证据不依赖这些临时路径。

### 真实恢复、签名与新版运行

真实任务读取返回 2,977 字，`finished=true`、`busy=false`。首页返回、侧栏恢复、展开执行历史及签名桥读取所得回答哈希均为 `068207e6dae61bb8cab1b0c1e5191de4d8df42acd919fbb734148f26e9549165`。

`RelaySmoke workbuddy-recover` 使用仓库外隔离 data，仅复制一个最小旧标题记录，调用真实连接器及真实 WorkBuddy；原业务目录只作为 scope 核对，不写入。恢复后正式标题为 14 字，待读记录仍保留供原调度器消费，隔离 registry 权限 0600。日常 registry 哈希保持不变，发送模型消息数量为 0。最终签名桥原文为：

```text
接回 WorkBuddy 已发送消息的结果；此次只读取，不重新发送。
WorkBuddy 已返回输出 · 2977 字
RECOVERED_RESPONSE characters=2977 sha256=068207e6dae61bb8cab1b0c1e5191de4d8df42acd919fbb734148f26e9549165 model=DeepSeek-V4.1-Flash
```

`python3 Scripts/bundle.py` 退出 0，生成 1.1.0／`20261105111618`。`codesign --verify --deep --strict --verbose=2` 退出 0，输出 `valid on disk` 和 `satisfies its Designated Requirement`；主程序及 Widget 的 Info.plist 均为 `OK`。主程序 SHA-256 为 `28113ef8b9d33c766855c5d0a50bcc411144ac47a1584472932de55fcef8a32d`，WorkBuddy 桥为 `cd9db499b687d1fec980aaab86a736d6a6fc409174a1c5ba0bc4bd1416a9e285`。

退出旧版前，活动任务、未确认调用、运行中调用及未完成员工派发均为 0。旧 PID 20038 正常退出，新 PID 24796 从本项目 `release/Dravion.app` 启动；11:26 的进程与包哈希核对通过。实际点击新版 WorkBuddy“检测连接”，显示原任务标题、实际模型及“检测未发送消息”，见 [live-app-check.json](../reports/assets/2026-11-05-workbuddy-strict-adaptation/live-app-check.json)。

本轮未清除旧错误记录、未修改原业务任务状态、未重跑其其他分支。隐藏在“查看更多”中的不可见任务仍需先在 WorkBuddy 打开，不声明自动展开查找已支持。现场仅验证 WorkBuddy 5.9.3；新发送路径的异常由进程夹具验证，没有用新模型调用代替恢复验收。

同期“添加小组件自由拖动与屏幕边缘吸附”会话修改了刘海组件。其改动完整保留，本报告的测试计数与验收结论对应上述时间和哈希，不涵盖该并行功能。来源、代码、用户截图和长期证据见 [修复报告](../reports/2026-11-05-workbuddy-strict-adaptation.md)。原分支保留，未提交、未推送。

### 2026-11-05：R48 小组件自由拖动与四边吸附

按用户“这个小组件可以自由拖动并自动吸附在屏幕边缘”的要求，完成实现、签名包和自动验证。真实窗口仅完成部分检查；实际鼠标拖动尚未验收，不能将本记录视为 D／FE 硬件验收通过。

#### 实现与来源

`RelayNotchPanel` 在窗口层捕获标题条的按下、拖动和抬起，6 点阈值区分点击与拖动，记录抓取偏移和释放速度。按住时冻结悬停与状态重排，松手吸附屏幕四边，显示帧弹簧可中断；减少动态效果时直接定位，关闭时回收动画。

`RelayNotchPlacement` 统一可用屏幕范围、坐标转换、四边位置和展开方向。边距为 8 点；底部与侧边下半区向上展开。位置按屏幕 UUID、边和沿边比例写入独立显示偏好，设置可恢复默认。拖到另一块已启用屏幕时仍保持每屏一个面板，原任务状态和导航共用既有入口。

复用本机 `~/codeproject/api-use`，GitHub 来源为 `cDragonFly69/DragonFly-API-use`，提交 `0a66c2e9893e2d538ecb148705fd8bc13deb02b9`。`PanelEdge`／`PanelScreen` 使用已导入实现，`FloatingPanelController` 的事件捕获与弹簧方式改编到新面板类，保留 Apache-2.0 版权。以下导入文件与 `Vendor/api-use-source-manifest.json` 的 SHA-256 一致，未修改上游目录。

```text
PanelScreen.swift
49a627328d39b3fe7329c3dd3117645c3dfc9f17f061da8c5a66cc3e9f51dd2c
PanelPlacement.swift
ffb548fc915dfa955deca6268a0caebf0300d58f46f3f6e1d800d1054f83053e
FloatingPanelController.swift
cdef1ffc7d2ef45d861d928c65c4815b86304ecbca8ad02bc6ba480d13dcdf29
```

#### 自动验证

`swift test --skip-build --filter RelayNotch` 在 60 秒进程组硬上限内退出 0，共 21 项，测试正文 0.337 秒，命令 2.795 秒。本次新增的 11 项用例位于 `platforms/desktop/Tests/RelaySessionTests/RelayNotchPlacementTests.swift`。

```text
releasesSnapToAllFourUsableEdges
expansionAndHoverStayInsideEveryDisplayAndKeepTheirDockedEdge
aBottomDockKeepsItsHeaderStillAndOpensUp
aPhysicalNotchIsOnlyUsedAtTheDefaultPosition
displayPositionsSurviveRestartsResizingAndReset
invalidSavedCoordinatesAreRejectedInsteadOfPlacingAWindowOffscreen
draggingTracksTheGripAndACompletedDragNeverBecomesAClick
holdingTheHeaderCancelsPendingHoverAndDoesNotReopenWhileDragging
releaseSpringsSettleAtDifferentRefreshRates
windowCaptureSeparatesClicksDragsAndContentButtons
reducedMotionAndClosingDoNotLeaveAnAnimationRunning
```

首次 `python3 Scripts/test.py` 退出 1，失败为已有 Codex 超时用例没有及时收到中断。原文如下；本次未修改该用例或连接器。

```text
Test gracefulTimeoutKeepsItsTimeoutReason() recorded an issue at RelayCodexTests.swift:122:9:
Expectation failed: try await fixture.waitForMethod("turn/interrupt")
Test gracefulTimeoutKeepsItsTimeoutReason() failed after 2.541 seconds with 1 issue.
```

随后单独运行该用例通过，测试 0.420 秒，命令 2.639 秒。再次全量退出 0，共 382 项；该超时用例在全量中耗时 0.433 秒。所有原生测试进程组均保留 60 秒硬上限，不宣称偶发性已经修复。

```text
Test run with 14 tests in 1 suite passed after 0.010 seconds.
Test run with 33 tests in 5 suites passed after 0.369 seconds.
Test run with 335 tests in 29 suites passed after 25.071 seconds.
```

根目录 `npm run verify` 在 60 秒进程组硬上限内退出 0，命令耗时 16.347 秒。边界、来源许可与类型检查通过，测试原文为：

```text
boundaries ok (2 packs checked)
licenses ok (36 registered sources, 3 restricted, 3 authorized)
> tsc -b
Test Files  28 passed (28)
Tests  231 passed (231)
Duration  14.81s (tests 89%, import 10%, transform 1%)
```

完整名称、退出码、失败与重跑记录、源文件哈希及临时日志哈希保存在 [verification.json](../reports/assets/2026-11-05-notch-drag-snap/verification.json) 与 [verification.txt](../reports/assets/2026-11-05-notch-drag-snap/verification.txt)。原始日志在 `platforms/desktop/.build/notch-drag/`，随构建目录清理；长期证据不依赖这些路径。

#### 签名、视觉证据与验收限制

`python3 Scripts/bundle.py` 成功生成 `platforms/desktop/release/Dravion.app`，版本 1.1.0，构建号 `20261105113040`。最终重新执行 `codesign --verify --deep --strict --verbose=2` 退出 0，主应用和 Widget 的 Info.plist 均为 `OK`。主程序 SHA-256 为：

```text
99de785a701a8eabaa77e3d118c4933d53462d8b597e8ad49721d07ca750f8f4
```

签名包使用独立离屏夹具生成 38 张图：四边展开／收起浅深色 16 张，原默认形态与设置 22 张。选取 20 张离屏图、2 张真实窗口图及 1 张总览进入 [长期截图目录](../reports/assets/2026-11-05-notch-drag-snap/)，逐张尺寸、SHA-256 和性质见 [screenshots.json](../reports/assets/2026-11-05-notch-drag-snap/screenshots.json)。底部向上展开和设置布局已检查；离屏图不证明鼠标交付或多屏硬件行为。

真实窗口使用复制后更改标识、重新签名的隔离应用 `local.relay.notch-drag-check` 和无模型能力的夹具。已观察到显示菜单展开、标题展开／收起、辅助功能移动到左侧及“打开工作台”导航。悬浮窗口的坐标拖动在发送前报 `Computer Use server error -10005: windowNotFoundAtPosition`，顶部 `(1273, 54)` 与左侧 `(148, 697)` 均失败；普通主窗口拖动可执行，尚未确认悬浮窗口定位失败的根因。

收尾时 CUA 两次报告 Mac 锁定，无法自动解锁，因此未继续真实拖动、四边完整浅深色窗口、真实重启位置恢复、设置重置、键盘焦点、系统减少动态效果或多屏／实体刘海验收。原生事件测试直接向面板类发送 `NSEvent`，与 WindowServer 的实际鼠标投递区别记录，不能替代现场验收。

锁屏无法通过菜单退出测试应用，已核实本次测试 PID 36593 的可执行路径，发送 SIGTERM 并确认退出。日常 PID 24796 保持运行；未在无法重新核实调度器空闲时重启它。待解锁后可继续现场检查，确认空闲后再打开新包。

人可读结论见 [拖动与吸附报告](../reports/2026-11-05-notch-drag-snap.md)。保留既有 `desktop/scheduler-visuals` 分支及同期 WorkBuddy 改动，未提交、未推送。

### 2026-11-05：R48 测试浮层遮挡修复

用户反馈顶部文字显示不全。截图中的标题与问题对应 `Smoke/RelayUIFixture.swift` 的测试数据，测试浮层与正式应用的空闲浮层同处默认顶部位置。旧隔离构建 `20261105113040` 现场复核：关闭“Dravion · 界面验证”主窗口后，“等你回答”测试浮层仍存在，形成残留窗口。

`RelayNotchController` 接受默认位置参数，测试模式由宿主明确传入右侧中点，仍复用 `RelayNotchPlacement`。测试浮层窗口标题增加“界面验证”；正式模式沿用原位置。主窗口的 `windowWillClose` 仅在测试模式回收浮层，再在下一轮主循环请求正常退出，保留正式应用的常驻行为。

首轮原生全量 382 项通过。同期其他开发继续修改问题卡及相关测试后，再次运行 `python3 Scripts/test.py`，退出 0，最终为 393 项；其中浮层的 21 项继续通过。三组测试结果为 14、36、343 项，测试进程组硬上限 60 秒。根目录 `npm run verify` 退出 0，28 个测试文件、231 项测试通过，边界、36 项来源许可及类型检查通过；命令耗时 22.323 秒。

`python3 Scripts/bundle.py` 退出 0，耗时 200.436 秒，生成 1.1.0／`20261105133917`，签名与主应用、Widget 属性列表检查通过。该包复制为独立标识 `local.relay.notch-display-check` 并重新签名，分别以浅色、深色和隔离夹具启动。两次都观察到完整的“Codex · 工程师”“等你回答”、任务标题及问题；关闭主窗口后 PID 37422、40200 均自行退出，没有强杀。

同期开发在正式重启前将发行包更新为 `20261105134632`。旧正式 PID 24796 已正常退出，新 PID 43947 运行后一构建；严格签名检查、测试浮层标题及 `windowWillClose`／默认位置编译符号检查通过，正式浮层现场显示完整。两个修复文件与本次已测试补丁一致，原生全量复核也已完成。两个构建的主程序 SHA-256 分别为：

```text
20261105133917  a98af8e65de49e713eceff9be5c2bb5c7846debafc71c2f81b10240ca9177f55
20261105134632  6a408b81713035964912a210833ac789bc89fa09a90db8c97a9a1faea5dc6674
```

原始截图、浅深色真实窗口、正式窗口、逐项截图哈希、测试摘录和进程退出证据保存在 [长期证据目录](../reports/assets/2026-11-05-notch-display-fix/)。本次测试进程已退出，其他任务的验证应用未动。没有把本次窗口检查扩张为多屏／实体刘海／实际拖动验收。人可读说明见 [修复报告](../reports/2026-11-05-notch-display-fix.md)，未提交或推送。

同日按用户追加的“可关闭隐藏、重新打开继续显示”要求，在正式应用核对现有开关。设置中的“刘海屏任务状态”从 `on` 切到 `off` 后，空闲与外接屏选项禁用但保留值；菜单同名开关恢复 `on`，再次关闭后，“展开任务状态”重新创建并展开组件窗口。结束时恢复三个显示偏好为原来的开启状态，并返回“设置 · 连接器与会话”。

这次追加核对没有新增源码改动、构建或应用重启。`RelayNotchPreferences` 通过 `UserDefaults` 保存，已有 `RelayNotchTests.explicitDisplayPreferencesSurviveARestart` 用例在前述 393 项原生测试内通过。操作原文见 [界面状态摘录](../reports/assets/2026-11-05-notch-display-fix/visibility-check.txt)，真实截图及 SHA-256 见 [核对记录](../reports/assets/2026-11-05-notch-display-fix/visibility-verification.json)。

### 2026-11-05：R49 问题背景与醒目回答弹窗

按用户“我都不知道要回答什么，并且回答弹窗不够明显”的反馈，补齐问题背景、选项影响、醒目弹窗与未发送草稿。该任务同时续接 R48 解锁后的现场检查；本轮证据对应构建 `20261105144328`，不覆盖后来并行开发的边缘收起样式。

#### 实现与复用

`RelayUserQuestion` 新增可选 `context`、`optionDescriptions`，保持旧记录可解码；说明数量、类型和长度在同一边界校验。Codex App Server 与 Claude 的问题事件共用 `fromToolInput`，多个问题保留各自背景和选项说明。新增文本进入状态前同样脱敏，回答继续调用 `RelayScheduler.answer`，未改变任务中断、问题身份检查或原会话续接。

`RelayQuestionCard` 统一展示背景、问题、选项、回答和接收员工；选项及澄清入口只填草稿。工作台、会话和任务群使用 `RelayQuestionNotice`；新问题以 `RelayOverlay.Style.attention` 居中显示，点击遮罩不关闭，稍后／Esc 可关闭。未发送草稿按任务 ID 和问题 ID 保存在内存，问题结束后清理。

真实窗口复查发现重复内容视图会竞争焦点，因此问题正文改为单个 `ScrollView`，避免 `ViewThatFits` 同时创建两份回答框。问题弹窗打开时，背景页面禁用输入并从辅助功能树隐藏；关闭后恢复。未加入延时重试或额外的回答／恢复路径。

继续复用原生 `RelayAttention`、`RelayOverlay` 和 Phosphor 图标。已检索本机 DeepSeek Harness 的 QuestionComposer 及 OpenCode question-dock，参考稳定问题标识和草稿保留，未复制 Web 组件；来源登记见 `docs/source-provenance.md`。测试问题增加明确预览标识，不作为真实待办要求用户回答。

#### 测试原文

新增问题模型测试 8 项、背景选择测试 3 项，并扩展已有 Codex 中断与调度器续接用例，覆盖选项说明和新增字段脱敏。新增用例为：

```text
oldSavedQuestionsKeepTheirIdentityAndOptions
questionContextAndChoiceDetailsSurvivePersistence
malformedDescriptionsCannotBeSavedOrLoaded
structuredOutputPreservesDetailsAndRejectsWrongTypes
nativeQuestionsKeepLabelsAndTheirMatchingDescriptions
severalNativeQuestionsKeepEveryDecisionAndChoice
nativeQuestionErrorsAreNotSilentlyDropped
claudeCollectorRetainsDetailsFromTheRealToolEvent
anExplicitReasonTakesPrecedenceOverTheTaskDescription
oldQuestionsShowTheExistingSubtaskWithoutInventingAReason
questionsWithoutACurrentTaskUseTheRealGoal
```

最终 `swift build --build-tests` 退出 0。针对性筛选为 `RelayUserQuestionTests|RelayQuestionContextTests|userQuestionsFreezeCallsAndResumeTheSameSession|aQuestionInterruptsTheTurnAndReturnsToTheUser|RelayNotch`，退出 0，共 34 项，命令耗时 2.994 秒。

```text
Test run with 24 tests in 3 suites passed after 0.263 seconds.
Test run with 10 tests in 3 suites passed after 0.591 seconds.
```

最终两次默认全量均退出 1：第一次 `readOnlyStagesNeverGainExtraWriteAccess(stage:)` 的 reviewer 参数超时；第二次同一用例的 planner 参数以及 `interruptedObservationResumesWithoutAnotherSend(stage:)` 的 read 参数超时。前一用例单独运行退出 0，三组参数均通过，测试耗时 0.426 秒。

未改产品或夹具时限，随后显式串行运行 `swift test --skip-build --no-parallel`，退出 0，共 393 项，命令耗时 39.231 秒。所有测试进程组均有 60 秒硬上限。串行通过不代表默认并发超时已经修复，其原因仍未定位。

```text
Test run with 14 tests in 1 suite passed after 0.015 seconds.
Test run with 36 tests in 6 suites passed after 0.756 seconds.
Test run with 343 tests in 30 suites passed after 36.462 seconds.
```

此前根目录 `npm run verify` 退出 0，命令耗时 16.614 秒；其后只修改原生视图和文档，未重复运行根验证。结果原文如下：

```text
boundaries ok (2 packs checked)
licenses ok (36 registered sources, 3 restricted, 3 authorized)
Test Files  28 passed (28)
Tests  231 passed (231)
```

初次编译曾因新测试的 `#require` 内缺少 `try` 失败，已修正。所有失败、复核、成功结果、源文件哈希和临时日志哈希见 [verification.json](../reports/assets/2026-11-05-question-clarity/verification.json)；测试及现场原文摘录见 [verification.txt](../reports/assets/2026-11-05-question-clarity/verification.txt)。完整日志在 `platforms/desktop/.build/question-clarity/`，随构建目录清理。

#### 构建与真实窗口

`python3 Scripts/bundle.py` 退出 0，耗时 188.842 秒，生成 1.1.0／`20261105144328`。严格签名与主应用、Widget 的 Info.plist 检查均退出 0。主程序 SHA-256 为：

```text
6fa69ffb9545891e555dcafb53260105b2bf6e9adea6505528d551170b562948
```

最终隔离副本标识为 `local.relay.question-clarity-final`，取自上述发行包，仅更改测试标识、去除 URL 注册及 Widget 并重新签名。主程序 SHA-256 为 `00a11d0849a9005d76fe28ecd761b7c16f6294e498a0fee3aa8fcfc01717e892`。数据来自显式夹具，所有执行路径为 `/usr/bin/false`。

浅色、深色真实窗口均检查初次聚焦、输入、粘贴、关闭后草稿保留及重新聚焦。浅色还检查选项／澄清仅填写草稿、遮罩点击保持弹窗及 Esc；深色检查“稍后”关闭和主窗口关闭后进程退出。文本实际输入到 `question-answer`，背景输入不在弹窗的辅助功能树内。未向业务任务发送消息。

保存 1 张用户原图、8 张浅深色离屏图、9 张真实窗口图，共 18 张 PNG；每张的构建、尺寸和 SHA-256 见 [screenshots.json](../reports/assets/2026-11-05-question-clarity/screenshots.json)。离屏图覆盖大／小窗口、旧问题和固定入口，只作为布局证据。

#### R48 解锁后补查与应用状态

用户解锁后，最终包的四个辅助功能移动操作均执行成功；四边分别展开，底部内容位于标题条上方。真实鼠标拖动仍被工具的 `windowNotFoundAtPosition((1658.0, 533.0))` 阻挡。另一次工具虽然返回成功，但未观察到面板跟随，未记为拖动通过。多屏、实体刘海、实际拖动后重启恢复及系统减少动态效果仍无现场结论。

本轮最后两个测试 PID 92761、99181 正常退出，焦点检查 PID 75852 也已退出；没有剩余本轮测试进程。重启日常应用前，运行／排队任务、未确认外部调用、运行中调用、打开检查点均为 0，13 个员工派发均为 idle。旧 PID 43947 正常退出，新 PID 5840 启动上述签名包，并返回原连接器设置页；详见 [runtime.json](../reports/assets/2026-11-05-question-clarity/runtime.json)。

打包后另一会话开始修改边缘收起样式，涉及刘海组件、其测试和渲染器；这些文件与打包时的哈希区别已单列，R49 提问核心和弹窗源文件未变。本记录不以本轮截图证明那些后续改动。此前“锁屏、日常应用未重启”的记录是历史状态，本节为解锁后的补充。

人可读说明见 [问题弹窗报告](../reports/2026-11-05-question-clarity.md) 和更新后的 [拖动与吸附报告](../reports/2026-11-05-notch-drag-snap.md)。未改变其他 D／FE 的验收状态，未提交、未推送。

### 2026-11-05：R48 贴边细条与显示恢复

按用户“稍微突出一点、不要遮挡视线”的追加要求，移除停靠区域额外的 8 点边距。侧边收起为 6 × 96 点，上下边为 96 × 6 点，命中区向屏幕内扩到 20 点；物理刘海默认位置仅在摄像头下方增加 6 点。悬停 300 毫秒或点击展开，关闭时清理悬停状态。停靠位置按细条中心计算，不随任务文案及空闲状态变化。

#### 来源与修改范围

继续使用 api-use `0a66c2e9893e2d538ecb148705fd8bc13deb02b9`，复用 `DockBerthShape`，参照其细条及命中区尺寸；尺寸由 `RelayNotchLayout` 固定管理，不受额度组件的缩放偏好影响。`UsageDockView.swift`、`PanelScreen.swift`、`PanelPlacement.swift`、`FloatingPanelController.swift` 均与导入清单哈希一致。没有新下载或执行第三方源码。

修改范围为四个浮层源码文件、渲染器及两个测试文件。源文件哈希、上游哈希和相对开始时备份的补丁分别保存在 [verification.json](../reports/assets/2026-11-05-notch-edge-peek/verification.json) 与 [source-changes.patch](../reports/assets/2026-11-05-notch-edge-peek/source-changes.patch)。`RelayNotchPanel.swift` 和快照投影没有在本轮改动。

#### 自动验证

`python3 Scripts/test.py` 退出 0，测试进程组有 60 秒硬上限；三组分别为 14 项／0.010 秒、40 项／0.335 秒、343 项／25.718 秒，共 397 项。浮层相关共 25 项，下列四项为本次新增回归。

- `parkedPanelsLeaveOnlyASlimHandleAndDoNotMoveWhenTasksChange`
- `defaultPlacementHugsTheTopWithoutCoveringCameraOrNeighbouringMenus`
- `anOpenedPanelAlwaysContainsTheHandleThatTriggeredIt`
- `closingAHoveredPanelAllowsTheNextHoverToOpenItAgain`

首次 `swift test --skip-build --filter RelayNotch` 在物理刘海测试中出现四个旧宽度断言失败；该用例原本要求收起状态比摄像头更宽，已调整为收起等宽、展开更宽。之后上述原生全量通过。原始失败日志保留在 `platforms/desktop/.build/notch-edge-peek/targeted-tests.log`，哈希已记入长期元数据。

`npm run verify` 退出 0，28 个测试文件、231 项通过，边界、来源许可及类型检查通过。结果摘录见 [test-summary.txt](../reports/assets/2026-11-05-notch-edge-peek/test-summary.txt)。完成时，本轮源码哈希仍与测试后的记录一致。

#### 构建与真实窗口

`python3 Scripts/bundle.py` 退出 0，生成 1.1.0／`20261105151855`；严格签名和主应用、Widget 的 Info.plist 均校验通过。主程序 SHA-256 为：

```text
92535703df80671e98df79772f0f6a82ae58bc0fad189dd8bf1d1fd9457dac19
```

从该包复制并重新签名的独立验证应用为 `local.relay.notch-edge-check`，使用惰性夹具。40 张离屏图覆盖浅深色默认刘海、无刘海、四边及设置；真实窗口分别核对四边收起和展开，共 16 种状态，全部保存原图与辅助功能状态。菜单关闭、设置开启，以及关闭后从“展开任务状态”恢复均已核验；关闭前后位置保留。

浅色 PID 22304、深色 PID 31959 均经应用菜单正常退出，未强杀。正式实例确认执行／排队／等待均为 0 后，旧 PID 5840 正常退出，新 PID 39178 启动上述包；恢复“设置 · 连接器与会话”页面，组件显示“已贴边收起”，显示偏好前后一致。记录见 [release-verification.json](../reports/assets/2026-11-05-notch-edge-peek/release-verification.json)。

真实鼠标拖动仍未验收：右侧细条坐标拖动返回 `-10005 windowNotFoundAtPosition((1509.0, 483.0))`；展开标题的尝试虽返回，却进入主窗口，未保存新的浮层位置。深色实例最小化主窗口后的尝试也未证明拖动成功。四边辅助功能移动与原生事件测试不替代 WindowServer 的真实鼠标投递；工具没有独立 hover 动作，纯悬停、实体刘海遮挡、多屏热插拔及实际拖动后重启恢复没有新增现场结论。

长期图片和逐项证据见 [贴边优化报告](../reports/2026-11-05-notch-edge-peek.md)。本次保留 `desktop/scheduler-visuals` 分支及同期 R49 等改动，不扩张其他 D／FE 的验收状态，未提交或推送。

### 2026-11-05：最新版安装与旧构建清理（R18、R48）

按用户“打包最新的 app，安装在电脑上，并删除之前版本构建产物”的要求，使用当前工作区代码重新执行 `python3 Scripts/bundle.py`。构建退出 0，耗时 10.35 秒，生成 1.1.0／`20261105173049`。本轮没有修改应用源码；853 个构建输入文件在打包前后及清理后 SHA-256 一致，记录于 [source-before.json](../reports/assets/2026-11-05-desktop-install-cleanup/source-before.json)。

#### 安装与启动

签名包移入 `/Applications/Dravion.app`，安装前后主程序校验和一致，未在 `release/` 另留重复最新版。旧实例 PID 39178 在界面确认 0 执行、0 排队、0 等待后正常退出；安装版主程序 PID 28939、最终 Widget PID 35343 均从 `/Applications/Dravion.app` 运行。

真实“关于 Dravion”窗口显示 `版本1.1.0 (20261105173049)`，截图保存在 [installed-about.png](../reports/assets/2026-11-05-desktop-install-cleanup/installed-about.png)。查看后关闭“关于”窗口并返回工作台，任务历史仍可见，执行／排队／等待均为 0。

安装与清理后重新执行 `codesign --verify --deep --strict --verbose=2 /Applications/Dravion.app`，退出 0。主应用与 Widget 的 `Info.plist` 均返回 `OK`，构建号一致。主程序 SHA-256 为：

```text
2dc0626de0df362e0d5f3be0b3228a65568aa68facda135df3703dec19e1eac1
```

签名原文见 [final-signature.txt](../reports/assets/2026-11-05-desktop-install-cleanup/final-signature.txt)，构建结果见 [build-summary.txt](../reports/assets/2026-11-05-desktop-install-cleanup/build-summary.txt)。Xcode 报告本机 iOS CoreSimulator 版本过旧；macOS 主应用、Widget 构建及严格签名仍成功完成。本轮未重复执行测试，沿用上一节已完成的 397 项原生测试和 231 项仓库测试，不新增交互验收结论。

#### 清理范围与空间

清理前按 Bundle ID、构建号、目录用途及进程路径核对，目标中没有正在运行的应用或构建。删除 29 个旧原生应用包以及相关 Swift、Widget、临时签名和验证缓存，覆盖 15 处生成目录。具体路径与每个旧包的版本见 [cleanup-result.json](../reports/assets/2026-11-05-desktop-install-cleanup/cleanup-result.json)。

清理范围包括本仓库的桌面 `.build/`、`release/`、Python 字节码及生成的 Xcode 工程；Dravion-oss 的构建目录；迁移前 agent-console 的原生构建与品牌迁移备份；旧临时导出副本，以及 openbot-capabilities 工作树的桌面编译缓存。已安装最新版、源码、运行数据、打包依赖及报告证据不在删除清单内。

磁盘统计采用字节数原值，GB 按十进制计算。

| 项目 | 结果 |
| --- | ---: |
| 被删除目录的占用总量（`du -sk`） | 15,839,895,552 字节，约 15.84 GB |
| 清理前可用空间 | 409,752,842,240 字节 |
| 清理后可用空间 | 424,911,794,176 字节 |
| 可用空间增加 | 15,158,951,936 字节，约 15.16 GB |
| 既有报告与证据文件哈希未变 | 397 个 |

清理后的 15 个目标路径均不存在，原生 Bundle ID 的现存 Spotlight 结果只有 `/Applications/Dravion.app`，没有从删除目录运行的进程。六个旧 Widget 注册已移除，`pluginkit -m -A -D -v -i local.relay.native.Widget` 仅列出安装版。

首次注销发布备份时，15 个未注册路径返回 `kLSApplicationNotFoundErr (-10814)`。随后读取 LaunchServices 注册表，确认清理路径下已无 Dravion 注册，仅余九个 Sparkle 编译副本，逐一注销成功；新版应用和 Widget 注册成功。保留完整命令结果于 [registry.json](../reports/assets/2026-11-05-desktop-install-cleanup/registry.json)，没有把注销失败写成成功。

最终元数据见 [verification.json](../reports/assets/2026-11-05-desktop-install-cleanup/verification.json)，人可读报告为 [最新版安装与历史构建清理](../reports/2026-11-05-desktop-install-cleanup.md)。保留当前分支与全部已有代码改动，未提交或推送。

### 2026-11-06：交互效果优化（参考 21st.dev）

用户要求参考 21st.dev 的组件和特效优化界面，重点是人机交互。21st.dev 组件是 React + Tailwind，无法直接复用，所以在 `Sources/Relay/RelayInteractionEffects.swift` 用 SwiftUI 原生重写了 7 个组件：聚光卡片、数字滚动、文字扫光、点阵背景、输入框聚焦光晕、按压回弹和带飞出动画的发送按钮，全部遵守减少动态效果。

接入范围只加反馈、不改排版：四处输入栏的发送按钮和聚焦光晕、标题行统计块与 `RelayStatTile`、运行中文字、空状态、圆形图标按钮。新增界面规则第 9 条和 `RELAY_RENDER_EFFECTS` 展示夹具。356 项原生测试通过；真实窗口的悬停与动画尚未打包实测。报告见 [2026-11-06-desktop-interaction-effects](../reports/2026-11-06-desktop-interaction-effects.md)。

#### 补做：表单聚焦、扫光修复与打包

第二轮补上了上一轮没做的三件事。20 处表单输入框（`relayField()`）都加上了聚焦反馈；夹具新增扫光三个时刻的截图后，发现第一版扫光在真实界面里根本不显示——修饰器里的 `content` 被用作遮罩时画成了空白——已改成渐变文字 `RelayShimmerLabel` 并确认浅色、深色可见。签名包 `release/Dravion.app`（构建号 20261106100815）已生成并通过严格签名校验；356 项原生测试在第二次运行时全部通过，第一次有 2 项 Codex 子进程测试超时，与本轮改动无关。真实窗口的悬停手感仍待用户试用。

### 2026-11-06：任务移交纸飞机与群聊合并设计（第一期）

第一期把员工之间的真实移交画成了纸飞机。判定逻辑在 `Sources/RelayCore/Trajectory/RelayHandoffPlaneTracker.swift`，只读 `RelayHandoffTrail` 的 `handoffFrom`；绘制层在 `Sources/Relay/RelayHandoffPlane.swift`，复用已登记的 Lancer Light UI `RelayLightGeometry.curve`／`flight` 和 `relayLightAnchor`，图标是 Phosphor `paper-plane-tilt`。轨迹面板和任务群状态条共用这一层，锚点为 `avatar:<roleID>`；历史不重播，减少动态效果、非活动窗口、锚点缺失或离屏时不发射，空闲时没有帧循环。

轨迹面板在车道标题前加了 16pt 头像作为锚点；任务群把纸飞机层放在会话页整体上，锚点和视口仍取自状态条，避免 60pt 高的状态条裁掉弧线。没有改侧栏入口、页面宽度或布局。离屏夹具、飞行和落点固定帧、浅深色设计稿见 [第一期报告](../reports/2026-11-06-handoff-plane-and-merge.md)。

合并设计写入 [群聊与会话合并设计](../design/2026-11-06-chat-session-merge.md)，包含统一会话页三栏、任务群功能并入、不迁移存储、旧入口跳转和侧栏前后对照。用户于 2026-11-06 确认设计稿第 7 节推荐项，真实侧栏、`RelayNav.primary` 和 `platforms/desktop/AGENTS.md` 已同步为“会话”；实现证据见 [阶段报告](../reports/2026-11-06-session-merge.md)，边界与回退见 [ADR-044](../decisions.md)。

#### 自动验证与打包

`python3 Scripts/test.py` 退出 1，失败在 `swift build --build-tests` 的 SwiftPM manifest 沙箱（`sandbox-exec: sandbox_apply: Operation not permitted`），实际运行 0 项测试。原始输出、构建日志和合并输出分别见 [test-output.txt](../reports/assets/2026-11-06-handoff-plane-and-merge/test-output.txt)、[test-build.log](../reports/assets/2026-11-06-handoff-plane-and-merge/test-build.log) 和 [test-output-combined.txt](../reports/assets/2026-11-06-handoff-plane-and-merge/test-output-combined.txt)。

补充运行 `swift test --disable-sandbox` 退出 0，362 项、32 个套件，360 项通过、2 项 skipped、0 项失败。skipped 是 `aDispatchedRunGoesThroughTheRealServer` 与 `writesTheWorkbenchFixture`；完整输出见 [test-output-bypass.txt](../reports/assets/2026-11-06-handoff-plane-and-merge/test-output-bypass.txt)，计数见 [test-result.json](../reports/assets/2026-11-06-handoff-plane-and-merge/test-result.json)。

直接运行 `Scripts/bundle.py` 也在同一处被沙箱拒绝。使用显式 `DRAVION_SWIFTPM_DISABLE_SANDBOX=1` 后打包退出 0，生成 1.1.0／`20261106111244`；主程序 SHA-256 为 `d38940ca98659cbebd85019054a625086a206318a4d2a9647212554a90462a8d`，严格签名校验通过。日常安装的 `/Applications/Dravion.app` 仍是 `20261105204010`，没有覆盖或发布。证据见 [bundle-output.txt](../reports/assets/2026-11-06-handoff-plane-and-merge/bundle-output.txt) 和 [package-inventory.json](../reports/assets/2026-11-06-handoff-plane-and-merge/package-inventory.json)。

#### 真实移交验证

真实 DeepSeek 调用没有启动：DSH 在 `prepareProfile` 阶段写 `~/.dsh/profiles/headless/cordis.yml` 时返回 EPERM，早于会话建立和模型请求，因此没有可记录的 sessionID、两个真实席位或文件进度。隔离目录、原始错误、时间与未执行原因见 [handoff-live-record.md](../reports/assets/2026-11-06-handoff-plane-and-merge/live/handoff-live-record.md)。

调度器探针用真实 `RelayScheduler` 验证了两段状态：running 子任务被拒绝，原文是“这项子任务正在执行，等它结束或先暂停任务再改派。”；暂停后的同一子任务移交给 `deepseek-engineer~2`，写入事件 `35459271-1CD1-4C07-8090-E7007DB0E2C8`，`handoffFrom` 是 `deepseek-engineer`。探针不注册模型执行器，`modelCalls` 为 0，不能当成两个 DeepSeek 会话的真实验证。界面点击未执行，running 子任务本来就没有改派菜单，AppleScript 也在点击前返回权限违例 `-10004`。WorkBuddy 全程没有启动、检测或调用；时段键问题只记录、不处理。

第一期到此停下。后续 2026-11-06 用户确认设计稿第 7 节推荐项，第二期 A 已实现，见 [阶段报告](../reports/2026-11-06-session-merge.md)；工作区仍未提交、未切分支、未推送。

### 2026-11-06：第二期 A 统一会话页（R29、R30、R38）

第二期 A 把外层侧栏的“群聊”原位换成“会话”，私聊、常驻群和项目任务进入同一个三栏页面。左栏由 `RelaySessionSelection.sidebar` 分组，中间复用员工私聊、常驻群和 `RelayTaskGroupChat`，项目任务可在“群聊”和“过程”之间切换，过程仍用 `RelayRunThread`；右栏只有一个轨迹面板和成员卡。旧 `.work(.channels)`、`RelaySection.thread`、`channelID`、`taskRunID` 保留为兼容跳转，选择状态只存视图层与 UserDefaults，不迁移消息、任务、事件或附件。

用户于 2026-11-06 确认设计稿第 7 节推荐项：会话替换群聊、项目任务保留两处入口、默认恢复上次选择。`platforms/desktop/AGENTS.md` 已同步为现状，`docs/decisions.md` 新增 ADR-044 说明 R30／ADR-036 边界和回退办法。

`python3 Scripts/test.py` 默认在 SwiftPM manifest 沙箱退出 1，实际运行 0 项；显式 `DRAVION_SWIFTPM_DISABLE_SANDBOX=1` 后退出 0，379 项、35 个套件，2 项 skipped、377 项通过、0 项失败。`release/Dravion.app` 为 1.1.0／`20261106143754`，严格签名校验通过；`/Applications/Dravion.app` 仍是 `20261105204010`，没有安装、替换或发布。原始输出和打包后夹具截图见 [第二期 A 报告](../reports/2026-11-06-session-merge.md)；测试原文见 [test-output.txt](../reports/assets/2026-11-06-session-merge/test-output.txt) 与 [test-output-opt-in.txt](../reports/assets/2026-11-06-session-merge/test-output-opt-in.txt)。

下一阶段是第二期 B：进行中子任务立即移交，再做定时移交。

### 2026-11-06：高收藏交互核对与 Windows 首版（R53、R54）

本轮核对 21st.dev 收藏量后，保留 Spotlight Card（9050）和 Liquid Glass Button（6804）的视觉参考，导入 MIT Shining Text（1601）原文与许可。选择范围是适合任务界面的同类交互，不宣称采用全站收藏第一；零收藏或未知收藏不新增。来源、精确整数、排除理由和截图性质记在 [selection.json](../reports/assets/2026-11-06-desktop-ui-windows/selection.json)。

原生改动集中在 `RelayInteractionMotion.swift`、`RelayInteractionEffects.swift`、`RelayFixtureRenderer.swift` 和 `Scripts/bundle.py`。统一减少动态、减少透明度与窗口活动状态；聚光半径有界，发送按钮增加细微内缘高光；保留既有扫光与表单组件。实际窗口复核发现 NSHostingView 没有 SwiftUI Scene 活动状态，改用 AppKit 的 `controlActiveState` 后聚焦光晕正常。夹具只能额外加强辅助功能限制，不能取消用户系统设置。

本轮 `python3 Scripts/test.py` 退出 0，2026-11-06 10:15 的原文为 `Test run with 356 tests in 31 suites passed after 26.848 seconds.`，测试进程组硬超时 60 秒。随后辅助功能夹具遇到系统 EnvironmentValues 只读键编译错误，改为独立预览键；打包及离屏渲染通过。根 `npm run verify` 退出 0：边界和许可检查通过，28 个测试文件、231 项测试通过，15.30 秒。持久摘要见 [verification-summary.txt](../reports/assets/2026-11-06-desktop-ui-windows/verification-summary.txt)。

真实 UI 使用 `--ui-test`、独立数据目录和 `/usr/bin/false` 连接夹具，未调用用户项目执行器。验证了输入启用发送、清空禁用、Token 卡片打开明细、Escape 关闭以及聚焦光晕；[native-focused.png](../reports/assets/2026-11-06-desktop-ui-windows/mac/native-focused.png) 与 AX 摘录保留原始结果。验证后关闭本次测试进程，没有关闭日常应用。浅深色／减少效果共四张离屏图证明布局与固定视觉状态，不代替真实动画时序验收。

本轮真窗口使用构建 `20261106103506`；共享工作副本随后还有其他任务继续打包，当前目录产物和本轮交互验证版本分别记录在 [artifact.json](../reports/assets/2026-11-06-desktop-ui-windows/mac/artifact.json)，不把其他任务的测试计入本轮数量。

Windows 独立客户端、真实 Electron 冒烟、安装器／ZIP 与未完成的实机验收见 [D-Windows 完成记录](D-windows-client.md)。人可读报告见 [界面与 Windows 首版交付](../reports/2026-11-06-desktop-ui-windows.md)。本轮未安装覆盖日常 Mac 应用，未提交、推送或切分支。

### 2026-11-06：重新打包安装与旧构建清理（R18）

按用户“重新打包并安装在本地，删除之前老版本的构建产物，只保留一个 app”的要求，用当前工作区代码打包 20261106162919，安装前 385 项原生测试通过，替换 `/Applications/Dravion.app`（原 20261105204010）并启动。删除 `release/`（19 个应用包）、`.build/` 与一份旧 Xcode 日志，释放约 8.52 GB，本机只剩一个 Dravion 应用。报告见 [2026-11-06-desktop-reinstall-cleanup](../reports/2026-11-06-desktop-reinstall-cleanup.md)。

### 2026-11-06：WorkBuddy 窗口最小化导致新建任务失败（R18）

用户报告 WorkBuddy 新建任务失败，提示 E_UI_CHANGED。实测原因是 WorkBuddy 主窗口被最小化：桥接程序激活应用后按键没有窗口接收，粘贴落空，核对草稿等满约 7 秒后超时，消息未发出。桥接程序现在动手前先恢复并提前任务窗口，粘贴失败改报 `E_PASTE_FAILED`，恢复不了报 `E_WINDOW_HIDDEN`。最小化状态下实测粘贴 1705 字全文核对通过（未按发送），385 项原生测试通过，新版 20261106185849 已替换安装。报告见 [2026-11-06-workbuddy-minimized-window](../reports/2026-11-06-workbuddy-minimized-window.md)。

### 2026-11-06：WorkBuddy 自动打开后派发（R18、R26、R29，已安装验收）

新增无发送能力的 `prepare`，检测连接和执行均先自动启动／恢复窗口，等待页面、输入框和模型。首次任务从完整目录进入系统文件框，补读 `AXFocusedWindow` 并剪枝文件列表。系统面板忽略 PID 定向按键，现仅在观察到对应面板且应用位于前台时使用系统事件通道；普通输入仍定向发送。发送前校验、单次点击及 pending 恢复保持。

用户解锁后，首次完整派发回读 `WB_AUTOMATION_FIRST_OK`；原会话续接回读 `WB_AUTOMATION_SECOND_OK`。关闭主窗口后，snapshot 报 `E_APP_WINDOW_MISSING`（2.488 秒），prepare 3.155 秒恢复原会话。最终签名桥经窗口最小化后回读 `WB_AUTOMATION_SIGNED_OK`。三轮同一会话 `wbapp-b15b1a43-2f3a-4d59-86cb-45d87449dd59`、用户消息恰好 3 条、pending 清除。结构化证据见 [signed-roundtrip.json](../reports/assets/2026-11-06-workbuddy-automation/signed-roundtrip.json) 与 [reopen.json](../reports/assets/2026-11-06-workbuddy-automation/reopen.json)。

实测还修复缺少 UTF-16 表示的剪贴板兼容及作者／耗时混入正文。并行回归的子进程超时由确定性测试复现：子进程继承另一调用管道。共享 `RelayProcessRunner` 启用 `POSIX_SPAWN_CLOEXEC_DEFAULT` 后，`childCannotInheritAnotherCallsPipe` 和默认并行全量均通过，未提高测试时限。

最终 `python3 Scripts/test.py` 退出 0：`22 tests in 1 suite ... 0.011 seconds`、`47 tests in 8 suites ... 0.269 seconds`、`389 tests in 37 suites ... 28.799 seconds`；整个单测进程组硬超时 60 秒。`npm run verify` 退出 0，28 文件／231 测试，50.11 秒。首次失败、串行诊断和最终默认并行结果见 [verification.txt](../reports/assets/2026-11-06-workbuddy-automation/verification.txt) 与 [initial-failures.txt](../reports/assets/2026-11-06-workbuddy-automation/initial-failures.txt)。

最终构建 1.1.0／`20261106201603`，严格签名通过，已替换 `/Applications/Dravion.app` 并启动；旧构建为 `20261106185849`。签名桥 SHA-256 为 `359e9edbee8f09e3ee32821daac19380f95f8216158b7c42ffbd92f984a7175e`。安装后的 WorkBuddy 连接卡片检测成功且未发送消息，证据见 [artifact.json](../reports/assets/2026-11-06-workbuddy-automation/artifact.json) 和 [installed-probe.txt](../reports/assets/2026-11-06-workbuddy-automation/installed-probe.txt)。

确认安装正常且无构建进程后，删除 6 个暂存／旧应用副本、`.build/` 及本轮临时验收目录，删除前分配空间约 4.06 GB；源码、用户数据、报告证据保留。清理与剩余应用检查见 [cleanup.json](../reports/assets/2026-11-06-workbuddy-automation/cleanup.json)。人可读说明与实机截图见 [自动化报告](../reports/2026-11-06-workbuddy-automation.md)。

### 2026-11-06：会话与工作台输入框换成光球输入框样式（R30）

按用户要求，把粘贴的 21st.dev“AI Thinking Orb and Input”只取输入框部分，原生重写为 `RelayOrbShell`，套到群聊、私聊、任务群聊、任务会话输入条和工作台首页输入框上；@ 员工、指定员工下拉、附件选择、拖入和附件标签全部保留。389 项原生测试通过，新版 20261106215517 已替换安装。报告见 [2026-11-06-orb-input-composers](../reports/2026-11-06-orb-input-composers.md)。

### 2026-11-07：移交纸飞机第二轮核对、测试与打包（R21、R38）

第二轮补了纸飞机在“换人”“候选员工接手”两条路径上的缺口：原员工被替换或移出后，状态条没有他的头像，轨迹图也可能没有他的车道，起点锚点缺失就不发射。新增 `RelayHandoffTrail.memberIDs(base:events:)`，状态条和轨迹图共用，判定规则不变；新增 3 个用例，`swift test --disable-sandbox --filter Handoff` 19 项全部通过，退出 0。

`python3 Scripts/test.py` 默认运行这次没被 SwiftPM 沙箱拦住，退出 0，469 项中 467 项通过、2 项跳过、0 项失败，没有用沙箱开关重跑。打包 1.1.0／`20261107005854`，严格签名校验退出 0；`/Applications/Dravion.app` 仍是 `20261106230704`，未覆盖。10 张浅深色截图全部是夹具。`npm run verify` 未运行。

Codex 两会话真实接手未执行：Dravion 的 Codex 连接每次模型请求都返回 `403 This account only allows Codex official clients`，官方 `codex exec` 对照正常。原属 Codex 的三项因此改由 claude·执行 单线程完成。报告见 [第一期报告第二轮](../reports/2026-11-06-handoff-plane-and-merge.md)，证据在 `docs/reports/assets/2026-11-06-handoff-plane-and-merge/codex/` 和 `live-codex/`。第一期停下，等用户确认第二期。

### 2026-11-07：上下键输入历史与图片草稿（R60）

消息与任务输入增加按会话隔离的本地历史。↑ 恢复上一条，↓ 返回下一条或开始浏览前的当前稿，文字、图片和文件一起保留；清空、取消弹窗、切换会话和正常重启后的未发送内容可恢复。原生粘贴路径接入图片与文件，普通文字仍由编辑器处理，多行首末行、选区、输入法与 @ 候选保留各自按键行为。

最终共享源码 503 项原生测试和仓库 231 项测试通过，十一项真实窗口操作及浅深色截图已进入永久证据目录。1.1.0／`20261107125256` 已签名安装到 `/Applications/Dravion.app` 并启动，源码快照与验证轮一致；原未发送草稿已保留，安装后检查通过。旧包、回滚副本和测试缓存已清理，删除前合计分配空间约 3.19 GiB。范围、失败记录和安装证据见 [输入历史报告](../reports/2026-11-07-input-history.md)。

### 2026-11-07：思考与加载中的光带文字

按用户要求把 21st.dev ShiningText 的效果用到所有 agent 思考或加载的提示上。`RelayShimmerLabel` 改成淡色文字加 2 秒一轮的宽光带，旧的 `RelayShimmerText` 并入它；群聊、任务群聊、员工卡片、Bot 回复、任务过程、活动栏、流程图、平台任务和各处带文字的加载提示都换上，旁边重复的转圈去掉。原生测试 435 + 2 项通过，`20261107225438` 已签名安装。见 [光带文字报告](../reports/2026-11-07-shining-text-thinking.md)。

### 2026-11-08：R65 导航实施与输入回归（已安装）

用户已确认窄图标栏与单内容侧栏方案，并追加去掉重复标题、口号和常驻长说明。代码已实现共用导航容器、独立“应用”入口及四种真实状态筛选；应用管理复用唯一更新器，设置不再叠加菜单列。会话分类／新建同行、详情三标签同行；R66 的聊天分类和按需详情改动保留。报告见 [导航实施](../reports/2026-11-08-navigation-implementation.md)。

平台验证码 404 来自错误默认端点：3300／8090 分别是模型和工具网关。默认 API／管理后台统一为 18070／18080；已有显式配置不覆盖。默认值、自定义值、认证与设备请求分流及错误原文测试已通过，未登录或注册实际设备。

`python3 Scripts/test.py` 报告四目标 22、68、454、2 项，两个已有外部／夹具用例按条件跳过，执行进程组硬超时 60 秒。`npm run verify` 的边界、许可、类型和 28 文件／231 测试通过。原始摘要分别保存在 [native-tests.json](../reports/assets/2026-11-08-navigation-implementation/native-tests.json) 和 [repository-verification.json](../reports/assets/2026-11-08-navigation-implementation/repository-verification.json)。

早期隔离原生窗口证明两行草稿跨员工、设置后可恢复，但快速连续 Return 在数据库写入重复消息。中间签名构建 `20261108023213` 仍未通过该场景，因此未安装；[初次失败](../reports/assets/2026-11-08-navigation-implementation/enter-duplicate-before.json) 与 [中间回归](../reports/assets/2026-11-08-navigation-implementation/enter-intermediate-regression.json) 保留。最终修复改用原生编辑快照提交，并按明确接受结果同步清空同一个输入框。

另修复已接受消息被后续调度错误误判为发送失败：私聊返回 Bool，群聊兼容旧路由接口并新增共享同一实现的接受回执。`WorkforceTests` 与知识命令补测报告 25 项，24 通过、1 个原有夹具用例跳过，5.595 秒，硬超时 60 秒；事务回滚、落库后调度写盘失败、无路由命令三项新增测试通过。完整输出见 [send-acceptance-tests.txt](../reports/assets/2026-11-08-navigation-implementation/send-acceptance-tests.txt)。

解锁后完成最终包的连续／长按 Return、Shift+Enter、草稿跨页恢复、停用状态、纯附件、Bot、任务回答与过程补充的实机验证；各测试消息或指令只保存一份，接受后输入清空。应用筛选及知识库搜索跨页保持，深色 1020×700 窗口中的成员、事件和详情抽屉可用，交接事件可定位对应过程。记录见 [live-input-verification.json](../reports/assets/2026-11-08-navigation-implementation/live-input-verification.json)。

候选包 `1.1.0 / 20261108031016` 完成接受结果修复，其构建时状态保留在 [candidate-build.json](../reports/assets/2026-11-08-navigation-implementation/candidate-build.json)。随后按用户要求将私聊、群聊、Bot 与任务输入框的长说明缩为简短动作提示，生成最终构建 `20261108031946`。

最终构建用时 143.646 秒，545 份源码构建前后一致，严格签名与 Info.plist 检查通过；主程序 SHA-256 为 `6e900f9c71810b3d2b44a89938b4ebc47929b608913252c02969e28858cbf51e`，见 [lean-build.json](../reports/assets/2026-11-08-navigation-implementation/lean-build.json)。同一包由另一个已授权安装会话于 13:42 安装到 `/Applications/Dravion.app`，见 [安装与清理报告](../reports/2026-11-08-desktop-install-cleanup.md)。本线程独立核对正式进程、版本、摘要及应用更新入口，13:55 核对源码仍无变化，两个 QA 应用均已退出，见 [最终核对](../reports/assets/2026-11-08-navigation-implementation/final-verification.json)。

最终包的真实 SwiftUI 离屏渲染耗时 15.271 秒，覆盖浅深色、1240×820 聊天、1440×900 详情及 1020×700 抽屉；六张关键图及哈希保存在 [lean-render.json](../reports/assets/2026-11-08-navigation-implementation/lean-render.json)。这些布局图与解锁后的实机截图分别记录，过去的 [锁屏暂停状态](../reports/assets/2026-11-08-navigation-implementation/pause-state.json) 已由最终核对取代。

本轮未调用真实模型、登录或注册平台设备，也未升级第三方客户端。系统拼音候选窗未能通过按键模拟打开，仍未实机验收，组合态单测不替代该项。日常应用停留在“应用”页；没有提交、推送或新建分支。

### 2026-11-08：R49 回答弹窗文案精简

按用户“把这里面的提示文字和副标题都去掉”的要求，移除共用回答弹窗的任务副标题、预览提示、背景块、选择提示、选项说明、输入占位提示和底部说明。主标题、问题、选项名称、回答框与操作保留。滚动区依据同一个回答视图的实测高度收缩，仍以上限约束长内容；输入框保留辅助功能名称。删除失效背景推导及三项旧测试，提问协议、草稿和发送通道保留。

`python3 Scripts/test.py` 最终退出 0，四目标摘要为 22 项／0.012 秒、65 项／0.510 秒、463 项／38.101 秒、2 项／0.246 秒，两个已有条件用例跳过。测试进程组上限仍为 60 秒，含构建脚本用时 64.143 秒。此前串行全量在 60 秒被终止，记录保留，不计为通过。`npm run verify` 退出 0，边界、许可、类型及 28 文件／231 项通过，用时 21.137 秒。

发行包 1.1.0／`20261108144758` 严格签名通过，主程序 SHA-256 为 `524cd66cc79d1e893cd9d6fc0016799a160f9d62b121737cf75b26c265db0e8d`，保存在 `platforms/desktop/release/question-copy-cleanup/Dravion.app`，本次未安装。构建期间只有共享夹具渲染源码变化，本轮两处 UI 源码未变化。签名包以隔离夹具生成浅深色、大小窗口、旧记录、无选项和长问题布局；离屏渲染不证明鼠标键盘操作，原生控制工具本轮读取状态超时。

人可读入口为 [弹窗精简报告](../reports/2026-11-08-question-copy-cleanup.md)。完整命令与原始结果见同名 assets 目录中的 `native-final.json`、`repository-verify.json`、`test-summary.txt`、`bundle.json`、`validation.json` 和 `changes.patch`。没有提交、推送或修改真实任务。

### 2026-11-08：R65 侧栏悬停提示（已安装）

左侧 11 个入口共用 `RelayNavigationTooltip`：停留约 350 毫秒后在右侧显示简短名称，移开、点击、菜单打开、禁用、窗口失活或视图退出时隐藏并取消等待。浅深色使用现有样式，提示不占布局、不接收点击，图标栏层级保证文字不被相邻侧栏遮住；保留无障碍名称，移除重复系统提示。旧实现已有 `.help`，未把系统内部未复现的原因写成定论。

用户在隔离浅色窗口真实悬停“员工”后回复“能看到提示”。原生工具核对了按钮点击、更多菜单、深色 1020×700 窗口和收起侧栏后的切换，QA 已退出。原生工具没有仅移动鼠标的操作，没有把点击／滚动当成悬停证据，也没有把源码检查当作所有生命周期条件的实测。完整边界见 [verification.json](../reports/assets/2026-11-08-navigation-tooltips/verification.json)。

`npm run verify` 退出 0，边界、许可、类型及 28 文件／231 项测试通过，用时 16.01 秒。`python3 Scripts/test.py` 退出 0，但共享日志含并行输出，未重复计数。独立 `swift test --skip-build --filter RelaySessionTests` 65 项通过，测试用时 0.813 秒、命令用时 2.951 秒。两次补跑在 SwiftPM 占锁等待时达到 60 秒硬上限，实际执行 0 项，不计通过；见 [测试摘要](../reports/assets/2026-11-08-navigation-tooltips/test-summary.txt)。

最终构建用时 219.25 秒，553 份源码构建前后一致；1.1.0／`20261108145011` 严格签名通过，主程序 SHA-256 为 `fd2ed5c519f53a2b70e6fb25e26567f98d1996c2b0fc420bde180419392a4588`。共享发行路径被其他构建替换时曾签名检查失败，随后按构建号找回并固定验收包，摘要一致、签名通过；见 [build.json](../reports/assets/2026-11-08-navigation-tooltips/build.json)。

2026-11-08 15:01:18 +08:00 安装至 `/Applications/Dravion.app`。15:04:02 核对正式进程 PID 19113、可执行文件路径、构建号、摘要及签名均一致；应用管理入口正常加载，核对后恢复 Bot，0 执行／0 排队。见 [installation.json](../reports/assets/2026-11-08-navigation-tooltips/installation.json)。本轮未发起真实模型调用、平台登录或第三方客户端升级，未保存用户聊天内容，未提交或推送。

真实组件离屏渲染退出 0，用时 2.052 秒，浅深色图及透明原图均已保存，合成背景后的样式已查看；它们不证明鼠标事件时序。最初 Debug QA 启动因缺少 Sparkle 运行路径失败，后续使用完整发行包，未更改加载规则绕过。用户入口见 [悬停提示报告](../reports/2026-11-08-navigation-tooltips.md)。

### 2026-11-08：R65 提示位置修正（已安装）

用户反馈提示遮住图标。离屏复现确认旧版条件浮层内的 trailing 对齐不能可靠表达“文字在按钮右侧”，长名称向左溢出。改用 `RelayNavigationTooltipPlacement` 的零宽锚点，将文字框左边缘固定在按钮右边缘外 12pt；原延迟、隐藏和点击行为保留。

上一轮并排摆放的样式图没有覆盖实际定位。本轮渲染入口直接使用生产定位修饰器与真实 52pt 图标栏，浅深色短名称和长名称均在右侧，原图完整可见。旧版复现、修正版诊断与最终包真实组件图均保存在 [位置修正证据目录](../reports/assets/2026-11-08-navigation-tooltip-position/)。离屏图不证明悬停时序，本轮未新增真实鼠标悬停结论。

`npm run verify` 退出 0，边界、许可、类型及 28 文件／231 项测试通过，命令用时 17.973 秒。`swift build --build-tests` 退出 0，用时 20.779 秒；`swift test --skip-build --filter RelaySessionTests` 65 项通过，测试 0.395 秒、命令 3.539 秒，进程组硬上限 60 秒。原生日志含非致命 sandbox_extension 提示，未更改沙箱规则，实际命令退出 0。

发行包 1.1.0／`20261108151739` 构建 193.392 秒，546 份 Swift 源码在构建前后一致，严格签名通过，主程序 SHA-256 为 `cfe9c26819e0197d90fe1f5bb7c8e24d955da52c308c159f83dc7ba5e1678a0f`。正式安装时间 15:24:10 +08:00；15:28:32 核对 PID 39820、路径、构建、摘要、签名一致。员工入口及侧栏收起／展开可用，最终停留员工页，0 执行／0 排队；没有本轮 QA 进程残留。

最终包布局渲染退出 0，用时 2.317 秒；见 [render.json](../reports/assets/2026-11-08-navigation-tooltip-position/render.json)、[build.json](../reports/assets/2026-11-08-navigation-tooltip-position/build.json) 和 [installation.json](../reports/assets/2026-11-08-navigation-tooltip-position/installation.json)。本轮没有发起真实模型调用、第三方升级或保存用户聊天正文；未提交、推送或切换分支。人可读入口为 [提示位置修正报告](../reports/2026-11-08-navigation-tooltip-position.md)。

### 2026-11-08：Codex 员工消息发送配置修复（R18、R19、R20、R61）

原工程师 `engineer` 使用 `codex` 连接与 `gpt-5.6`，2026-11-08 15:00:09、15:11:33、15:13:53（+08:00）失败原因为 `Model "gpt-5.6" is not available for this group`。改为 `gpt-6-astra` 后正式 App Server 私聊于 15:31:34 返回 `403 Forbidden: This account only allows Codex official clients`，不能把仅修改模型写成修复完成。

通过正式应用的员工设置保存最终配置：连接改为既有 `Codex 官方命令行`（transport `cli`，官方可执行文件 `/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex`），模型为 `gpt-6-astra`。只读逐字段比较确认仅 `connectionID` 与 `model` 改变，思考强度 `max`、原权限与启用状态不变；没有直接写运行中的 state 或 SQLite。

正式安装版 1.1.0／`20261108151739` 的真实输入框完成两轮验证：15:34:56 发送，15:35:22 收到 `CODEX_MESSAGE_OK`（26 秒）；15:36:24 续聊，15:36:46 收到 `CODEX_RESUME_OK`（22 秒）。两条 assignment 均 `completed`／`idle`、attempts 1；同一客户端 session 的 turns 从 1 增至 2。会话元数据为 `originator = codex_exec`、`source = exec`、CLI 版本 `0.166.0-alpha.6`；两轮模型与 effort 一致、工具调用数 0。验收截图为重新打开该私聊后采集，不将自动刷新时序计为通过。

早期隔离命令 `.build/debug/RelaySmoke client <隔离目录> "$PWD/.sidecars" codex-cli gpt-6-astra` 曾退出 0，44.446 秒，输出 `NATIVE_CLIENT_AND_RESUME_PASSED codex-cli`。首次夹具未注册 `native-reader`，因 `EMPLOYEE_DISABLED` 提前退出；只补全隔离数据后重跑。该隔离 App Server 成功不能代替正式应用验证，正式 403 与最终 CLI 两轮结果均保留。

本轮无业务源码修改、无构建或全量源码测试，配置已即时生效。未重发历史业务消息、未验证 Bot、群聊、任务执行或多人移交；未提交、推送或切换分支。报告、截图及逐条 JSON 证据见 [Codex 消息修复报告](../reports/2026-11-08-codex-message-fix.md) 与[同名证据目录](../reports/assets/2026-11-08-codex-message-fix/)。

### 2026-11-08：调用不限正常时长（Bot 回复中途停止）

Bot 画架构图的回答在 5 分钟时被总时长上限停掉，用户以为是切页面导致的。按用户要求“正常时长不要做限制”，Bot、任务群聊、直接处理、任务执行和值班思考都取消总时长上限，只在连续无输出超过模型策略上限或模型时段到点时停止。全量原生测试通过，`20261108161121` 已签名安装。见 [报告](../reports/2026-11-08-bot-reply-interrupted.md)。

### 2026-11-08：R77 消息与任务用量

Bot、员工私聊、常驻群、项目任务群、过程页和执行记录新增统一用量入口。详情按实际调用显示总量、提供方、客户端报告模型、互斥输入／缓存读写／输出、缓存命中和时间状态。消息保存 `RelayResponseUsage`，任务事件保存 `callID`；并行片段只挂一次总量，连续调用和重试不串数据。未报告保持 nil，历史记录兼容，不猜测、不额外调用模型。

本轮稳定源码 `swift build --build-tests` 通过；针对性 30 项通过，包含本次用量和既有轨迹回归。60 秒进程组硬上限内，原生全量 45.749 秒退出 0，四产品登记 22、80、524、5 项，总计 631 项，629 通过、2 条件跳过、0 失败。跳过项是 `aDispatchedRunGoesThroughTheRealServer` 和 `writesTheWorkbenchFixture`。仓库 `npm run verify` 的边界、许可、类型检查及 28 文件／231 项测试通过。

共享配置改动引发的 MainActor 编译错误由所属任务修复后，本轮再次构建通过，13.994 秒，构建前后源码未变化；用量针对性 15 项再次通过。完整用例名、命令、参数化场景和结论摘录见 [R77 验证记录](../reports/assets/2026-11-08-message-token-usage/validation.md) 与同目录 `test-summary.txt`。

独立签名 QA 包使用惰性隔离数据，实机验证 Bot、私聊、任务群、任务过程的弹层打开与 Esc 关闭；浅深色样例总量 3,586,507 tok、99.9% 缓存命中正确，任务 10,600 tok 含 320 tok 缓存写入，两个页面一致。测试窗口正常退出，无真实模型调用。另以已签名 Release `20261108233801` 做 8 张浅深色离屏截图，SHA-256 为 `d08bf8c2502e6bd807697f29b5af552d15f6297f9c3568d3e825085eb3f7385e`，严格深度验签通过。

用户入口为 [消息与任务用量报告](../reports/2026-11-08-message-token-usage.md)。不扩大其他阶段的验收范围。未提交、未推送，保留其他工作区改动。

最终边界补齐：外部调用未确认结束时，常驻群与任务群也保持 `endedAt = nil`。失败／取消／未确认与三类会话共 9 个组合通过；重新构建 20.758 秒，源码哈希前后一致，15 个针对性测试声明通过（测试进程含共享锁等待 40.091 秒，低于 60 秒上限）。机器结果和逐条输出已加入同名证据目录，不将原全量结果冒充此次之后的共享源码验证。

2026-11-09 最终交付：补齐 Bot 独立失败卡片的用量入口，Release 原生隔离窗口确认 2,160 tok 与失败状态正确、弹层可关闭。`python3 Scripts/bundle.py` 161.667 秒通过，572 个 Swift 文件构建前后哈希一致；1.1.0／`20261109001203` 已安装到 `/Applications/Dravion.app` 并重新启动，SHA-256 `4763bb172d155f19cf941c84e4448ad8d79108050dd098135acb24e30741649a`，严格深度验签通过。此视图补齐用编译和原生交互验证，不重复全部业务测试。

最后一次安装（从 `20261108235644` 升级）前后消息 142 条、委派 37 条、任务 29 项及状态分布不变。连接、角色、项目、模型策略、路由、分组摘要一致，只对 schema 中 `weekdays: Set<Int>` 做数组排序，其他数组保序。只读核对实际 Bot 用量入口及空闲状态，未发送消息。构建、安装、数据摘要、截图与清理记录均在报告同名 assets 目录；共享分组回归 659 项登记／657 通过／2 原条件跳过的完整筛选清单也已保存。

### 2026-11-09：GitHub 榜单与一键集成工具

用户要求加一个 GitHub 榜单：每天自动抓取最热和总 star 最多的项目前 10，点一下就能下载进 Dravion，让 agent 直接调用。新页面在“更多 › GitHub 榜单”，抓取由内置自动化 `github-trending` 每天 09:00 完成，不调用模型。“集成”只做浅克隆，不运行项目代码；依赖安装由用户确认后才执行。集成后的工具出现在执行任务的 Agent、员工聊天、Bot 和能力目录里。规则见 `platforms/desktop/AGENTS.md`“GitHub 榜单与集成工具”，报告见 `docs/reports/2026-11-09-github-ranking.md`。

### 2026-11-10：11 月 9 日原生超时任务续接（R21、R23、R29）

原生宿主现在异步等待串行工作区快照，文件遍历与 Git 不再占住 MainActor；调用前后顺序、调用占用与数据库单写者边界保留。恢复收尾等待后重新校验取消及 assignment，停止后不能留下可重放的恢复队列。原测试未删除、原超时未放宽，原七项所在文件和测试入口与本轮基线逐字节一致。

独立构建退出 0，83 项定向测试通过；最终全量中原五项调度用例均通过，调度等待超时为 0，但全量仍退出 1，共 39 条 issue。原两项 HTTP 用例在本地监听时报 `Operation not permitted`；其余系统能力失败与 Vision OCR 探针结果保留，不能标记 C1 验收通过。

按用户依赖，C2 审查标记持久化与评论投递、C3 用户级独立后台宿主尚未实施；没有截图或关闭窗口后两次 Routine 触发的验收证据。完整用例、耗时、命令与源码哈希见 [C1 报告](../reports/2026-11-09-native-suite-timeouts.md)、[永久验证记录](../reports/assets/2026-11-09-native-suite-timeouts/validation.md) 和 [E 阶段本轮记录](E-digital-workforce.md#native-suite-and-platform-followup-20261109)。没有提交、切分支、推送、部署或替换日常应用。
