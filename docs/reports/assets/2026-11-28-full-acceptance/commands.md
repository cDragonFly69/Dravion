# 本轮验收命令

以下命令基于仓库根及已经安装的 Node 24、pnpm 12、Electron 和固定 Code runtime。真实模型、回环服务和隐藏应用需要对应权限。执行过程中使用临时 profile；不要导入生产数据库环境变量。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export ORCA_PNPM_GLOBAL_VIRTUAL_STORE=0
export PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false
export ORCA_BACKGROUND_LAUNCH=1
```

独立构建不会覆盖根 out。准备脚本复用本轮 runner 的依赖链接方式，并显式检查固定 Code runtime 已安装；遇到指向其他来源的路径会拒绝覆盖。

```sh
node docs/reports/assets/2026-11-28-full-acceptance/prepare-app.mjs
VITE_EXPOSE_STORE=true node node_modules/electron-vite/bin/electron-vite.js build --mode e2e --outDir .dravion/full-acceptance/app/out
npm run verify
node config/scripts/native-build/build-journal-file-lock.mjs
ORCA_JOURNAL_NATIVE_LOCK_TEST=1 node docs/reports/assets/2026-11-28-full-acceptance/run-full-unit-suite.mjs .dravion/full-acceptance/recheck
```

桌面 E2E 的启动目录必须是独立 app。四个 Windows／WSL 用例在 macOS 保留 skip；原 Code 隐藏焦点修正后的三次复验使用同一个 spec。

```sh
cd .dravion/full-acceptance/app
DRAVION_ACCEPTANCE_RUN=recheck-e2e ../../../node_modules/.bin/playwright test --config=../../../docs/reports/assets/2026-11-28-full-acceptance/playwright.config.ts --project=electron-headless
DRAVION_ACCEPTANCE_RUN=recheck-code-focus ../../../node_modules/.bin/playwright test golden-code-workbench.spec.ts --repeat-each=3 --config=../../../docs/reports/assets/2026-11-28-full-acceptance/playwright.config.ts --project=electron-headless
cd ../../..
```

Code 操作验证会安装合成 VSIX，并在临时项目运行真实 shell、Git 与 Node 调试。每次使用新的证据子目录，退出后回收 Code server、扩展宿主和 PTY。

```sh
node_modules/.bin/esbuild tests/tools/code-workbench/verify-full-code-workbench.ts --bundle --platform=node --format=cjs --packages=external --outfile=.dravion/full-acceptance/recheck-code.cjs
node .dravion/full-acceptance/recheck-code.cjs --development docs/reports/assets/2026-11-28-full-acceptance/recheck-code .dravion/full-acceptance/app
```

网络 UI 使用真实系统回环采样及明确标记的合成代理行，不发模型请求。其他已有 UI 脚本同样接受 app 路径和独立证据目录两个参数。

```sh
node_modules/.bin/esbuild docs/reports/assets/2026-11-27-composer-network-controls/verify-ui.ts --bundle --platform=node --format=cjs --packages=external --outfile=.dravion/full-acceptance/recheck-network.cjs
node .dravion/full-acceptance/recheck-network.cjs .dravion/full-acceptance/app docs/reports/assets/2026-11-28-full-acceptance/recheck-network
```

移动、云端与 Code 运行时测试使用原 `extra-checks.mjs` 的本轮副本，每个测试进程 60 秒硬超时。无测试 PostgreSQL 时保留条件跳过；缺少上游 release tags 时跨版本测试失败，不能用自己的基线代替。

```sh
pnpm --dir cloud install --frozen-lockfile --ignore-scripts --store-dir=/private/tmp/dravion-orca-pnpm-store
pnpm --dir cloud build:libs
DRAVION_ACCEPTANCE_RUN=recheck-extra node docs/reports/assets/2026-11-28-full-acceptance/extra-checks.mjs
```

本轮汇总脚本仅消费指定的原始运行，不会执行或伪造测试。复核其他新运行时应显式登记对应 run，避免把旧结果当新结果。

```sh
node docs/reports/assets/2026-11-28-full-acceptance/collect-acceptance.mjs
```
