# WorkBuddy 思考等级与重试验证记录

本轮修复了两层问题：WorkBuddy 员工保留旧 `high` 导致调用前被拒绝，以及员工私聊失败卡片的“重试”没有接入原生 `chat.retry`。同时，WorkBuddy 5.9.3 对较长的系统提示词存在粘贴回读不稳定，最终改为在更早的阈值写入任务文件，只粘贴路径和末尾要点。

## 自动验证

仓库总验证通过：44 个测试文件、539 项测试，用时 14.47 秒。原生测试通过：WorkBuddy Bridge 23 项、RelaySession 113 项、RelayCore 761 项、浏览器 6 项。桌面客户端类型检查通过。

最终安装包对应的基础 smoke 通过 10 项，连接页与桌面回归通过 8 项；两组都确认无渲染器异常、正常退出并清理隔离数据。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
cd platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer python3 Scripts/test.py
```

完整日志见 [root-verify.log](root-verify.log)、[native-tests.log](native-tests.log)、[package-baseline.json](package-baseline.json) 和 [package-regression.json](package-regression.json)。

## 实机回复

WorkBuddy 员工当前思考等级为“沿用客户端默认”。最终安装包中，原用户消息 `msg-2e258ddc-eaf`（序号 11）通过“重试”复用为新的原生 attempt `asg-ded624da-94f.o1.a1`，没有新增重复用户消息。

调用在 2026-11-11 20:26:24 开始，20:26:46 完成，状态为 `completed / idle / ended`，WorkBuddy 返回正文“你好。我在。Dravion 这边的活随时可以开始……”。对应数据库调用记录状态为 `succeeded`，报告模型为 `DeepSeek-V4.1-Flash`。

数据库 `quick_check` 为 `ok`；运行中的 assignment 和未确认调用均为 0。消息身份摘录见 [message-flow.txt](message-flow.txt)，安装界面见 [workbuddy-success.png](workbuddy-success.png)。

## 安装状态

安装路径为 `/Applications/Dravion.app`，版本 `0.1.0`，构建号 `20261111202439`。`app.asar` 的 SHA-256 为 `33b6472dc6a6dceba9bfa8c4afcbc9dee6121c0756dc675e34021923c77b589a`，原生宿主为 `36ac612e3c632489568be228894ac1ff2b5cdd4fb9a9048db78157c68c2cd21d`，WorkBuddy 侧车为 `9fa6fc69cf190f7e0803b3dfcf401bcf66f5808af0e6ec37753f9f3b101eb9f7`。严格签名校验通过。

旧应用移至 `/Users/dragonfly/.Trash/Dravion-workbuddy-retry-v2-install-20261111-2027`，约 3.5 GB 构建目录移至 `/Users/dragonfly/.Trash/Dravion-workbuddy-retry-build-artifacts-20261111-2031`，均可恢复。安装信息见 [installed-app.json](installed-app.json)。
