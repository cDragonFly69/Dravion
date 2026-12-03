# 纸飞机移交特效离屏夹具

这些图片全部由隔离的数据目录离屏渲染，不读取日常数据，也不调用模型。夹具里的任务是已结束的静态数据，所有客户端可执行文件都指向 `/usr/bin/false`。

- `*-handoff-plane-flight.png`：`RelayHandoffPlaneLayer` 的飞行中途帧，进度 55%，用夹具里真实的 `handoffFrom` 事件（Claude · 总调度 → Codex · 工程师）和真实头像锚点绘制。
- `*-handoff-plane-landing.png`：同一事件的落点光晕帧，进度 45%；光晕半径按落点头像大小向外展开。
- `*-handoff-taskgroup.png`：真实任务群与真实员工状态条，飞行帧固定在 55%，用来确认状态条上方的弧线不被裁掉。
- `*-trajectory-legend.png`：轨迹面板的车道头像锚点，浅色和深色各一张。
- `*-trajectory-handoff.png`：轨迹面板上的飞行中途帧，固定 55%，用同一事件和车道头像锚点。
- `*-conversation-trajectory.png`：打开带历史移交的旧任务；面板不播放纸飞机，因为历史在 `historyReady` 之前已经记为已见。

这些是界面证据，不是真实运行截图。渲染命令：

```sh
D=$(mktemp -d /tmp/dravion-plane-fixture.XXXXXX)
platforms/desktop/.build/debug/RelaySmoke ui-fixture "$D" platforms/desktop/.sidecars none
RELAY_DATA_DIR="$D/data" RELAY_RENDER_DIR="$D/shots" \
  RELAY_RENDER_READING=1 platforms/desktop/.build/debug/Relay --ui-test --render-fixture
```
