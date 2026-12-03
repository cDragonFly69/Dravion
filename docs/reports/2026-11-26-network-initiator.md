# 网络发起者显示为 Dravion

## 1. 当前结论

“受管执行器与终端”已改为“Dravion”并安装到正式应用，展开后显示“AI 执行与终端”及来源说明。原有账号、会话、配置、知识库和附件的数据核对一致。

## 2. 原因与修改

原名称是内部采集类别，不是系统识别出的程序名。Dravion 启动客户端、工具与终端时，为它们提供同一个代理入口；网络监控按入口标记为 executor，因此这些请求都会显示相同名称。

列表和详情现在统一显示“Dravion”。详情增加“来源：AI 执行与终端”，并说明这些程序共用通道，当前未区分具体进程或会话。用户可以理解请求与 Dravion 的关系，也不会将这一标签误认为某个模型或单独的终端。

窗口、内嵌浏览器和宿主 API 的名称继续保留。修改没有改变真实 source、代理设置或请求路径。Claude 独立代理、账号专用代理等未接入通道的流量，仍按原“采集范围”说明处理。

## 3. 证据

网络界面26项和监控、策略、Claude代理47项专项通过，分别耗时0.868秒和1.098秒，每组60秒硬上限；见[最终专项记录](assets/2026-11-26-network-initiator/targeted-verified/result.json)。其中真实 curl 子进程经注入代理环境发起本地回环请求，验证 source 为 executor。桌面类型与生产构建通过，见[构建记录](assets/2026-11-26-network-initiator/build-final/verification.json)；最新整仓验证2,055项通过、1项跳过，见[整仓记录](assets/2026-11-26-network-initiator/repository-stable/verification.json)。

下面截图来自真实 NetworkPanel 组件与原 CSS，连接数据明确为合成数据。浅深色360px／280px四种组合无横向溢出，浏览器无脚本异常，全部请求只访问本机；截图证明文字和布局，不作为真实模型连接证据。见[组件检查](assets/2026-11-26-network-initiator/component/result.json)。

![浅色网络发起者](assets/2026-11-26-network-initiator/component/network-initiator-light-360.png)

![深色窄侧栏](assets/2026-11-26-network-initiator/component/network-initiator-midnight-280.png)

首次通过隔离终端请求的验收失败，因为终端夹具使用干净环境，按设计不会继承代理。已撤回该测试步骤，使用现有真实子进程专项验证归属；[原失败诊断](assets/2026-11-26-network-initiator/window/failure-diagnostics.json)保留。沙箱内网络复测曾因本地监听EPERM失败，获得回环权限后通过；组件截图曾缺少Playwright预装运行时，改用已有Chrome后通过，均未修改产品行为。

首包因打包期间八项设置相关源码变化，被一致性检查拒绝且未安装，见[首包拒绝记录](assets/2026-11-26-network-initiator/package/rejected.json)。重新验证时发现新设置测试在清空临时数组，导致合法历史写入被误判；现按请求前后记录比较，仍严格要求非法请求不能新增写入。配置保存逻辑未修改，架构清单已刷新；[当时失败](assets/2026-11-26-network-initiator/repository-final/verification.json)与[单独复现](assets/2026-11-26-network-initiator/concurrent-settings-check/result.json)均保留。

第二次打包期间两项通知设置文件继续变化，同样被拒绝；见[第二次记录](assets/2026-11-26-network-initiator/package-final/rejected.json)。两份候选均未安装，已核对无进程使用后清理；之后等待源码连续60秒无变化，再通过最新整仓检查。

第三次构建生成签名包20261126122505，耗时165.957秒，4,367项输入前后一致，严格签名通过；见[构建回执](assets/2026-11-26-network-initiator/package-verified/build.json)。[包内代码检查](assets/2026-11-26-network-initiator/packaged-renderer.json)确认实际渲染资源包含新名称和完整说明，旧名称已移除。

签名候选包的网络与用量窗口验收17.014秒通过，包含真实本地直连／代理、用量二级切换、浅深色窄栏、键盘、刷新暂停及正常退出清理；见[候选包回执](assets/2026-11-26-network-initiator/packaged-verified/bundle-verification.json)。首次窗口步骤在原生浏览器就绪前导航导致撤销错误，现复用右栏验收的可见状态与标签条件等待，不添加固定延时或修改产品；[失败诊断](assets/2026-11-26-network-initiator/packaged/failure-diagnostics.json)保留。

安装使用这份冻结且已验证的签名包。打包后七项设置、外观及测试文件修改按精确摘要[单独登记](assets/2026-11-26-network-initiator/post-build-changes.json)，不代表已随本次包交付；本项网络映射、组件与样式仍与包内输入一致。保护安装器在替换前再次核对这些差异，未覆盖工作区编辑。

正式安装版本为20261126122505，主进程和原生宿主正常运行，无调试参数；392条消息、176条分工记录及其他业务摘要全部保持。旧版保留在废纸篓中可恢复，候选副本已清理，见[安装回执](assets/2026-11-26-network-initiator/installation.json)。最终签名、包摘要、资源清理和报告链接核对见[交付复核](assets/2026-11-26-network-initiator/delivery-review.json)。

正式安装路径的同一窗口验收17.731秒完整通过，包括正常退出和临时数据清理，验收前后安装包摘要保持一致；见[安装版复测](assets/2026-11-26-network-initiator/installed/bundle-verification.json)。本轮最终候选包和安装版均未出现此前其他任务记录的退出超时。

## 4. 自行复核

打开聊天右侧“网络”，找到原“受管执行器与终端”类别的连接。列表应显示 Dravion；展开后能看到发起者、来源和说明，直连／代理状态仍按实际路径展示。

开发环境已安装依赖、构建前端和原生宿主时，可以运行以下隔离验收。它会生成真实本地网络流量和合成用量，结束后清理窗口、进程和临时数据。

```sh
cd /Users/dragonfly/codeproject/Dravion
DRAVION_SMOKE_OUTPUT=/private/tmp/dravion-network-initiator-review \
node apps/desktop-client/scripts/smoke-electron.mjs --request-usage
```

仅复核发起者的四种排版时，在仓库根目录运行 `node docs/reports/assets/2026-11-26-network-initiator/component/verify-ui.mjs`。该脚本要求本机已有 Chrome，使用独立临时配置与本地组件，结束后关闭浏览器和端口。

## 5. 参考

需求见[网络发起者约定](../requirements.md#network-initiator-20261126)，完整完成记录见[U 阶段](../milestones/U-universal-desktop.md#network-initiator-20261126)。来源映射位于 `apps/desktop-client/shared/network.ts`，显示位于 `apps/desktop-client/renderer/network-panel.tsx`，实际归类与子进程环境由 `apps/desktop-client/electron/network-service.ts` 决定。
