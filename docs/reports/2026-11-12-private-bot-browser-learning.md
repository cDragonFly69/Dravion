# 私人 Bot 与浏览器学习链路

日期：2026-11-12。需求：R90；关联 R50–R52、R57、R82、R85、R86。决策：[ADR-065](../decisions.md)。

## 结论

Bot 已经从员工调度中拆开，左侧员工名单不再包含 `Pi · Bot`。Bot 继续使用 Pi 的模型 API、工具和持久会话，但不会获得员工 `route_work`，也不能把自己伪装成“调用员工”。旧版本留下的私人 Bot 分工状态可以在“立即回答”时清理，不再把消息永久卡在队列。

浏览器学习链路已经恢复到同一工作区内：分享链接后浏览器自动出现在右侧，可以读取真实 DOM、检查视频、连续抽取多个时间点画面，并把带用户原始链接的汇总交回知识库入库。Electron 隔离测试实际完成了 0.5、2.5、4.5 秒三帧，跨域 Canvas 被拒时也会改用可见视频区域截图。

安装版最后的模型回答被外部账号阻塞。native session 已确认请求模型是用户选择的 `deepseek-flash`，但 CC Switch 当前 `Agent Router xsj` Key 返回 `401 unauthorized client detected`。这不是应用仍把模型改成了 `gpt-6-astra`；后者是另一个已修复的模型覆盖问题。

## 做完了什么

### 私人 Bot 边界

`RelayRole.personalAssistant` 成为唯一私人身份标记。桌面快照、群成员、@ 候选、派单和工作流统一使用 `assignableEmployees()`，`pi-bot` 只保留在内部角色表中供 Bot 会话使用。

Bot 详情不再出现“回答员工”选择，只显示 Bot 自己的连接、模型和工作项目。`sendAssistant` 与重试不再创建 `assistantWorkPolicy`，Pi 也不再收到 `route_work`。旧私人 assignment 若仍带 `workRouting`，用户点击“立即回答”时会先清除无效路由，再按正常调度重试。

### 模型连接

CC Switch 继续作为默认的地址和密钥来源，但只负责连接凭据。Bot 选择的模型不再被 CC Switch 默认模型覆盖；CC Switch 改变当前服务商时，只有空模型才回退到该服务商的默认值。

本次实测的 Pi 配置文件真实使用：

```text
endpoint: https://agentrouter.org/v1
model: deepseek-flash
```

API Key 仍只通过子进程环境变量传给 Pi，没有写入报告、日志或持久状态。

### 右侧浏览器与视频证据

浏览器使用固定的 `persist:dravion-browser` 隔离分区，登录 Cookie 可跨重启保留，同时不读取用户日常 Chrome 的数据。页面关闭、导航、用户接管和窗口隐藏继续撤销旧租约。

浏览器工具现在串行处理并发调用，避免 Pi 同时发起三个 `video_frame` 时只有一个成功。视频取帧以 `requestVideoFrameCallback` 返回的真实解码时间为准；播放到结尾或缓存跳转后，下一次取帧会恢复媒体状态。Canvas 因跨域媒体被拒时，Electron 对当前可见视频区域执行 `capturePage`。

### 学习汇总入库

学习结果继续通过宿主单写者解析 `<dravion-knowledge>`，知识类型说明增加了 `video 视频要点`。私人 Bot 的公共知识卡必须有 URL；模型漏填时，宿主只会补入本轮用户消息中真实出现的第一个 HTTP(S) 链接，不接受模型自己编造的来源。

## 实际效果

安装版中 Bot 位于顶部私人入口，员工分组不再显示 `Pi · Bot`。点击“立即回答”后，旧的失败消息重新进入执行，右侧浏览器自动打开本地学习夹具，`snapshot` 成功读到了真实 DOM 和暗号“蓝鲸 47”。

![安装版：Bot 与员工分组已分开](assets/2026-11-12-private-bot-browser-learning/installed-app.png)

浏览器隔离夹具截图如下。页面为本次本地学习材料，不是外部网站内容。

![Electron 内置浏览器夹具](assets/2026-11-12-private-bot-browser-learning/electron-browser.png)

## 验证

| 验证 | 结果 |
| --- | --- |
| 仓库 `npm run verify` | 50 个测试文件、560 项通过；边界、许可、架构清单和类型检查通过 |
| 桌面客户端 | 21 个测试文件、312 项通过 |
| Electron 浏览器夹具 | 13 组检查通过，含并发串行、连续三帧、接管撤权和跨域截图兜底 |
| Pi / PersonalAssistant 定向测试 | Bot 无员工路由、旧路由清理、native session 和知识入库通过 |
| 安装版 | 构建 `20261112141825`，严格签名通过，应用保持打开 |

完整原生 `Scripts/test.py` 在 60 秒硬上限到达时仍在运行，被执行器终止，因此没有记为全量通过。相关 Pi、知识库、CC Switch 和 PersonalAssistant 定向套件已经通过；日志保留在 `platforms/desktop/.build/native-tests.log`。

## 仍被什么阻塞

CC Switch 当前 `Agent Router xsj` 对 `deepseek-flash` 返回：

```text
401: unauthorized client detected
```

同一请求在 Pi session 中记录的模型确实是 `deepseek-flash`，因此应用侧模型选择已经一致。需要用户在 CC Switch 中改用可接受当前客户端的服务商或更新该服务商 Key，然后重试 Bot 消息。应用没有自动切换服务商，也没有读取其他非当前配置的密钥。

## 怎么复核

启动本地学习夹具：

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 -m http.server 18473 --bind 127.0.0.1 --directory docs/fixtures
```

然后在 Bot 中发送：

```text
请用内置浏览器打开 http://127.0.0.1:18473/assistant-browser-learning.html，
读取暗号并连续查看 0.5、2.5、4.5 秒画面，最后把带原始链接的学习汇总写入知识库。
```

浏览器应出现在主界面右侧。页面暗号为“蓝鲸 47”，三段颜色依次是深青、灰紫、玫瑰色。

Electron 适配可从仓库重跑：

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
node test/browser-electron.run.mjs
```

## 安装与证据

| 内容 | 值 |
| --- | --- |
| 安装位置 | `/Applications/Dravion.app` |
| 版本 / 构建 | `0.1.0 / 20261112141825` |
| app.asar SHA-256 | `256fb6829bdef1a30da337f6f5a220c05ec3b5dbfee8b45e90bb3ded23272fcb` |
| 原生宿主 SHA-256 | `e0902d8e4c47f1386d83d8a766774899b76cea8ac649f08272a40133aec12feb` |
| 安装前旧版 | `/Users/dragonfly/.Trash/Dravion-private-bot-browser-previous-20261112-1418.app` |
| 代码签名 | `codesign --verify --deep --strict` 通过 |

- [Electron 检查记录](assets/2026-11-12-private-bot-browser-learning/electron-browser.json)
- [Electron 原始日志](assets/2026-11-12-private-bot-browser-learning/electron-browser.log)
- [安装版界面](assets/2026-11-12-private-bot-browser-learning/installed-app.png)

本轮没有提交、切分支、创建 worktree、推送或部署。
