# 员工记忆验证记录

本任务于 2026-11-07 开始，跨午夜继续验证。需求为 R64，权威写者继续使用协作宿主和既有员工资料。

## 自动验证

`EmployeeMemoryTests` 的 11 项针对性测试通过，用时 4.700 秒。覆盖对应客户端来源、Claude 项目范围、排除原始回放和指令文件、更新去重、停用保留、重启持久化、符号链接越界、大小和编码错误、用户原话、版本冲突、员工／项目／群聊隔离、调用中关闭、旧客户端会话失效、私聊／群聊／任务群的真实宿主链路、错误回执与 1200 tokens 上限。

`python3 Scripts/test.py` 退出 0。原生登记 526 项，524 通过、2 项按原有条件跳过；四个测试目标输出分别为 22／56／446／2 项，最长目标 31.530 秒，整个测试进程组受 60 秒硬上限约束。跳过的是依赖真实平台的 `aDispatchedRunGoesThroughTheRealServer` 和按环境开启的 `writesTheWorkbenchFixture`。

`npm run verify` 默认命令退出 0，边界检查、许可检查、TypeScript 检查通过，28 个测试文件、231 项测试全部通过，用时 15.10 秒。本轮未使用串行替代命令。

完整成功用例名和结论行保存在 [test-results.txt](test-results.txt)。测试用临时目录和可记录请求的假执行器，证明宿主构造、入库和再次召回的实际行为，不代表真实模型必定遵循记忆提案格式。

## 中间失败

首次新增测试构建把枚举写成 `.dsh`，已改为项目实际的 `.deepseekHarness`。首次重启测试在旧宿主释放前创建了新宿主，触发唯一写者的 `.locked`；修正夹具先释放旧宿主后复跑通过。没有放松数据库锁，也没有吞掉失败。

## 原生窗口与持久化

使用最终发行包的主程序制作独立 QA 应用，只改验证包的 bundle ID、签名和启动环境。数据目录为隔离 fixture，来源是带“界面测试记忆”标记的 Markdown，所有客户端可执行文件为 `/usr/bin/false`；没有发送模型消息。通过原生窗口实际展开来源、停用 Codex 的一份记忆、重新导入，确认总数仍为两份、启用数为一份；把范围设为“不保留”，导入与添加随即不可用。

DeepSeek 的无来源状态显示“后续保存在 Dravion（0 条）”。在原生输入框添加一条示例笔记，状态变为一条。正常退出、重启后，Codex 停用状态与 DeepSeek 笔记均保留。通过既有 `RELAY_UI_APPEARANCE=light` 验证参数检查浅色，首次窗口按系统深色检查；没有修改用户的系统外观。

对应证据是 [深色与展开来源](native-dark.png)、[关闭记忆](native-memory-off.png)、[DeepSeek 本地笔记](native-dsh-local.png)、[重启后的浅色](native-light-restarted.png)。AX 树与 [结构化核对](ui-verification.json) 一并保存。窗口尺寸为 1240×820；本轮没有额外窄窗口结论。QA 应用已正常退出，没有调试浏览器或验证进程残留。

## 安装与真实导入

发行包为 1.1.0，构建号 `20261108000047`。主程序 SHA-256 为 `d45bd23375e7caff5b257f9f662383886d47ed375266dd0aaff1cee54a5a557a`。发行包及 `/Applications/Dravion.app` 均通过 `codesign --verify --deep --strict`，安装后主程序哈希与发行包相同。构建开始后源码未再变化。安装记录与旧版备份位置见 [install.json](install.json)。

安装前确认正式应用没有执行中、未确认或排队的 assignment，没有活跃任务和当前编辑表单；正常退出后备份旧应用再替换。没有复制或改写用户数据目录。新版由应用自身的唯一写者在启动时导入，正式员工设置显示 Codex 两份导入结果，窗口停留在工作笔记与记忆区域。

2026-11-08 00:22（Asia/Shanghai）的只读核对确认七位员工均已检查、无导入错误：三位 Claude 员工各九份、两位 Codex 员工各两份、WorkBuddy 两份、DeepSeek 零份。Claude 的九份来自已配置的两个项目，召回仅使用当前项目对应的文件；Codex 和 WorkBuddy 的整理后来源按客户端作为全局记忆，再按当前问题挑相关段落。员工在 Dravion 新增的会话记忆按员工、项目和群聊范围保存。

真实核对只记录来源类型、数量和错误布尔值，见 [real-import-summary.json](real-import-summary.json)。没有把真实记忆正文、凭据、会话日志或数据库复制进报告，也没有为验证向真实员工发送消息。

## 可复现命令

需要本机完整 Xcode、已准备的 Swift 依赖和 Node 依赖。构建先于测试，测试必须保留 60 秒上限。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py
cd /Users/dragonfly/codeproject/Dravion
npm run verify
```

隔离界面数据可通过以下命令重建，不访问真实记忆或调用真实模型。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer swift build --product RelaySmoke
.build/debug/RelaySmoke ui-fixture /tmp/dravion-employee-memory-check .sidecars employee-memory
```

临时构建日志在 `platforms/desktop/.build/employee-memory-build.log`、`employee-memory-tests.log`、`native-tests.log`、`employee-memory-repo-verify.log` 和 `employee-memory-bundle.log`，随构建目录清理。长期证据使用本目录中的结论和图片。
