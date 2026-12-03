# 打包后应用的界面截图

这些截图由打包后的 `platforms/desktop/release/Dravion.app`（1.1.0，构建 20261106111244）在隔离数据目录中离屏渲染，不是日常运行窗口的截屏。所有连接器仍指向夹具的 `/usr/bin/false`，没有调用模型。

任务会话和任务群截的是带历史移交的夹具：打开时历史已经记为已见，所以画面里不播放纸飞机。纸飞机飞行和落点单独用固定帧夹具出图，分别是 `light-plane-flight.png`、`light-plane-landing.png` 及深色版本；它们不是真实运行截图。

渲染命令：

```sh
D=$(mktemp -d /tmp/dravion-package-shots.XXXXXX)
platforms/desktop/.build/debug/RelaySmoke ui-fixture "$D" platforms/desktop/.sidecars none
RELAY_DATA_DIR="$D/data" RELAY_RENDER_DIR="$D/shots" RELAY_RENDER_READING=1 \
  platforms/desktop/release/Dravion.app/Contents/MacOS/Relay --ui-test --render-fixture
```

打包没有安装、替换或签名发布日常应用；只更新了仓库里的 `release/Dravion.app` 构建产物。
