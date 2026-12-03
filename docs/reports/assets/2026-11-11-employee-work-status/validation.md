# 员工工作状态验证记录

日期：2026-11-11

仓库总验证通过，结果为 45 个测试文件、542 项测试。命令：

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
```

桌面前端类型检查通过，16 个测试文件、294 项测试通过。命令：

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
npm run typecheck
npm test
```

原生测试总计 908 项通过：WorkBuddy Bridge 23 项、RelaySession 113 项、RelayCore 766 项、浏览器 6 项。命令：

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py
```

桌面原生命令测试 45 项通过，包含 `employeeDetailsStartNowCommandUsesTheNativeQueue`。该用例验证 `work.startNow` 通过受限本地命令进入真实队列，且只启动一次。命令使用共享 SwiftPM scratch，避免重复下载依赖：

```sh
cd /Users/dragonfly/codeproject/Dravion
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer \
GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=http.https://github.com.proxy GIT_CONFIG_VALUE_0= \
swift test --package-path apps/desktop-client/native \
  --scratch-path platforms/desktop/.build --disable-automatic-resolution
```

最终 release 包的隔离回归通过 10 项检查。测试逐一打开 fixture 中每位员工头像，确认“工作状态”和“立即工作”入口，并覆盖无“接单”文案、时间弹窗、Esc 关闭、浅色、深色、暂停恢复、连接页、浏览器、额度、渲染器异常与进程清理。

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
DRAVION_SMOKE_BINARY="$PWD/release/mac-arm64/Dravion.app/Contents/MacOS/Dravion" \
DRAVION_SMOKE_OUTPUT="/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-11-employee-work-status/packaged-regression" \
node scripts/smoke-electron.mjs --regression-fixes
```

结果文件为 `packaged-regression/result.json`。它来自最终 release 包，使用隔离 fixture，不证明真实模型调用成功；真实安装版员工详情由 CUA 在 `/Applications/Dravion.app` 上核对并保存截图。

全量测试中发现能力评测 E07 的符号链接监测存在采样竞态。修复后 35 道参考题与错误基线专项再次通过，全量 RelayCore 测试从 765 项增加到 766 项并全部通过。

最终包通过 `codesign --verify --deep --strict`，安装版与 release 包的 `app.asar` 和原生宿主哈希一致。数据库 `quick_check=ok`，安装前没有 running 或 unconfirmed 调用。

安装版随后通过本地受限 `role.patch` 命令把 DeepSeek 员工从连接不支持的 `effort=high` 显式改为 `default`。工作时段和模型保持不变。真实调用验证结果：

| 字段 | 值 |
| --- | --- |
| 原排队 assignment | `asg-18b11c4d-5eb` |
| 用户消息 | `msg-caa0cc37-7f4` |
| 员工回复 | `msg-a0964f46-50a` |
| 最终状态 | `completed / idle / ended` |
| 报告模型 | `deepseek/deepseek-flash` |
| 调用状态 | `succeeded` |
| Token | 输入 8,241，输出 139 |

完整脱敏记录见 `deepseek-live-flow.json`。远程调试实例和 9333 端口在验证后已关闭，随后重新打开普通 `/Applications/Dravion.app`。
