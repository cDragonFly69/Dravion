# 会话员工记忆导入与保存

请求日期：2026-11-07；完成日期：2026-11-08。范围：R64、ADR-050、E2 与 FE1。

## 1. 一句话结论

新版已安装，员工已有的对应客户端记忆已导入。找不到本机记忆的员工也能把后续会话中的新记忆保存在 Dravion，重启后继续使用。

## 2. 做完了什么

**已有记忆已导入。** 正式应用的七位员工全部检查完成，均无导入错误。每位员工保有自己的副本；使用相同客户端的员工可以导入同一来源，后续新增笔记仍彼此独立。

| 对应员工 | 每位导入数量 | 来源范围 |
| --- | --- | --- |
| Claude 总调度、Claude 复审、claude 执行 | 9 份 | 两个已配置项目的记忆，调用时只带当前项目对应内容 |
| Codex 工程师、Codex 质量检查 | 2 份 | 整理后的 MEMORY.md 与 memory_summary.md |
| WorkBuddy 工程师 | 2 份 | 本机长期记忆与个人空间记忆 |
| DeepSeek 工程师 | 0 份 | 未找到可直接导入的本机 Markdown，后续使用 Dravion 记忆 |

**会话里的新记忆留在 Dravion。** 员工在正常回复中提出值得记住的用户偏好、事实或约定，Dravion 校验当前用户原话后保存，并显示实际保存回执。私聊、群聊和任务群均已接入；群聊与项目的新记忆保留各自范围。同主题更新需要引用旧记录及版本，不自动恢复已停用内容。

**记忆可查看和关闭。** 在“员工 → 选择员工 → 设置 → 工作笔记与记忆”可查看来源、展开内容、重新导入和逐条启用。选择“不保留”后不再读取或新增；下次调用换新客户端会话，避免旧上下文继续带入被关闭的记忆。

导入只读客户端的明确记忆文件，之后的数据由 Dravion 保存。每轮按问题选择相关片段，记忆背景最多约 1200 tokens；提炼复用当前回复，不额外调用总结模型。Bot 的个人记忆继续使用原来的独立入口与授权。

## 3. 验证边界

本次实现和安装没有遗留阻塞。DeepSeek 的零份来源表示没有找到可直接导入的本机 Markdown，并不表示该客户端完全没有其他形式的记忆。它不需要补配置即可使用 Dravion 的后续记忆保存。

没有为验收给真实员工发送消息，避免写入测试专用记忆。自动测试验证了完整宿主调用、保存和再次召回；模型是否提出合格记忆仍取决于实际回复，只有出现保存回执才表示已写入。

## 4. 证据

员工记忆的 11 项针对性测试通过。原生登记 526 项，524 项通过、2 项按原条件跳过；仓库默认 `npm run verify` 通过，包括边界、许可、类型检查和 231 项测试。完整用例与验证边界见 [验证记录](assets/2026-11-07-employee-memory/validation.md) 和 [测试结论](assets/2026-11-07-employee-memory/test-results.txt)。

安装版本为 1.1.0，构建号 `20261108000047`，签名严格校验通过。应用主程序 SHA-256 为 `d45bd23375e7caff5b257f9f662383886d47ed375266dd0aaff1cee54a5a557a`。具体安装与备份记录见 [安装证据](assets/2026-11-07-employee-memory/install.json)，正式员工数量核对见 [导入结果](assets/2026-11-07-employee-memory/real-import-summary.json)。

下图均来自隔离数据的真实原生窗口。深色图展示来源展开；浅色图是重启后的状态，已停用的一份记忆没有被重新启用。图片不包含真实记忆正文。

![深色界面的记忆来源](assets/2026-11-07-employee-memory/native-dark.png)

![重启后的浅色界面与停用状态](assets/2026-11-07-employee-memory/native-light-restarted.png)

## 6. 怎么自己复核

打开员工的设置，滚动到“工作笔记与记忆”，即可看到本机导入数量及来源。可以在员工会话里说“请记住……”并查看保存回执；之后在同一项目和相应会话范围继续交流时，会按需带入。

自动验证需要完整 Xcode 和已有项目依赖，可执行以下命令。原生脚本对测试进程组设置了 60 秒硬上限。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py
cd /Users/dragonfly/codeproject/Dravion
npm run verify
```

## 7. 参考

需求与决定记录在 [requirements.md](../requirements.md) 的 R64 和 [decisions.md](../decisions.md) 的 ADR-050。完成记录见 [数字员工阶段](../milestones/E-digital-workforce.md) 与 [前端阶段](../milestones/E-frontend-integration.md) 的本次员工记忆条目；复用来源见 [source-provenance.md](../source-provenance.md)。

核心实现为 `platforms/desktop/Sources/RelayCore/Workforce/EmployeeMemory.swift`，会话接入在同目录 `WorkforceHost.swift`，界面在 `Sources/Relay/WorkforceUI/WorkbenchPeople.swift`。本轮保留原分支和所有已有改动，没有提交或推送。
