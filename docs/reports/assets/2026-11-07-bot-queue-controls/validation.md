# Bot 排队操作验证记录

本记录对应 R62／ADR-049，使用 2026-11-07 的工作区源码与构建 `20261107213352`。这是一轮增量验证，不更改其他功能或 FE 整体的验收状态。

## 自动化测试

先完成 `swift build --build-tests`，再执行 Bot 针对性测试与原生全量。针对性测试 20 项通过，耗时 0.752 秒；全量脚本退出 0，汇总登记 508 项，其中 506 项通过、2 项条件跳过。测试进程组有 60 秒硬超时，编译在测试计时前完成。

```text
swift test --skip-build --filter PersonalAssistantTests
✔ Test run with 20 tests in 1 suite passed after 0.752 seconds.

python3 Scripts/test.py
✔ Test run with 22 tests in 1 suite passed after 0.011 seconds.
✔ Test run with 52 tests in 11 suites passed after 0.424 seconds.
➜ Test aDispatchedRunGoesThroughTheRealServer() skipped.
➜ Test writesTheWorkbenchFixture() skipped.
✔ Test run with 432 tests in 42 suites passed after 31.330 seconds.
✔ Test run with 2 tests in 1 suite passed after 0.190 seconds.
```

新增五项回归覆盖原请求身份、重复操作保护、项目保持、其他调度限制，以及重启后的单条例外持久化。源码位于 `platforms/desktop/Tests/RelayCoreTests/PersonalAssistantTests.swift`。

| 用例 | 证明的边界 |
| --- | --- |
| `answerNowUsesTheSameMessageOnceAndOnlyOverridesThisEmployeesHours` | 同一消息只调用一次，预约执行后拒绝再次操作，下一条仍受工作时间约束 |
| `switchingQueuedEmployeeKeepsRequestAndProjectWithoutAnotherUserMessage` | 修改原记录，保留发送时的项目与消息，同步默认员工 |
| `answerNowStillHonorsModelWindowsDisabledEmployeesAndCallCapacity` | 模型时段、停用、连接并发继续阻挡调用 |
| `queuedControlsRejectInvalidTargetsAndUnconfirmedCalls` | 拒绝非法员工与非 Bot 记录，未确认调用阻挡后续回复 |
| `oneReplyOverrideSurvivesRestartAndIsClearedOnEmployeeChange` | 单条例外跨重启保留，换人后清除 |

`npm run verify` 的边界、许可和类型检查通过，但默认并行测试中四个 Temporal 套件的 `beforeAll` 报 `Hook timed out in 60000ms`：24 文件通过，4 文件失败，196 项通过、35 项跳过。再次默认运行在 60 秒进程组上限停止。独立 Temporal 服务探针能启动并关闭；`npm exec -- vitest run --maxWorkers=1` 最终退出 0，28 文件／231 项通过，用时 44.71 秒。没有修改默认测试配置。

仓库串行复核的前置条件是项目依赖与原有 Temporal 测试运行环境就绪。以下命令对整个测试进程组执行 60 秒硬上限。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 - <<'PY'
import os, signal, subprocess
p = subprocess.Popen(['npm', 'exec', '--', 'vitest', 'run', '--maxWorkers=1'], start_new_session=True)
try:
    code = p.wait(timeout=60)
except subprocess.TimeoutExpired:
    os.killpg(p.pid, signal.SIGKILL)
    p.wait()
    raise SystemExit('Tests exceeded 60 seconds')
raise SystemExit(code)
PY
```

## 原生窗口实点

临时 QA 应用与发行包使用同一 `Relay` 主程序，独立 bundle ID、独立数据目录。所有夹具连接都配置为 `/usr/bin/false`，不使用日常凭据或真实模型。

打开 Bot 后看到 DeepSeek 工程师因工作时间排队。展开“切换员工”菜单，出现其他支持 Bot 且已启用的员工；当前员工不重复列入，直连 App 员工未列入。

第一次点击“立即回答”，原记录从排队进入一次执行，随后显示 `/usr/bin/false` 的明确失败提示。原消息数量仍为一条，assignment ID、requestMessageID 未变，attempts 为 1，单条例外为 true；员工保存的工作时间与原有任务集合未变。

再通过原生输入框发送第二条隔离测试消息，该消息仍因工作时间排队，未继承上一条的例外。点击“切换员工”并选“Claude · 总调度”，原记录 ownerID 改为 architect、ownerRevision 加一，默认员工同步，执行一次后显示预期失败。两条用户消息和两个 assignment 的 ID 集合保持不变，没有新任务。

完整布尔检查与隔离记录保存在 [ui-verification.json](ui-verification.json)。原生图为 [排队卡片](native-before.png)、[员工菜单](native-menu.png)、[立即回答后的明确失败](native-answer-now.png)、[切换后的明确失败](native-switch.png)。对应 AX 文本一并保存；部分 AX 文本是工具的差量输出，不能单独当完整界面树。

## 离屏布局

最终发行程序生成四张图，人工查看了浅深色的 1240×820 与 1020×700 两种尺寸，两个按钮与说明均可见。离屏图不证明点击行为，也不证明真实模型回答。

前置条件是已有 debug 的 RelaySmoke、最终发行包及 Python 3。下面创建全新临时目录，显式使用正确的单数参数 `--render-fixture`，不接触日常数据。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 - <<'PY'
from pathlib import Path
import json, os, signal, subprocess, tempfile
root = Path.cwd()
fixture = Path(tempfile.mkdtemp(prefix='dravion-bot-queue-'))
subprocess.run([str(root / '.build/debug/RelaySmoke'), 'ui-fixture', str(fixture),
                str(root / 'release/Dravion.app/Contents/Resources/sidecars'), 'unused'], check=True, timeout=60)
state_path = fixture / 'data/state.json'
state = json.loads(state_path.read_text())
for run in state['runs']:
    run['status'] = 'succeeded'
state_path.write_text(json.dumps(state, ensure_ascii=False, indent=2))
env = dict(os.environ, RELAY_DATA_DIR=str(fixture / 'data'),
           RELAY_RENDER_DIR=str(fixture / 'shots'), RELAY_RENDER_BOT_QUEUE='1')
p = subprocess.Popen([str(root / 'release/Dravion.app/Contents/MacOS/Relay'),
                      '--ui-test', '--render-fixture'], env=env, start_new_session=True)
try:
    code = p.wait(timeout=60)
except subprocess.TimeoutExpired:
    os.killpg(p.pid, signal.SIGKILL)
    p.wait()
    raise SystemExit('Rendering exceeded 60 seconds')
if code:
    raise SystemExit(code)
print(fixture / 'shots')
PY
```

首次临时 QA 使用 debug 主程序时缺少 Sparkle 的 packaged rpath，未能启动；改用已打包的 release 主程序后完成实点，没有为临时包装修改产品代码。一次离屏调用误写成复数参数 `--render-fixtures`，在 60 秒上限停止；改用正确参数后退出 0，四图完整。以上失败不计入成功验证。

## 构建、安装与清理

`DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer python3 Scripts/bundle.py` 退出 0 并输出 `SIGNED_NATIVE_APP`。Xcode 报本机 CoreSimulator 版本较旧，本次 macOS 打包成功且未使用 iOS 模拟器。安装前确认没有运行中或未确认调用，正常退出旧版，备份后替换并重新启动。

版本 1.1.0／构建 `20261107213352`，主程序 SHA-256 为 `ab28310d1eda12a2ab17955799b1505cdaf7f9886b6a83666f642d859b05133f`。发行包与 `/Applications/Dravion.app` 主程序一致，严格签名验证通过。旧版 `20261107125256` 备份位置及源码、图片指纹见 [manifest.json](manifest.json)。

正式 Bot 页只读检查见到两个新按钮与原等待原因。只读数据库检查确认原待回复 ID 和原消息 ID 保留、attempts 仍为 0、callState 仍为 idle、未设置单条例外。没有复制真实数据库、凭据、私人聊天正文或日常应用日志到证据目录。

隔离窗口正常退出，进程检查未发现 QA、离屏渲染或打包进程残留；本轮没有启动调试浏览器。`git diff --check` 通过。完整临时日志路径保存在 manifest，仅供当前机器排查；长期结论在 [test-results.txt](test-results.txt)、[test-results.json](test-results.json) 和本记录中。
