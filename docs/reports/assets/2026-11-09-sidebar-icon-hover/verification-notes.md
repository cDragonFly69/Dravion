# 验证范围与中间失败记录

本文件保留本轮验证的实际边界。最终发行包证据以 `delivery-` 前缀及 `delivery-states/` 目录为准，其他截图与摘要属于中间诊断，包括曾标记为 `final-` 的第二版候选。

## 参考与工具

调用 CUA 读取 Codex 时，工具返回 `Computer Use is not allowed to use the app 'com.openai.codex' for safety reasons.`。没有绕过限制读取界面。原生工具没有独立 hover 操作，因此没有将点击、拖动、滚动或固定状态渲染记为真实鼠标悬浮时序通过。

## 菜单回归与修正

初版 `20261109190320` 的普通入口切换正常，但“更多”项目点击后菜单关闭，页面没有跳转。AX 点击、坐标点击与键盘选择均未取得跳转结果；`background-navigation.ax.txt` 记录的是失败时的员工页，不能作为后台工作通过证据。

使用上一版隔离 QA 对照，同样的 AX 菜单点击正常进入后台工作，见 `baseline-menu-check.ax.txt`。初版把悬浮缩放施加在整个原生 Menu 控件上，指针状态变化会打断菜单跟踪。随后尝试将缩放与背景移入 label，经环境值传入悬浮状态；Debug 窗口跳转通过，但 20261109192812 候选在关闭注意事项浮层后再次出现菜单关闭，不能记为最终通过。

最终改为 label 内的局部指针状态，Tooltip 仅管理提示是否可以计时及当前可见性，不再向原生 Menu 动态注入环境值。两种状态语义不同：点击或菜单展开会取消名称提示，但指针仍可停在按钮上。没有新增菜单状态机或第二份导航选择。

签名 Debug 诊断副本已验证“更多”中的两项均能进入原页面，见 `label-fix-debug-background.ax.txt` 与 `label-fix-debug-inbox.ax.txt`。第一次制作 Debug 副本时遗漏打包器添加的 Frameworks rpath，发生 DYLD Sparkle 缺失；按 `bundle.py` 的同一方式补齐并重签后正常启动，详见 `label-fix-debug.json`。这属于临时验证副本的准备错误，未安装到正式位置。

## 数据与进程

界面验收使用明确标注的隔离夹具，连接器路径均为 `/usr/bin/false`，没有发送模型消息或启动模型任务。安装前后的配置核对只保存摘要和字段摘要，不保存原配置、正文或凭据；仅对源码中定义为 Set 的 `weekdays` 数组排序，其余数组顺序保留。

没有启动调试浏览器。旧版对照 QA、修正版 Debug QA 与最终浅深色 Release QA 均已正常退出，最终进程核对见 [delivery-runtime.json](delivery-runtime.json)。正式应用保留运行。

## 最终发行验收

交付版本为 1.1.0／20261109194203。最终打包命令退出 0，用时 208.652 秒，严格深度签名通过；主程序 SHA-256 为 `6572150d364a9102188157bf59a4e15cc3eee3e1cca1316a0a9c99af2b6241b0`。浅深色 QA 与发行程序移除签名后的 SHA-256 均为 `6e3606206f7a2be301ee395782ebfe79bb096d0d7369fe03b15c5c9a1ce7e2f4`，分别见 [浅色来源](delivery-qa-light.json) 与 [深色来源](delivery-qa-dark.json)。

真实窗口使用 1020×700 点检查。浅色实际选择后台工作和收件箱，深色实际选择收件箱；两种外观的“更多”都只有一个 AX 入口，并显示指定的两个菜单项目。员工入口切换、内容侧栏收起与恢复通过，9 个直接入口和底部两项完整显示。原始状态见 [后台工作](delivery-background.ax.txt)、[浅色收件箱](delivery-inbox.ax.txt)、[深色收件箱](delivery-dark-inbox.ax.txt)、[收起](delivery-collapsed.ax.txt) 和 [恢复](delivery-restored.ax.txt)。

六张原生截图的工具返回字节是 JPEG，原文件使用 original.jpg 后缀保留；另外生成 PNG 并逐像素比较解码后的 RGB，六张均一致。六张生产组件固定状态 PNG 覆盖浅深色 resting／hover／reduced，验证颜色、提示位置与减少动态效果下不缩放。尺寸与摘要见 [图像清单](delivery-image-manifest.json)，它们不证明真实悬浮时序。

最终 `swift build --build-tests` 退出 0，用时 27.581 秒。[定向命令](delivery-navigation-tests.json) 退出 0，用时 4.400 秒，60 秒进程组硬上限未触发；[原始用例结果](delivery-navigation-tests-results.txt) 为 7 项通过。根 `npm run verify` 18.014 秒退出 0，28 文件／231 项通过。原生全量没有重跑，不将既有时序问题记为已解决。

## 安装与源码核对

北京时间 19:57 正常退出旧版，确认无执行、排队、未结束或未确认调用后安装固定交付包，随后核对正式 PID 44815。发行包与安装程序摘要一致，严格深度验签退出 0，见 [安装](delivery-installation.json) 与 [进程](delivery-runtime.json)。旧版 20261109172244 移至本轮构建目录的 installed-backup-20261109172244.app 用于回退。

安装前后消息 150 条、委派 41 项、任务 29 项的数量及内容摘要一致；委派为 completed 25／failed 16，callState 全部 idle，任务为 succeeded 5／failed 14／cancelled 10，未确认调用为 0。六组设置摘要与逐字段摘要一致，完整核对方法和结果见 [数据保留](delivery-data-preservation.json)。未为检查结果改写任何设置。

最终构建期间 829 个登记输入一致，清单永久保存为 [构建输入](delivery-source-build-inputs.json)。本轮三个导航文件在安装与最后核对时均与该清单一致；其余两个聊天滚动相关文件在构建后由其他工作流继续修改，未回滚或打入本轮固定安装包，见 [工作区核对](delivery-workspace-audit.json)。未提交、推送或切换分支。

中间包、QA 包、完整过程日志和可回退的旧安装包留在 platforms/desktop/.build/sidebar-icon-hover，均为可随构建目录清理的临时产物；永久证据只依赖本目录。没有本轮测试应用、浏览器或终端 GUI 会话继续运行。
