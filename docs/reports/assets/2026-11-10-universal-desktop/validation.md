# 统一桌面客户端验证摘要

验证日期为 2026-11-11。本文件保留本轮实际执行结果；所有客户端运行均使用隔离 fixture，没有真实模型调用，也没有安装或覆盖日常客户端。

## 测试与检查

最终根仓库验证退出码为 0，完整命令耗时 14.863 秒，测试部分耗时 13.54 秒。外层对进程组设置 60 秒硬超时，实际没有触发终止。

```text
npm run verify
boundaries ok (2 packs checked)
licenses ok (49 registered sources, 3 restricted, 3 authorized)
tsc -b: exit 0
Test Files  35 passed (35)
Tests       454 passed (454)
Duration    13.54s
verify exit code: 0
```

其他验证的持久原始摘要如下。客户端 TypeScript 在最终退出清理变更后再次通过。

| 验证 | 实际结果 | 输出 |
| --- | --- | --- |
| 客户端 Vitest | 6 文件，206 项通过，613 毫秒 | [client-tests.txt](client-tests.txt) |
| 原生宿主 | 2 suites，12 项通过，0.230 秒 | [native-tests.txt](native-tests.txt) |
| RelayCore 相关回归 | 3 suites，18 项通过，7.619 秒 | [relay-regression.txt](relay-regression.txt) |
| Mac 包内原生 HTTP／流式 smoke | 通过，真实宿主加隔离执行器 | [native-smoke.json](native-smoke.json) |
| Mac 目录包交互 | 通过，正常退出和临时目录清理通过 | [packaged-smoke.json](packaged-smoke.json) |
| Mac 开发启动交互 | 通过，正常退出和临时目录清理通过 | [development-smoke.json](development-smoke.json) |

根仓库首轮未通过：Temporal CLI 的自动下载超时，结果为 452 项通过、2 项跳过、1 个文件失败，耗时 89.60 秒。该轮超时包装器存在错误，不能作为 60 秒硬截止的证据。最终轮使用下面的进程组终止方式；没有更改、跳过或放宽原测试。

```python
import os, signal, subprocess

process = subprocess.Popen(['npm', 'run', 'verify'], start_new_session=True)
try:
    code = process.wait(timeout=60)
except subprocess.TimeoutExpired:
    os.killpg(process.pid, signal.SIGKILL)
    process.wait()
    raise
if code:
    raise SystemExit(code)
```

Temporal SDK 1.25.0 的官方下载元数据选择 CLI 1.10.0。由于下载服务超时，最终从同一版本的官方 GitHub Release 预取，放入 SDK 原有的系统临时缓存位置。工具报告 `temporal version 1.10.0 (Server 1.32.2, UI 2.56.1)`，没有改写仓库依赖或测试源码。

```text
Archive: https://github.com/temporalio/cli/releases/download/v1.10.0/temporal_cli_1.10.0_darwin_arm64.tar.gz
Bytes: 36857799
Downloaded archive SHA-256: 40a76ef7d525e6195b083e4cd50b184cc3bb242fea7f8dda2b9a8698ecbb7379
Cache basename: temporal-sdk-typescript-1.25.0
```

## 构建、资源与来源

两端目录包已生成，版本与逐文件 SHA-256 见 [bundles.json](bundles.json)。Mac 运行证据见图 16 至 19，Windows 本轮只完成交叉构建及文件资源核对，未进行实机运行。

```text
Mac: arm64, app ID ai.dravion.desktop.universal, Signature=adhoc
codesign --verify --deep --strict --verbose=2: exit 0
Dravion.app: valid on disk
Dravion.app: satisfies its Designated Requirement
Windows: PE machine=0x8664, x64, executable unsigned
Bundled npm license inventories: 251 packages on each platform
Both app.asar SHA-256: 59f9d24b251114a134ad0dfb5ec2c34229d2684fd0681223dbf60f1823108d16
```

资源探针使用当前 Swift 工具链，在临时复制的同等应用目录中执行 Foundation Bundle 候选查找。它验证了文件可读取，没有调用 DeepSeek。

```text
Bundle.module candidate lookup: passed
Resource: RelayNative_RelayCore.bundle/Contents/Resources/relay-dsh-boundary.mjs
Probe layout: Contents/Resources/dravion/DravionDesktopHost
No model or application data was opened.
```

上游来源核验遍历了 2190 个原始文件，11 个修改文件均与 patch-manifest 当前 SHA-256 一致，原 SHA-256 仍与 source-manifest 一致，修改声明存在。四家官方素材、原 Dravion Logo、助手 SVG 与 PNG 的哈希均与品牌清单一致。

## 关闭与工作区

最终两次 Electron smoke 均返回正常退出码 0，没有强制终止。fixture 业务数据在宿主关闭后删除，Chromium 缓存在进程退出后由 smoke 脚本清理。本次调试没有操作用户的日常 Chrome 窗口。

最终进程查询未发现本次 dev.mjs、Vite、DravionDesktopHost、打包 Dravion、CDP Proxy、Temporal CLI 或 Temporal 测试服务仍在运行。开发端口 5186、21860 及本次核对的 54719、55027、55886 调试端口均无监听。

任务范围的 `git diff --check` 与新客户端源码尾随空白检查通过。沿用 `desktop/scheduler-visuals` 分支，保留已有工作区改动；没有提交、推送、安装或覆盖原应用。
