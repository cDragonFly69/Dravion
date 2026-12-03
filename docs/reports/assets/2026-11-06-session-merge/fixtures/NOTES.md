# 统一会话页离屏夹具

这些图片由 `RELAY_RENDER_SESSIONS=1` 离屏渲染真实 `RelayWorkbenchSessions` 页面，覆盖私聊、常驻群、项目任务的群聊与过程两种视图，浅色和深色各一套。它们是界面夹具，不是真实运行截图；数据来自隔离目录，连接器仍是夹具的 `/usr/bin/false`，没有调用模型。

项目任务夹具带着一次历史 `handoffFrom` 移交事件。打开页面时历史已经记为已见，所以纸飞机不重播；轨迹面板里能看到交接记录。要看成飞行中的纸飞机，使用之前的 `RELAY_RENDER_PLANE` 固定帧夹具。

`RELAY_RENDER_MERGE_DESIGN` 仍然保留为独立的三栏静态设计稿，不是这里的真实会话页；两者不要混用。

渲染命令：

```sh
D=$(mktemp -d /tmp/dravion-session-fixture.XXXXXX)
platforms/desktop/.build/debug/RelaySmoke ui-fixture "$D" platforms/desktop/.sidecars none
RELAY_DATA_DIR="$D/data" \
RELAY_RENDER_DIR="$PWD/docs/reports/assets/2026-11-06-session-merge/fixtures" \
RELAY_RENDER_SESSIONS=1 \
  platforms/desktop/.build/debug/Relay --ui-test --render-fixture
```

文件：

- `light-session-direct.png`、`dark-session-direct.png`：员工私聊，右栏没有任务轨迹。
- `light-session-channel.png`、`dark-session-channel.png`：常驻群，右栏是成员卡和“没有任务轨迹”。
- `light-session-task-chat.png`、`dark-session-task-chat.png`：项目任务的群聊视图，含状态条、置顶分工和轨迹。
- `light-session-task-process.png`、`dark-session-task-process.png`：项目任务的过程视图，嵌在会话页里，页面只有一个轨迹面板。
