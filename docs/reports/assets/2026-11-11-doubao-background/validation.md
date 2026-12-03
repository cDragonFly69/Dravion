# 豆包后台直连验证记录

日期：2026-11-11

豆包桥解析器自检通过：

```text
PASS: transcript roles, literal status text, active controls, new-send confirmation and virtualization
```

自检覆盖新版 `AXPlaceholderValue`、后台多行 `U+2028` 转换、消息角色识别、虚拟化历史、新发送确认、推荐追问结构过滤和锁屏状态解析。

过滤修复后对真实豆包会话执行了只读快照。返回的员工正文是 `豆包后台链路正常`，没有再包含“豆包后台性能测试”等三个界面推荐问题。精简证据见 `recommendation-filter-snapshot.json`。

锁屏后的发布包桥返回明确错误，不再把递归 AX 树误报为界面过大：

```json
{"ok":false,"error":"E_SCREEN_LOCKED","permission":true,"messages":[],"title":"","busy":false}
```

仓库总验证通过，结果为 47 个测试文件、547 项测试：

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
```

最终源码的原生测试总计 909 项通过：WorkBuddy Bridge 23 项、RelaySession 113 项、RelayCore 767 项、浏览器 6 项。完整日志已归档为 `native-tests.log`。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py
```

最终 release 包专项回归通过 10 项检查，见 `packaged-regression/result.json`。该回归使用隔离 fixture，不调用真实模型，并确认进程退出、临时数据清理和渲染器无异常。

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
DRAVION_SMOKE_BINARY="$PWD/release/mac-arm64/Dravion.app/Contents/MacOS/Dravion" \
DRAVION_SMOKE_OUTPUT="/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-11-doubao-background/packaged-regression" \
node scripts/smoke-electron.mjs --regression-fixes
```

最终安装包为 `0.1.0 / 20261111232937`，安装版与发布包的 `app.asar`、原生宿主和豆包桥哈希一致。`codesign --verify --deep --strict` 通过，数据库 `quick_check=ok`，安装前没有运行中或未确认 assignment。

| 字段 | 值 |
| --- | --- |
| 用户消息（修复前历史全链路） | `msg-618cae97-0f9` |
| 员工回复（修复前历史全链路） | `msg-1e588fa6-f26` |
| assignment（修复前历史全链路） | `asg-5080018b-192` |
| 最终状态 | `completed / idle / ended` |
| attempts | 1 |
| 过滤后真实桥正文 | `豆包后台链路正常` |

修复前全链路的前台应用为 `/Applications/Dravion.app/Contents/MacOS/Dravion`，豆包 Browser PID 1775 未激活。它证明后台发送和轮询可用，也让推荐追问问题暴露出来；当前最终 Dravion 消息框截图尚未复跑，因为用于收尾的 Mac 会话处于锁屏状态。

本轮没有使用私有数据文件、豆包凭据、调试端口或模型 API。构建目录清理记录见 `cleanup.json`。
