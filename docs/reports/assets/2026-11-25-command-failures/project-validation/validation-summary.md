# 项目命令失败修复验证（2026-11-25）

项目是 `/Users/dragonfly/codeproject/pipinew1/pipinew`，分支 `dragonpipi_dev`。本次改动只有 Vitest ESM 路径和显式本地 Taro 配置校验入口；完整补丁保存在 `pipinew-command-fixes.patch`，主报告由父任务整理。

## Vitest 配置

原配置的 `resolve(__dirname, 'src')` 在 ESM runner 加载器启动阶段报错。改为 `fileURLToPath(new URL('./src', import.meta.url))`，只替换 import 和别名表达式两行。

修复后，默认加载器与 `--configLoader runner --no-cache` 都通过 32 项测试（18 项 currency 测试实际引用 `@/`，14 项新插件边界测试）。证据为 `vitest-runner-before.json`、`local-plugin-default.json` 和 `local-plugin-runner.json`。`local-plugin-typecheck-after.json` 记录最终 `tsc --noEmit` 成功；初次类型检查的失败及其修正也保留记录。

## doctor 故障边界

已安装 Taro CLI 4.2.0、doctor 0.0.13、Node 26.12.1、codex-cli 0.171.0。doctor 原生库内含 `system-configuration-0.5.1`、`reqwest-0.11.23` 和 `hyper-0.14.28` 标识。所有对比调用只用合成配置和关闭的本机回环端口，不加载项目凭据或 Taro 用户配置。

| 调用 | 观察结果 | 证据 |
| --- | --- | --- |
| 普通宿主，原生 remote=true | 1.122 秒返回；远程获取失败有警告，继续给出本地缺字段错误 | `doctor-ordinary-remote.json` |
| 当前受限沙箱，原生 remote=true | Rust NULL panic，Promise 不返回；10 秒杀进程组 | `doctor-outer-sandbox-remote.json` |
| 官方 Codex workspace-write 禁网沙箱，原生 remote=true | 同样 NULL panic；10 秒杀进程组 | `doctor-codex-workspace-write-remote.json` |
| 当前受限沙箱，原生 remote=false | 0.131 秒返回本地缺字段错误 | `doctor-outer-sandbox-offline.json` |
| 官方 Codex 沙箱，原生 remote=false | 合法合成配置通过，缺字段配置失败 | `doctor-local-valid-and-invalid.json` |
| 普通宿主，SCDynamicStoreCreateWithOptions | 创建成功，错误码 0 | `system-configuration-ordinary.json` |
| 官方 Codex 沙箱，同一系统接口 | 返回 NULL，错误码 1100 | `system-configuration-codex-workspace-write.json` |

系统接口探针只创建并释放会话，不读系统设置。该对比确认沙箱下动态配置会话不可用，以及已安装 doctor 在该条件下的原生 panic；没有进一步把它归因于未核实的特定 Mach 服务或系统代理实现。官方源码联网核对未能取得内容（连接重置），接口和调用顺序依据本机已安装包源文件。

## 显式修复与安全失败

`plugin-doctor/index.js` 中远程模式默认 true，且 `config.useRemoteConfigSchema ? config.useRemoteConfigSchema : useRemoteSchema` 无法通过 false 关闭；构建命令没有项目级本地 schema 开关。原生公开导出 `js-binding.d.ts` 则允许第三个布尔参数明确选择本地规范。

新增 `config/localConfigValidation.ts`，使用 Taro 的 `onReady` 插件钩子和实际 `ctx.initialConfig`，沿用 doctor 的函数序列化规则。只有 `TARO_CONFIG_SCHEMA=local` 的 build 命令启用；它先完成原生本地校验，成功后才设置 `ctx.runOpts.options.noCheck`，避免第二次远程校验。无效配置、异常、非法环境变量都会抛错，构建不能继续。未设置或 remote 模式保留上游默认行为。

`npm run build:weapp:local` 和 `npm run build:h5:local` 是稳定入口，说明写入项目 `docs/build-validation.md`。提示文本明确为“使用 Taro 内置本地配置规范校验，远程规范未获取”。没有修改 node_modules、全局 Taro 配置或 sandbox 权限，也没有给既有构建追加裸 `--no-check`。

## 官方沙箱完整构建

`prepare-build-fixture.py` 创建只含源码构建输入的隔离副本，复用只读依赖和公开目录数据。未复制 `.env`、私有项目配置或旧 dist；原项目的 dist 和 dist-h5 未写入。每项测试或构建的进程组都由 `run-bounded.py` 限制在 60 秒内，原生诊断探针限制 10 秒。

| 验证 | 结果 | 证据 |
| --- | --- | --- |
| 微信完整本地校验构建 | exit 0，56.964 秒；29 项前置测试通过，WXML/WXSS/主题/包体检查通过 | `build-weapp-local-sandbox.json` |
| H5 完整本地校验构建 | exit 0，27.356 秒；资源体积警告和缓存序列化警告仍可见 | `build-h5-local-sandbox.json` |
| 真实 Taro 命令，TARO_CONFIG_SCHEMA=invalid | exit 1，1.292 秒；未进入编译 | `build-invalid-schema-mode.json` |
| 临时副本删除 projectName 后 local 构建 | exit 1，0.576 秒；打印缺字段诊断，未进入编译 | `build-invalid-local-config.json` |

构建日志记录本地规范校验通过。微信主包大小 1,831,399 字节，项目自身限制 1,835,008 字节；这里只报告检查结果，不扩大本次工作到包体优化。H5 编译完成但仍有原项目资源体积警告。未启动浏览器、开发服务器、桌面应用或任何模型请求。

上游原生 remote=true panic 仍存在；本次提供的是显式选择内置本地 schema 的完整构建路径，不能声称已修复上游二进制或验证最新远程 schema。现有四个被修改的业务文件在本次改动前后的 SHA-256 一致。

## 重放

每份 JSON 的 command、cwd 和 timeoutSeconds 记录完整参数。重新创建临时副本后，用 `build-fixture.json` 返回的路径替换历史临时路径；该目录会在验证完成后清理，持久证据均保存在本目录。

```sh
python3 prepare-build-fixture.py
python3 run-bounded.py --label repeat-weapp --cwd <fixture> --timeout 60 -- codex sandbox -c 'sandbox_mode="workspace-write"' -c 'sandbox_workspace_write.network_access=false' -c 'sandbox_workspace_write.writable_roots=["<fixture-parent>"]' -- npm run build:weapp:local
```
