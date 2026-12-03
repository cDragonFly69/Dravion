# 打包后应用的会话页截图

这些图片是用 `release/Dravion.app/Contents/MacOS/Relay --ui-test --render-fixture` 渲染的夹具，不是真实运行，也没有读取日常数据或调用模型。数据目录由 `RelaySmoke ui-fixture` 在 `/tmp` 下新建，渲染目录是当前文件夹。

`light-session-direct.png`、`dark-session-direct.png`：员工私聊，夹具。
`light-session-channel.png`、`dark-session-channel.png`：常驻群，夹具。
`light-session-task-chat.png`、`dark-session-task-chat.png`：项目任务群聊，夹具。
`light-session-task-process.png`、`dark-session-task-process.png`：项目任务过程视图，夹具。

`light-handoff-plane-flight.png`：纸飞机飞行中的固定帧夹具，展示会话页任务群状态条上的移交图层，760×320 裁切，不是真实移交。它来自 `RELAY_RENDER_PLANE=1`，使用真实的 `handoffFrom` 事件和同一个 `RelayHandoffPlaneLayer`，固定在中途 55%。

渲染命令：

```sh
D=$(mktemp -d /tmp/dravion-packaged-fixture.XXXXXX)
platforms/desktop/.build/debug/RelaySmoke ui-fixture "$D" platforms/desktop/.sidecars none
RELAY_DATA_DIR="$D/data" \
RELAY_RENDER_DIR="$PWD/docs/reports/assets/2026-11-06-session-merge/packaged" \
RELAY_RENDER_SESSIONS=1 \
  platforms/desktop/release/Dravion.app/Contents/MacOS/Relay --ui-test --render-fixture
RELAY_DATA_DIR="$D/data" \
RELAY_RENDER_DIR="$PWD/docs/reports/assets/2026-11-06-session-merge/packaged" \
RELAY_RENDER_PLANE=1 \
  platforms/desktop/release/Dravion.app/Contents/MacOS/Relay --ui-test --render-fixture
```

打包信息在 `PACKAGE.txt`。这些图只证明打包后的应用能离屏渲染会话页，不证明真实用户数据或真实模型调用。
