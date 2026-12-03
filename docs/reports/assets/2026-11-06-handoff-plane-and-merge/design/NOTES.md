# 群聊与会话合并静态设计稿

这两张图是离屏夹具渲染的静态设计稿，用来确认统一会话页的信息层级；它们不是可点击的原型，也不是真实运行截图。生成时（2026-11-06 上午，用户确认之前）真实侧栏、导航和 `platforms/desktop/AGENTS.md` 都还没有改动。

后来用户确认了合并方案，第二期 A 已经改了真实侧栏、会话页和 AGENTS.md。这两张图仍然只代表确认前的设计稿，不随实现更新；实现后的会话页截图见 `docs/reports/assets/2026-11-06-session-merge/fixtures/` 和 `packaged/`，设计和实现的出入见设计文档第 9 节。

| 文件 | 主题 | 性质 |
| --- | --- | --- |
| `light-session-merge.png` | 浅色 | 静态设计稿，离屏夹具 |
| `dark-session-merge.png` | 深色 | 静态设计稿，离屏夹具 |

图里复用了现有的任务群、状态条、置顶分工、轨迹面板和员工卡片。左栏的“私聊 / 常驻群 / 项目任务”和两个常驻群是设计夹具里的静态示例，不写入日常数据。

渲染命令：

```sh
D=$(mktemp -d /tmp/dravion-merge-design.XXXXXX)
platforms/desktop/.build/debug/RelaySmoke ui-fixture "$D" platforms/desktop/.sidecars none
RELAY_DATA_DIR="$D/data" RELAY_RENDER_DIR="$D/shots" \
  RELAY_RENDER_MERGE_DESIGN=1 platforms/desktop/.build/debug/Relay --ui-test --render-fixture
```
