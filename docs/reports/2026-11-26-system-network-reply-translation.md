# 整机网络与接收译文折叠

整机网络和接收译文展开／收起已完成并安装，安装版实际窗口复测通过。原有会话、配置和知识数据保持完整，测试窗口与进程均已清理。

## 做完了什么

网络页默认查看整台电脑，能看到独立应用的当前 TCP 连接与 UDP 套接字。可以按应用名、地址或 PID 筛选，展开查看所属应用、协议、接口和累计收发量；切换到 Dravion 可查看原代理记录，Token 用量仍在原二级导航。

系统读取有五秒上限，相同时间的读取合并；退出时取消命令。关闭面板、切换到 Token 或隐藏应用后停止刷新，不常驻采集进程。失败明确显示原因和重试入口。

接收回复保留原文，下方显示小翻译图标、“译文”和展开箭头。译文默认展开，收起期间继续接收结果，后续更新不会自行展开；再次展开不重复请求。关闭翻译后仅显示原文，发送译文保留此前确认的气泡下方布局。

这次还修复了群聊清理首尾空白后无法通过宿主原文校验、翻译模型或连接变化后不自动重新读取，以及已保存旧回复被前端完成门槛挡住的问题。失败和未完成轮次仍由原宿主校验。

## 验证范围与边界

系统观察目前在 macOS 实测；Windows 会明确提示该范围未接入，仍可切到 Dravion。系统返回 IP 和所属进程，无法证明请求域名、谁主动发起 TCP 连接或是否经过代理，因此不猜测这些信息；路线和未报告的字节显示“未知”。首次观察时间不等于真实建立时间。

最多显示 500 条当前连接，范围说明会显示系统返回总数。TCP 监听端口不在列表中，UDP 可能没有固定远端，采样间隔内结束的短连接可能漏过；这不是抓包或完整历史日志。现有外部应用网络设置不受影响。

接收翻译针对已完成、已持久化的回复。实时公开进展没有稳定的原消息校验身份，本次没有新增进展翻译协议，也不读取或翻译私有推理。

## 证据

自动回归覆盖解析、错误、上下限、生命周期、迟到结果隔离、翻译状态和私聊／群聊入口。窗口验证使用真实 Electron、独立网络测试进程和隔离聊天，未使用用户聊天或真实模型调用。

| 验证 | 结果与记录 |
| --- | --- |
| 网络、翻译及聊天定向回归 | [1,173 项通过，类型检查通过](assets/2026-11-26-system-network-reply-translation/targeted/verification.json)，每进程组 60 秒硬上限 |
| 构建 | [前端与宿主构建通过](assets/2026-11-26-system-network-reply-translation/development-build/verification.json) |
| 仓库完整验证 | [边界、许可、架构、类型和四组测试通过](assets/2026-11-26-system-network-reply-translation/repository/verification.json)，2,103 项通过、1 项跳过 |
| 整机窗口 | [独立外部进程的真实流量与计数增长通过](assets/2026-11-26-system-network-reply-translation/window-system/system-network-checks.json)，[运行回执](assets/2026-11-26-system-network-reply-translation/window-system/bundle-verification.json) |
| 译文窗口 | [原文、默认展开、键盘、收起时 SSE 更新、私聊与群聊通过](assets/2026-11-26-system-network-reply-translation/window-translation/reply-translation-checks.json)，[逐项几何](assets/2026-11-26-system-network-reply-translation/window-translation/reply-translation-geometry.json) |
| 原网络功能回归 | [直连／代理、实时 Token、主题和窄栏通过](assets/2026-11-26-system-network-reply-translation/window-regression/bundle-verification.json) |
| 签名候选与安装版 | [候选网络](assets/2026-11-26-system-network-reply-translation/candidate-system-network/bundle-verification.json)、[候选译文](assets/2026-11-26-system-network-reply-translation/candidate-reply-translation/bundle-verification.json)、[安装版网络](assets/2026-11-26-system-network-reply-translation/installed-system-network/bundle-verification.json)、[安装版译文](assets/2026-11-26-system-network-reply-translation/installed-reply-translation/bundle-verification.json)均通过，验收前后包摘要一致 |
| 安装与清理 | [保护安装](assets/2026-11-26-system-network-reply-translation/installation.json)、[最终签名、源码与清理核对](assets/2026-11-26-system-network-reply-translation/delivery-verification.json)通过 |

安装版本为 0.1.0，构建号为 20261126173734。签名验证通过，4,404 个构建输入在打包前后和交付核对时一致；安装版网络与译文复测分别用时 12.170 秒和 10.329 秒，均设 60 秒硬超时。详见[打包记录](assets/2026-11-26-system-network-reply-translation/package/build.json)。

本次安装前后实际读取均为 398 条消息、179 项委派，消息、配置、知识库和文件产物摘要一致；数据库检查正常，活动或未确认任务数为零。旧版保留在安装记录指定的废纸篓目录，未清空废纸篓。七次窗口测试的进程、端口和临时目录均已清理，日常应用正常运行。

整机测试由验收脚本直接启动独立 Node 进程，流量未进入 Dravion 代理；系统真实采集到累计发送与接收从 24,576 字节增加到 49,152 字节。测试时也观察到外部 Chrome，Codex 与 Claude 在该次采样未出现，未将静态运行进程列表冒充活跃连接证明。

译文窗口使用明确合成的翻译请求响应和真实回环 HTTP／SSE，证明交互与流式更新；它不证明外部翻译供应商可用。宿主原文与完成资格由定向测试覆盖。网络截图仅筛选本次测试的回环连接，不归档用户真实地址。

以下截图来自安装版隔离窗口，沿用 Muyu 参考的紧凑字体与间距。新增全机范围是本次用户扩展需求，没有把目视检查宣称为整窗逐像素一致。

![整机网络浅色](assets/2026-11-26-system-network-reply-translation/installed-system-network/system-network-light.png)
![接收译文展开](assets/2026-11-26-system-network-reply-translation/installed-reply-translation/reply-translation-private-light.png)
![接收译文收起](assets/2026-11-26-system-network-reply-translation/installed-reply-translation/reply-translation-private-collapsed.png)

## 自己复核

在安装后的应用右栏打开网络，默认范围为整台电脑；按应用名称或 PID 筛选，展开查看数据。打开双向翻译后，完成的英文回复下方应显示可展开的译文，收起后原文仍可阅读。

开发复验须在仓库根安装依赖，具备 macOS 图形会话与回环监听权限。以下命令使用隔离数据和合成翻译，不调用真实模型，输出目录须不存在。

```sh
python3 scripts/verify-dsh-desktop.py --suite network-translation --evidence-dir /tmp/dravion-network-translation-tests
npm run build --workspace @dravion/desktop-client
python3 docs/reports/assets/2026-11-26-system-network-reply-translation/verify-window.py --root "$PWD" --suite system-network --evidence /tmp/dravion-system-network-window
python3 docs/reports/assets/2026-11-26-system-network-reply-translation/verify-window.py --root "$PWD" --suite reply-translation --evidence /tmp/dravion-reply-translation-window
```

## 参考

本次对应 [R29／R77／R82／R92／R96 需求细化](../requirements.md#system-network-reply-translation-20261126)、[ADR-075](../decisions.md#adr-075) 和 [D 阶段完成记录](../milestones/D-desktop-client.md#system-network-reply-translation-20261126)。来源与复用说明见 [source-provenance.md](../source-provenance.md)。

系统适配位于 `apps/desktop-client/electron/system-network.ts`，网络界面为 `apps/desktop-client/renderer/network-panel.tsx`，翻译组件为 `apps/desktop-client/renderer/translation.tsx`。保留原分支和已有工作区修改，未创建提交或推送。
