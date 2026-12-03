# WorkBuddy 界面读取报错修复

日期：2026-11-05（Asia/Shanghai）。范围：D 桌面端，R18、R26、R29、G3。

## 一句话结论

已修复 WorkBuddy 展开执行过程后导致的读取超限与完成状态误判，并打包新版。原来的统一错误提示也已拆分，后续能直接看到具体原因。需要重新打开新版应用后使用；原任务的实际续跑尚未验证。

## 做完了什么

**执行过程不再拖垮读取。** 桥接器原先会遍历工具详情，再在提取回答时丢弃它们；深层或超长工具输出会先触发读取上限。现在在读取工具详情前就停止向下遍历，只保留外层步骤状态、用户消息和最终回答。正文的深度与节点上限继续生效，超过限制仍明确失败。

**已完成任务不再因展开历史步骤变成忙碌。** 本机 WorkBuddy 5.9.3 的外层步骤已有完成标记，但内部历史工具行没有同样标记。旧逻辑因此把历史步骤认作运行中。现在状态来自外层步骤，同时仍要求存在“共消耗”页脚且没有停止按钮。

**错误能说明原因。** 缺少任务入口、界面超限、页面等待失败分别显示自己的诊断和错误码。页面等待失败还会提醒先检查消息是否已经发出，避免重复执行。

改动位于 `platforms/desktop/Helpers/WorkBuddyBridge/main.swift` 和 `platforms/desktop/Sources/RelayCore/WorkBuddyApp.swift`。测试通过注入合成节点调用同一套读取函数，不读取真实账号或对话。

## 没做完什么

**原任务续跑未验证。** 截图对应的旧错误没有保存原始错误码，不能声称已还原当时的全部界面。实机检查验证了展开历史步骤的误判，合成数据验证了工具详情触发同一句错误的路径。没有重新发送原任务，也没有自动重启可能承载其他任务的 Dravion；使用新版后需要从原任务选择“从失败处继续”。

## 证据

验证摘要、完整用例名、构建号与 SHA-256 均在 [validation.json](assets/2026-11-05-workbuddy-ui-reading/validation.json)。下面的截图是用户提供的原始报错，不是修复后的界面验收图。

![用户提供的 WorkBuddy 报错](assets/2026-11-05-workbuddy-ui-reading/reported-error.png)

修复前，新增的 8 项用例中有 4 项失败，分别覆盖超深工具输出、超过两万个节点的工具输出、展开已完成步骤后的忙碌误判，以及三种错误被合并。修复后 8 项全部通过。

桌面全量测试最终为 342 项通过，测试进程组采用 60 秒硬超时。首次运行时既有的 `RelayCodexTests.gracefulTimeoutKeepsItsTimeoutReason` 未观察到中断请求；停止并行的平台验证后，未经代码修改的全量重跑通过，原始失败也保留在验证摘要中，未把它从测试中移除。

`npm run verify` 通过，包含边界、许可、类型检查及 28 个测试文件中的 231 项测试。新版为 1.1.0，构建号 20261105000740，主程序、桥接器和小组件构建成功，`codesign --verify --deep --strict` 通过。桥接器另通过无效请求协议冒烟，明确返回 `E_BAD_REQUEST`；此项不访问辅助功能，也不证明真实模型调用成功。

完整构建和测试日志在 `platforms/desktop/.build/workbuddy-ui-fix/`，随构建目录清理。可长期复核的结论、失败记录、命令和哈希已写入仓库内的验证摘要；没有归档真实对话、账号信息或渲染页面网址。

## 怎么自己复核

使用时，先等正在执行的其他任务结束，退出当前 Dravion，再打开 [新版 Dravion.app](../../platforms/desktop/release/Dravion.app)。保持 WorkBuddy 已登录且有主窗口，在原任务里选择“从失败处继续”。如果 WorkBuddy 已经收到之前的消息，先查看其结果，避免重复派发。

开发验证需要 macOS、完整 Xcode、本仓库已有 SwiftPM 依赖与 npm 依赖。下面的命令不发送模型请求：

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py
cd /Users/dragonfly/codeproject/Dravion
npm run verify
```

重新打包还需要钥匙串中的既有 Apple Development 证书，以及桌面端约定的 sidecar、xcodegen 和 zstd：

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/bundle.py
```

## 参考

本次完成记录追加在 [D 桌面客户端](../milestones/D-desktop-client.md) 的 2026-11-05 一节。辅助功能代码沿用仓库现有 Lancer 改编桥，来源登记保留在 [source-provenance.md](../source-provenance.md)，本次未导入第三方源码。

回归用例位于 `platforms/desktop/Tests/WorkBuddyBridgeTests/WorkBuddyBridgeTests.swift`。改动保留在原分支 `desktop/scheduler-visuals`，未提交、未推送；已有未提交工作继续保留。
