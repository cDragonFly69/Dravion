# 网络代理用量统计

日期：2026-11-25。范围：R29／R77／R82／R96，统一桌面客户端。

## 1. 一句话结论

网络设置已增加“代理设置／用量统计”二级导航，可以查看 Token、模型、供应商及调用明细。新版已完成验证并安装到本机，原有消息、任务和配置完整保留。

## 2. 做完了什么

**查看与筛选。** 打开“设置 > 网络 > 用量统计”，可以按今天、最近 7 天、最近 30 天、全部或自定义日期查看，继续组合客户端、供应商和模型筛选。明细支持分页，点击供应商或模型汇总可进入对应记录。

**明确调用来源。** 每条调用显示客户端、连接名、供应商、模型、四类 Token、总量、耗时及状态。供应商依据当次冻结配置或调用回执；有证据才标注官方账号，同名来源会补充客户端以便区分。请求模型与客户端实际回报的模型分别保留。

**保留真实统计口径。** 统计复用已有去重账本，没有新建另一套用量数据。缺失回执、部分回执、真实零值及失败分别显示；不根据当前配置猜历史来源。页面可见时每 15 秒刷新，离开即停止，切换二级导航保留代理草稿。

**界面与源码复用。** 延续黑白、轻量表格布局，支持浅深色、窄窗口、键盘切换。直接复用 CC Switch 固定版本中的时间及缓存命中率函数，保留 MIT 许可、原文件摘要和摘取记录；没有引入其 Tauri 服务或计价引擎。

## 3. 范围与验证边界

这里统计 Dravion 受管调用，一次调用可能包含多次模型请求；不解密 HTTPS，也不统计其他应用经过系统代理的全部流量。费用和首字延迟未记录，因此不生成这些数字。

历史记录没有供应商或开始时间时，分别保留“未知供应商”“未记录”。缺少开始时间的记录可在“全部”中查看，不纳入日期筛选；只有合计的旧数据仍留在原账号与用量入口，不编造逐条明细。

本轮使用隔离数据驱动真实宿主接口和 Electron 页面，未调用付费模型。它证明查询、交互、身份冻结及持久化路径，不能据此宣称所有第三方客户端的线上回执均已实测。

## 4. 证据

### 自动验证

专项宿主 139 项、界面 18 项全部通过，覆盖去重、时间边界、分页、同名供应商、未知与零、失败与部分回执、官方账号证据及重启后的身份保留。桌面类型检查通过；[专项回执](assets/2026-11-25-network-usage/targeted-final/verification.json)和同目录日志保留原始命令。

最终串行执行的整仓 `npm run verify` 在 33.916 秒完成，149 个测试文件通过、1 个跳过，1,945 项通过、1 项跳过；计数包含工作区已有改动。桌面构建 18.473 秒通过，测试进程组硬超时为 60 秒。见[整仓回执](assets/2026-11-25-network-usage/repository-stable/verification.json)、[整仓日志](assets/2026-11-25-network-usage/repository-stable/repository-validation.txt)及[构建回执](assets/2026-11-25-network-usage/build-final/verification.json)。

复验中曾遇到已有 OpenCode 测试在临时 JSON 文件写完前读取，产生解析失败和后续退出错误；[失败记录](assets/2026-11-25-network-usage/repository-final/verification.json)保留。[独立复核](assets/2026-11-25-network-usage/opencode-recheck.json)及最终整仓通过，没有修改该测试或放宽断言。另一次许可扫描与打包器替换临时目录冲突，见[记录](assets/2026-11-25-network-usage/repository-recheck/verification.json)，随后改为顺序执行。偶发夹具问题不在本轮功能修复范围。

最终开发窗口 9.439 秒通过，覆盖四类筛选、翻页、汇总钻入、代理草稿、键盘导航、刷新历史和 390px 窄窗。该窗口的[运行结果](assets/2026-11-25-network-usage/window-final/result.json)、[接口与几何数据](assets/2026-11-25-network-usage/window-final/request-usage.json)、[无异常诊断](assets/2026-11-25-network-usage/window-final/renderer-diagnostics.json)及[清理回执](assets/2026-11-25-network-usage/window-final/fixture-cleanup.json)均保留。

### 安装包

签名构建为 `0.1.0 / 20261125195937`，用时 132.640 秒，4,277 项输入前后一致，严格签名校验通过。[构建回执](assets/2026-11-25-network-usage/package-stable/build.json)记录完整摘要。CC Switch 的 MIT 许可随安装包保留。

同一签名包的用量页面、工作区权威、输入控件、长任务恢复四组验收全部通过，每组硬上限 60 秒，见[包内汇总](assets/2026-11-25-network-usage/package-gates.json)。用量组 16.085 秒完成，[结果](assets/2026-11-25-network-usage/packaged-request-usage/result.json)和[诊断](assets/2026-11-25-network-usage/packaged-request-usage/renderer-diagnostics.json)确认未调用模型、没有页面或接口异常。并行界面修改合入当前工作区后，另补跑 [673 项聊天界面及 120 项接口回归](assets/2026-11-25-network-usage/chat-regression-stable/verification.json)，全部通过。

[安装回执](assets/2026-11-25-network-usage/installation.json)确认已更新 `/Applications/Dravion.app` 并正常启动。388 条消息、174 项分工及配置、知识、附件摘要前后一致，活动或未确认调用为 0，数据库检查正常。旧包移入废纸篓保留；没有清空废纸篓。

前两次候选因并行聊天任务在构建中修改源码而被拒绝，均未安装。原始输入清单及差异保留在[第一次](assets/2026-11-25-network-usage/package/input-changes.json)和[第二次](assets/2026-11-25-network-usage/package-final/input-changes.json)，两份拒绝包已[清理](assets/2026-11-25-network-usage/rejected-build-cleanup.json)。

安装于本地 20:04:32 完成，另一任务从 20:05:10 起继续修改聊天布局。最终[原始复核](assets/2026-11-25-network-usage/delivery-review.json)中，安装包、签名、许可、数据、进程与链接均通过，唯一未通过项是“当前工作区与已发布源码完全相同”。[首次记录的六项后续改动](assets/2026-11-25-network-usage/post-install-source-changes.json)以及随后共享验收脚本的变更，均未包含在本轮交付中；[发布范围核对](assets/2026-11-25-network-usage/delivery-resolution.json)确认用量产品源码和已安装包保持匹配，并保留各轮原始失败回执。隔离窗口与端口均已[清理](assets/2026-11-25-network-usage/cleanup-verification.json)。

### 截图

以下来自本轮签名安装包的真实 Electron 隔离窗口，数据为明确标识的测试夹具，不是用户账单。浅深色均已目视核对，窄窗内部表格横向滚动，页面本身不溢出。

![浅色用量明细](assets/2026-11-25-network-usage/packaged-request-usage/request-usage-light.png)

![深色用量明细](assets/2026-11-25-network-usage/packaged-request-usage/request-usage-dark.png)

[供应商汇总](assets/2026-11-25-network-usage/packaged-request-usage/request-usage-providers.png)、[736px 窄窗口](assets/2026-11-25-network-usage/packaged-request-usage/request-usage-compact.png)和[390px 布局](assets/2026-11-25-network-usage/packaged-request-usage/request-usage-mobile.png)可单独查看。

## 6. 怎么自己复核

在安装后的应用打开“设置 > 网络 > 用量统计”，选择“全部”，查看供应商和模型，点击汇总名称进入明细，再切回代理设置检查草稿。已有历史供应商为未知时，需要新调用留下身份回执后才能显示已知来源；不需要修改旧账号。

开发验证需要当前仓库已安装 Node／npm 依赖、Python 3 和桌面构建工具。以下命令只使用隔离夹具，指定尚不存在的证据目录以保留旧回执。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 scripts/verify-dsh-desktop.py --suite request-usage --evidence-dir /tmp/dravion-network-usage-recheck
```

包内窗口验证可使用已安装的应用；脚本自动关闭本次测试进程并清理隔离数据，不连接真实账号调用模型。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-25-conversation-management/verify-window.py \
  --root /Users/dragonfly/codeproject/Dravion \
  --app /Applications/Dravion.app \
  --output /tmp/dravion-network-usage-window-recheck --suite request-usage
```

## 7. 参考

需求与实施沿用统一桌面客户端架构。源码未提交或推送，保留分支及已有工作区改动。

- [需求记录](../requirements.md#network-usage-20261125)与[阶段完成记录](../milestones/U-universal-desktop.md#network-usage-20261125)。
- 查询及身份来源：`apps/desktop-client/host/workspace-request-usage.ts`、`apps/desktop-client/host/workspace-usage.ts`、`apps/desktop-client/host/workspace-runtime.ts`。
- 界面及契约：`apps/desktop-client/renderer/request-usage.tsx`、`apps/desktop-client/renderer/network-settings.tsx`、`apps/desktop-client/shared/request-usage.ts`。
- [来源登记](../source-provenance.md)、[CC Switch 固定版本清单](../../third_party/cc-switch-usage/source-manifest.json)、[原函数一致性证据](assets/2026-11-25-network-usage/source-verification.json)。
