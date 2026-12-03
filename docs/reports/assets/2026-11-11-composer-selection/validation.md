# 输入框全选反馈验证记录

日期：2026-11-11

仓库总验证通过，结果为 46 个测试文件、544 项测试。命令：

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
```

桌面前端类型检查通过，17 个测试文件、296 项测试通过。命令：

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
npm run typecheck
npm test
```

最终 release 包执行 11 项专项回归，全部通过。测试用长中文文本填入真实 composer，执行全选并分别截图浅色与深色；同时检查 selectionStart 为 0、selectionEnd 等于文本长度，因此证明不是只有 CSS 改动而没有选中全部内容。

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
DRAVION_SMOKE_BINARY="$PWD/release/mac-arm64/Dravion.app/Contents/MacOS/Dravion" \
DRAVION_SMOKE_OUTPUT="/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-11-composer-selection/packaged-regression" \
node scripts/smoke-electron.mjs --regression-fixes
```

结果文件为 `packaged-regression/result.json`。它使用隔离 fixture，不调用真实模型。

最终包通过 `codesign --verify --deep --strict`。安装版与 release 包的 `app.asar` 和原生宿主哈希一致。安装前 Workforce 数据库 `quick_check=ok`，没有 running 或 unconfirmed 调用。应用重新打开后输入框草稿为空。
