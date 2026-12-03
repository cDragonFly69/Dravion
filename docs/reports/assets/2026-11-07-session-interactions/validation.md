# R63 验证记录

日期为 2026-11-07。本记录对应会话键盘、切换性能、右栏二级标签和启用样式；所有发送在独立 QA 数据目录完成，连接程序固定为 `/usr/bin/false`，没有发送真实模型消息。

## 自动验证

最终原生全量进程退出 0，四目标报告 22、53、435、2 项，核心目标 30.404 秒。`aDispatchedRunGoesThroughTheRealServer` 和 `writesTheWorkbenchFixture` 按原配置跳过。构建不计入 60 秒限制，完整测试进程组由 `Scripts/test.py` 设置 60 秒硬超时。

新覆盖包括 `RelayEventHistoryTests.backgroundHistoryMergesLiveAppendsAndSharesReaders`、`corruptHistoryFailsAndCanBeRetriedWithoutOverwritingCache`、`decoderAcceptsBothTimestampFormatsAndRejectsInvalidDates`，以及 `RelayInputHistoryKeysTests.returnSendsAndShiftReturnInsertsNewline`。原生编辑器的 marked text、选区替换、Shift+Enter 换行及发送后清空均有断言。并发历史用例含 650 条已有记录和 620 条实时追加，取消一位读者后仍完整保留 1270 个唯一事件。

仓库 `npm run verify` 退出 0：边界、许可、类型检查及 28 个测试文件的 231 项测试通过。结论行保存在 [test-summary.txt](test-summary.txt)，完整临时日志为 `/tmp/dravion-session-verify.log` 与 `platforms/desktop/.build/native-tests.log`，随临时／构建目录清理。

一次中间全量运行与 Release 编译并行，已有 `RelayCodexTests.gracefulTimeoutKeepsItsTimeoutReason` 未在时限内观察到 `turn/interrupt` 而失败；最终未并行编译的全量运行通过。没有改动或跳过该测试。中间完整记录为 `/tmp/dravion-session-native-concurrent.log`，此处保留失败名称和原因，避免把失败当作未发生。

## 原生交互

先用 Debug QA 排查，再用最终 Release 包的主程序复核输入路径。QA 自身有独立 bundle ID 和数据目录；Release QA 为加入隔离环境启动器重新签名，安装包仍保留 Apple Development 签名。

| 场景 | 观察与证据 |
| --- | --- |
| 私聊、常驻群、任务群 Enter | 各保存一条对应标记消息，输入清空，数据核对见 [消息检查](live-message-verification.json) |
| Shift+Enter | 光标插入真实换行，第二行仍留在输入框；[最终发布版截图](release-multiline.png) 和 [AX 文本](release-multiline.ax.txt) |
| 长按 Return 后再次 Return | `RELEASE-ENTER-01` 的两行消息只保存一次；空输入不再产生消息 |
| @ 候选 Return | 候选关闭，输入变成员工提及，未新增 @ 消息；[AX 记录](release-mention-selected.ax.txt) |
| 连续切换会话 | 三轮私聊／常驻群／任务切换，选中项正确，私聊草稿每轮恢复；[检查结果](session-switches.json) |
| 右栏切换 | 七次成员／轨迹／事件切换，始终只有一个选中标签；[检查结果](inspector-switches.json) |
| 事件搜索及定位 | 搜索 `swift` 得到 5 条相关事件，清除后恢复 12 条；目标节点可切入过程并定位，面板全高；[截图](live-events.png) |
| 员工状态 | 成员卡关闭 Codex 后，员工详情同步停用；详情再启用后返回私聊，状态和草稿正确；[成员双态](live-member-states.png)、[员工页](live-employee-disabled.png) |

实机排查中明确复现过两项缺陷：Shift+Enter 默认提交编辑而没有换行；两次快速 Return 在字段编辑器刷新前重复发送旧文本。分别用原生 `insertNewlineIgnoringFieldEditor` 和同一编辑器的发送后文本同步修复。中间两条重复标记留在隔离数据库，最终单条断言使用不同标记，未删除失败证据来制造通过。

中文组词保护由真实 `NSTextView.setMarkedText` 单元测试覆盖。自动化注入按键未可靠展示系统拼音候选窗，因此没有宣称完成第三方中文输入法的人工组词验证；中文已提交文本的多行发送已实测。

## 性能实验

使用 [history-probe.swift](history-probe.swift) 链接最终 Debug `RelayCore.o`，生成 1 万条合成事件（1,898,890 字节），不读取用户历史。旧策略逐条创建解码器并为每个日期创建格式化器，当前策略直接调用生产 `loadFullEventHistory`；两者结果完全一致。

单次测量为旧解码 3519.634 毫秒、后台完整读取 997.139 毫秒、读取等待期间主线程检查点 0.823 毫秒、第二次缓存读取 0.005 毫秒。原始数值见 [history-performance.json](history-performance.json)。它证明此读取不占住主线程及解码批次复用收益，不是用户实际点击的端到端时延保证。

## 构建、安装和数据核对

`python3 Scripts/bundle.py` 生成 Release 1.1.0（20261107222725），严格递归签名与 plist 检查通过。安装到 `/Applications/Dravion.app` 后，主程序 SHA-256 与发布包一致；版本、哈希、可回退的旧包位置见 [构建清单](build-manifest.json)。

日常应用更新前显示调度器空闲，正常退出后替换并重开，只读检查新菜单，未在真实会话输入或发送消息。29 个任务的 ID／状态摘要、员工启用配置、29 份事件文件摘要以及 115 条消息的数量均一致。输入历史仍为 12 份；退出及页面失焦触发写盘，原始字节摘要不同，未据此宣称逐字节不变。草稿恢复的行为证据来自隔离窗口。[安装数据核对](installed-data-verification.json) 如实保留各项结果。

最终包生成 20 张浅深色离屏截图，涵盖成员、轨迹、事件、私聊、常驻群、过程、@ 候选、员工详情与较矮窗口。离屏图仅证明布局；交互结论以上述原生操作为准。QA 进程已退出，本次创建的 21st 参考标签页已通过 Chrome 原生界面关闭，未关闭用户其他标签或浏览器。

## 复现命令

需要完整 Xcode、仓库已有依赖及本机签名身份。下面的路径以该仓库为工作目录，性能探针只使用临时合成数据。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
cd platforms/desktop
python3 Scripts/test.py
python3 Scripts/bundle.py
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer xcrun swiftc \
  -parse-as-library -I .build/out/Products/Debug \
  ../../docs/reports/assets/2026-11-07-session-interactions/history-probe.swift \
  .build/out/Products/Debug/RelayCore.o -o /tmp/dravion-history-probe
/tmp/dravion-history-probe
```

截图复现需先用 `RelaySmoke ui-fixture` 创建新的隔离目录，再以 `--ui-test --render-fixture` 运行应用；指定 `RELAY_DATA_DIR`、`RELAY_RENDER_DIR` 及 `RELAY_RENDER_SESSIONS=1` 或 `RELAY_RENDER_CHAT_CONTROLS=1`。本轮临时夹具位于 `/tmp/dravion-session-interactions-20261107`，不是长期证据来源。
