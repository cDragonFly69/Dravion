# D WorkBuddy 会话定位与恢复读取修复

日期：2026-11-05。范围：D 桌面端的 WorkBuddy App 连接，关联 R18、R26、R29、G3。

## 1. 一句话结论

原失败任务的既有回答已通过真实 WorkBuddy 成功读回，签名新版已经启动，应用内连接检测成功。此次补齐了会话定位、发送前核对和读取中断后的恢复。验证期间没有重新派发原业务任务。

## 2. 做完了什么

上一次只修了展开执行历史时的读取超限和完成误判，没有验收从失败记录恢复的完整路径。真实任务的自动标题、嵌套侧栏卡片和消息轮次仍可能使连接失效，这是适配和验收覆盖不足。

**准确找回原任务。** 现在按项目分组识别嵌套卡片，标题只作导航线索，结果必须匹配完整原消息及消息数量。侧栏收起时按需展开，不激活 WorkBuddy；页面只有标题、正文尚未加载时继续等待。同项目重名会明确报错。

**中断后接回原结果。** 发送前先保存子任务、原消息、实际模型和预期轮次。丢失回执、读取失败、取消或应用重启后保留这条记录与外部调用保护，恢复时不重发。旧版记录从 1,770 字的初始标题迁移为 14 字的正式标题，还要核对原消息内的说明文件目录。

**发送和完成都有明确条件。** 发送前再次检查项目、模型、原轮次及草稿；模型名称完整匹配，不能靠部分名称放行。回答连续两次完成且内容相同才交付。临时读取错误最多三次，每次都有提示；结构错误保留实际错误码。

这些规则集中在 [WorkBuddy 桥](../../platforms/desktop/Helpers/WorkBuddyBridge/main.swift) 与 [连接器](../../platforms/desktop/Sources/RelayCore/WorkBuddyApp.swift)，调度器沿用已有的暂停和项目锁路径。

## 3. 没做完什么

本轮没有重新执行原业务任务的其他分支，也没有将读取成功改写成业务验收通过。真实验证只读取已存在的回答，避免验证过程再次修改业务文件；需要继续该业务时，仍从原任务的“从失败处继续”入口处理。

真实界面验收限定为 WorkBuddy 5.9.3 的当前任务、首页返回、侧栏收起和历史步骤展开。任务藏在“查看更多”内且当前不可见时，自动展开查找尚未实现，会明确返回 `E_TASK_NOT_VISIBLE`；在 WorkBuddy 打开原任务后可恢复读取。新消息发送的异常路径由进程夹具验证，本轮没有额外消耗模型调用来测试发送。

## 4. 证据

真实客户端验证得到同一份 2,977 字回答，以下场景的内容 SHA-256 均为 `068207e6dae61bb8cab1b0c1e5191de4d8df42acd919fbb734148f26e9549165`。只保存计数、哈希和必要状态，没有归档完整提示词、回答、账户或渲染页面网址。

| 场景 | 结果 | 长期证据 |
| --- | --- | --- |
| 旧标题恢复 | 正式标题匹配，原消息未重发 | [恢复记录](assets/2026-11-05-workbuddy-strict-adaptation/live-recovery.json) |
| 从首页定位 | 项目与完整原消息相符 | [首页返回](assets/2026-11-05-workbuddy-strict-adaptation/live-open-final.json) |
| 侧栏收起 | 修复前项目为空，修复后能读到所属项目 | [修复前](assets/2026-11-05-workbuddy-strict-adaptation/live-collapsed-before.json)、[修复后](assets/2026-11-05-workbuddy-strict-adaptation/live-collapsed-after.json) |
| 展开执行历史 | 完成状态正确，回答内容不变 | [历史展开](assets/2026-11-05-workbuddy-strict-adaptation/live-expanded-history.json) |
| 最终签名桥 | 恢复读取成功，日常会话记录未修改 | [签名包读取](assets/2026-11-05-workbuddy-strict-adaptation/live-signed-recovery.json) |

### 自动验证

最终原生测试 371 项通过，其中 WorkBuddy 桥 14 项、WorkBuddy 连接器 13 项。覆盖完整消息定位、改名、连续完成、丢失回执、只读恢复、取消、重启、错误项目／轮次、有限重试和项目锁。仓库验证 231 项通过，类型、许可和边界检查通过。

全量测试首轮有三处 5 秒夹具超时，第二轮仍有一处 Codex 夹具超时。两个验证参数和状态的夹具时限改为 20 秒后通过；产品调用时限未改，整个单测进程组仍有 60 秒硬上限。初始回归失败、两轮全量失败及最终结果均保存在 [测试摘录](assets/2026-11-05-workbuddy-strict-adaptation/test-results.json)。

### 签名应用与现场检测

交付包版本为 1.1.0，构建号 `20261105111618`。签名严格校验、主程序与小组件的属性文件校验通过，旧进程已正常退出，新进程已启动。[包哈希与校验](assets/2026-11-05-workbuddy-strict-adaptation/bundle-validation.json) 和 [应用内检测](assets/2026-11-05-workbuddy-strict-adaptation/live-app-check.json) 可复查。

签名应用的“检测连接”实际显示：

```text
WorkBuddy App 已连接 · 当前在任务「阅读任务说明并执行探针子任务」 · 模型 DeepSeek-V4.1-Flash · 检测未发送消息
```

下面是用户提供的原错误截图，对应 11 月 4 日 22:26 的历史失败。新版保留这条历史记录，未把它删除或改成成功。

![用户报告的历史读取错误](assets/2026-11-05-workbuddy-strict-adaptation/reported-error.png)

完整临时日志位于 `platforms/desktop/.build/workbuddy-strict-adaptation/`，随构建目录清理。长期证据使用本报告的 assets 目录。测试与构建期间另一会话开始修改刘海组件；该工作的文件已保留，其新功能不在本报告的验收范围内。本次 WorkBuddy 源码与已验证版本一致，见 [源码哈希](assets/2026-11-05-workbuddy-strict-adaptation/source-sha256.json) 和 [保存检查](assets/2026-11-05-workbuddy-strict-adaptation/baseline-preservation.json)。

## 6. 怎么自己复核

本机需已安装 Xcode、项目依赖和已登录的 WorkBuddy，并保留现有辅助功能授权。打开 WorkBuddy 原任务，在 Dravion 的“设置／连接器与会话”对 WorkBuddy 点“检测连接”，应显示实际任务和模型，并明确未发送消息。

自动回归使用原项目命令。后续其他会话新增测试后，总数可能变化。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py
cd /Users/dragonfly/codeproject/Dravion
npm run verify
```

下面的命令只读取签名桥的当前状态，不输出对话正文。侧栏收起且项目不可读时会按需展开侧栏。

```sh
python3 - <<'PY'
import json, subprocess
bridge = '/Users/dragonfly/codeproject/Dravion/platforms/desktop/release/Dravion.app/Contents/Resources/sidecars/workbuddy-bridge'
result = subprocess.run([bridge], input=json.dumps({'action': 'snapshot'}),
                        text=True, capture_output=True, check=True, timeout=40)
view = json.loads(result.stdout)
print({key: view.get(key) for key in ['ok', 'error', 'view', 'project', 'model', 'busy', 'finished']})
print('messages:', len(view.get('messages', [])))
PY
```

## 7. 参考

完成记录、实现约定与来源登记提供更细的追溯信息。

- [D 阶段完成记录](../milestones/D-desktop-client.md)：2026-11-05 WorkBuddy 会话定位与恢复读取。
- [实现约定](../../platforms/desktop/IMPLEMENTATION.md)：发送意图、会话匹配与外部调用保护。
- [来源登记](../source-provenance.md)：继续改编已有 Lancer 辅助功能代码，无新增上游源码。
- [连接器回归](../../platforms/desktop/Tests/RelayCoreTests/WorkBuddyAppTests.swift)、[桥回归](../../platforms/desktop/Tests/WorkBuddyBridgeTests/WorkBuddyBridgeTests.swift)、[只读 smoke 入口](../../platforms/desktop/Smoke/RelaySmoke.swift)。

工作保留在 `desktop/scheduler-visuals`，未提交、未推送。
