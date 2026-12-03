# R97 回复等待动效

日期：2026-12-01。范围：普通聊天与 Code 共用的回复活动状态行。

## 1. 结论

回复等待提示已改为轻柔的三点呼吸，原有状态文字与思考内容展开保持可用。新版已完成构建、签名和聊天／Code 验证，安装并打开，旧版已正常退出。

## 2. 做完了什么

**等待提示。** 三个固定位置的小圆点错开明暗变化，替代原来的分步旋转圈；不会推动旁边的文字。状态仍来自实际回合，停止优先于工具活动，完成后由原会话生命周期移除。

**动画开销。** 复用已有 CSS 点阵波动和文档时钟，没有逐帧 React 更新或新增计时循环。离屏、虚拟行移出视口、窗口隐藏及减少动态效果时移除动画；恢复可见后继续正常显示。只替换回复活动行，其他操作按钮保持既有状态图标。

**参考来源。** 阅读了 21st.dev 可访问的 Quiet Loader 页面，取其低干扰提示方向；旧 Typing Dot 链接已失效，没有复制远端代码。实现复用现有组件与主题，无新增依赖。[来源回执](assets/2026-12-01-chat-activity-dots/reference.json)

## 3. 验证边界

本轮采样证明新动效更连续、占位稳定，以及文档可见性和无障碍状态正确；不代表真实模型回复变快或整个聊天窗口 FPS 提升。文档隐藏测试使用显式合成事件；Electron 隐藏测试窗口仍报告文档 visible，因此不把它当作原生隐藏暂停的证据。包内回合使用独立的本地脚本供应商，未调用线上模型。

增量门禁 31 项通过 22 项，余下 9 项仍来自已有的更新器 Node 类型、迁移 ratchet、本地化与其他页面 React compiler 问题；本轮前端类型、格式、lint、导入边界、设计系统与 CSS 作用域通过。这些既有问题未作为此次动画任务扩展修复，无需用户为本次动效作额外操作。[门禁原始输出](assets/2026-12-01-chat-activity-dots/scoped-gate-output.txt)

## 4. 证据

组件脚本在独立无头 Chrome 中通过，使用真实生产组件和合成状态，浅深色、键盘展开、停止优先级、完成移除、320px 窄窗及所有暂停条件均通过。页面错误与失败资源为 0，测试进程已清理。[回执](assets/2026-12-01-chat-activity-dots/verification.json)

完整 release 构建 49.897 秒通过，包含原生辅助程序、主进程、预加载、renderer、web 与 mobile web。过程中修正已有签名脚本先读取后初始化 `isMacRelease` 的错误；显式使用完整 Xcode，未改系统工具选择。构建期间仅补齐开发夹具的类型字段，生产组件、CSS 和构建脚本未变。[构建回执](assets/2026-12-01-chat-activity-dots/verification/release-build.result.json) · [源码比对](assets/2026-12-01-chat-activity-dots/build-source-comparison.json)

签名包版本为 `1.4.214-local.1796098011679.c276d0b22a8a`，沿用固定开发证书，深度严格签名和 1,345 项前端资源比对通过。完整 App 隐藏验收 13.465 秒通过聊天、Code 和停止，页面异常 0，临时资料与受跟踪测试进程已清理。[包校验](assets/2026-12-01-chat-activity-dots/package-result.json) · [完整 App 回执](assets/2026-12-01-chat-activity-dots/packaged-ui/result.json)

已将新版安装到 `/Applications/Tavro.app`，桌面入口指向同一 App。旧进程 23763 正常退出，新进程 59466 的可见窗口稳定保持 10.36 秒，安装后的签名与资源哈希再次核对通过。旧包保留在 `.dravion/chat-activity-dots/previous-Tavro.app` 作为本机回滚副本；该构建产物可清理，永久证据见[安装回执](assets/2026-12-01-chat-activity-dots/installation.json)。

约 2 秒内采样 121 帧，旧圈有 12 种角度，新动画有 97 种透明度组合；新动画容器的边界始终相同。这是动画状态采样，不能解释为旧版 12 FPS、新版 97 FPS。

独立 2.2 秒空闲测量中，两种动画都没有布局计算；新动画主线程任务约 4.749ms、脚本 0.131ms，旧圈分别为 0.724ms、0ms。连续动效会增加合成器刷新，本次没有宣称降低 CPU。

下面先展示签名 App 中同一流式回合的聊天和 Code 状态，再展示深色组件。截图使用合成对话；组件按钮是开发夹具控制器，不进入正式产品。

![签名 App 聊天中的三点提示](assets/2026-12-01-chat-activity-dots/packaged-ui/chat-waiting.png)

![签名 App Code 中的同一回合](assets/2026-12-01-chat-activity-dots/packaged-ui/code-waiting.png)

![深色思考展开](assets/2026-12-01-chat-activity-dots/thinking-dark.png)

## 6. 自己复核

前置条件为仓内 Node 24.22.3、pnpm 12.18.0、现有依赖和本机 Google Chrome。以下命令启动独立无头浏览器，结束自动关闭浏览器及服务。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-12-01-chat-activity-dots/run-check.py \
  --name component-browser --timeout 120 -- \
  env TAVRO_FIXTURES_BROWSER='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
  node docs/reports/assets/2026-12-01-chat-activity-dots/verify-activity.mjs
```

## 7. 参考

需求与完成记录均对应同一变更；源码使用既有会话入口和动画设施。

- [本轮代码与文档差异](assets/2026-12-01-chat-activity-dots/source-changes.diff)
- [R97 需求](../requirements.md#r97-chat-activity-dots-20261201)
- [OT 完成记录](../milestones/OT-desktop.md#chat-activity-dots-20261201)
- [来源登记](../source-provenance.md#2026-12-01-回复等待三点动画)
- [三点组件](../../src/renderer/src/components/native-chat/messages/reasoning/NativeChatActivityDots.tsx)
- [活动状态行](../../src/renderer/src/components/native-chat/messages/reasoning/NativeChatTurnActivityLine.tsx)

工作保留在当前 `desktop/scheduler-visuals` 分支，未提交或推送。
