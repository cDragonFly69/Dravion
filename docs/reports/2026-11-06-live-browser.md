# 会话实时浏览器交付报告

日期：2026-11-06。范围：R59、ADR-045，E5／FE5 的会话页面预览。

## 1. 一句话结论

Dravion 已加入可联网的内置浏览器，并安装到本机。聊天旁边可以打开真实网页或开发预览，保存代码后由开发服务实时更新；你和员工操作的是同一页面，可以随时接管、关闭和重新打开。Claude 的完整流程已经实测通过，Codex 的完整动作流程仍受账户并发限流影响。

## 2. 做完了什么

**真实页面。** 在“会话”中点击“打开页面”，输入 HTTP(S) 地址即可加载普通网站、本机或远程开发预览。支持后退、前进、刷新、390 点窄屏和拖动调整宽度；网页使用 WebKit。打开页面时收起会话列表，关闭后恢复原布局。

**改代码与看效果同时进行。** 已使用真实 Vite 服务验证修改源文件后的热更新，表单中添加的任务保持不变。Claude 通过原有执行器读取页面、输入并提交表单、修改代码，再读取与截图检查结果，没有创建另一张自动化页面。

**人工接管。** 默认由你操作，点击“交给 Agent”后才允许自动导航、点击、输入和滚动。鼠标、键盘或滚动进入网页即接管；只读轮始终只有读取与截图。关闭页面、切换会话或关窗会撤销本轮能力并停止工具端点。

**错误可恢复。** 地址无效、服务无法连接或页面进程退出时显示原因与重试入口。重试保留本次失败的地址，避免误回到上一个成功页面。网页没有任意脚本或文件访问桥，网站数据不沿用系统浏览器登录状态。

## 3. 未完成的验证与当前范围

**Codex 完整动作链未通过实测。** 首轮发现写工具被客户端默认审批策略拦截，已按官方配置给本轮页面工具设置逐项批准；已安装的 App Server 能读取并确认这份配置，宿主仍逐次检查人工授权。重跑成功读取页面，但上游返回 `Concurrency limit exceeded for account`，120 秒内未完成后续动作。账户恢复可用后才能验证完整链路；不将它写为已通过。

**根仓库验证未全通过。** 边界、许可与类型检查通过，229 项测试通过、2 项跳过；Temporal 自动化测试套件启动钩子超时。单独复跑在 60 秒硬上限内仍未结束，进程组已停止。该失败没有改动桌面浏览器实现，无需用户为使用浏览器修改设置。

**首版边界。** 开发服务器仍由项目自己的命令启动；浏览器连接现有地址，热更新取决于项目服务。工具在下一轮执行时接入，因此先打开页面再发起执行。私聊与常驻群保留原有只读讨论／派发职责，边改代码边操作应在对应项目任务的执行轮使用。

WorkBuddy、共享 Codex Desktop 和其他未接入的执行器可手动预览；跨域 iframe、封闭 Shadow DOM、文件上传、密码输入和复杂登录弹窗没有自动操作能力。此次没有单独验证局域网／远程开发服务器的 HMR，不将公网导航等同于这些环境均已验收。

## 4. 证据

以下截图来自运行中的原生应用，页面来自真实 HTTP 服务。界面夹具不含真实账户和业务数据；自动化工具截图与窗口截图分别保存。

![浅色会话与真实前端](assets/2026-11-06-live-browser/light-live-browser.png)

![深色会话与热更新后的前端](assets/2026-11-06-live-browser/dark-live-browser.png)

公网导航、窄屏和错误恢复另见 [联网网页](assets/2026-11-06-live-browser/public-web.png)、[窄屏预览](assets/2026-11-06-live-browser/narrow-browser.png)、[失败地址重试](assets/2026-11-06-live-browser/failed-address-retry.png)。

最终桌面回归共 466 项通过，覆盖工具参数、HTTP 边界、会话隔离、凭据撤销及既有调度行为。此前两项悬停计时测试在并发运行时失败，最后一次独立全量通过，没有修改这些既有测试。详细结果见 [原生测试](assets/2026-11-06-live-browser/native-test-results.txt) 与 [验证记录](assets/2026-11-06-live-browser/validation.md)。

真实 WebKit／HTTP MCP／Vite 的六项检查见 [页面冒烟](assets/2026-11-06-live-browser/webview-smoke.txt)。真实客户端证据为 [Claude 完整流程](assets/2026-11-06-live-browser/claude-client-results.txt)、[Codex 读取与限流](assets/2026-11-06-live-browser/codex-client-results.txt)、[Codex 配置核对](assets/2026-11-06-live-browser/codex-config-check.json)。根检查失败如实保存在 [根仓库验证摘要](assets/2026-11-06-live-browser/root-verify-results.txt)。

正式安装版为 1.1.0，构建 `20261106230704`，主应用与 WidgetKit 扩展严格签名校验通过。安装位置是 `/Applications/Dravion.app`，安装后实际打开页面验证成功；原暂停任务保持暂停。版本、主程序 SHA-256 与清理结果见 [构建清单](assets/2026-11-06-live-browser/build-manifest.json) 和 [清理记录](assets/2026-11-06-live-browser/cleanup.json)。

旧发行包、编译缓存、QA 副本、临时预览服务文件和临时凭据共清理 26 个路径，删除前占用约 3.64 GiB。测试进程已退出，保留正式安装的应用和仓库中的永久证据。

## 6. 怎么自己复核

打开 Dravion，在“会话”里选择项目任务，点击“打开页面”。先使用该项目已有开发命令启动服务，再把终端显示的地址填进浏览器。修改前端文件并保存，确认页面变化；也可以打开一个普通 HTTPS 网页。

要让员工验证页面，先打开预览，再开始下一轮项目执行并点击“交给 Agent”。点击页面或“我来接管”应立即暂停后续页面动作；关闭后点“打开页面”应恢复此前地址，页面状态会重新加载。

源码自动检查需要 macOS、Xcode 和项目已安装的依赖。构建缓存已清理，首次重跑会重新编译。开发服务端口按项目实际输出填写，不固定要求 5173。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py
codesign --verify --deep --strict /Applications/Dravion.app
/usr/libexec/PlistBuddy -c 'Print CFBundleVersion' /Applications/Dravion.app/Contents/Info.plist
```

## 7. 参考

需求为 `docs/requirements.md` 的 R59，设计见 [实时浏览器设计](../design/2026-11-06-live-browser.md)，阶段原始记录见 [E 前端完成记录](../milestones/E-frontend-integration.md#2026-11-06r59-会话实时浏览器)。来源核对已登记在 `docs/source-provenance.md`，没有导入另一套浏览器或 Agent 运行时。

主要实现位于 `platforms/desktop/Sources/Relay/Browser/` 与 `platforms/desktop/Sources/RelayCore/Browser/`，通过既有 Providers、Scheduler 和会话宿主接入。

本轮未提交、未推送。分支保持 `desktop/scheduler-visuals`，打包保留并包含当前工作区已有改动。
