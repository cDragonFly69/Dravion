# Code 模式默认安装扩展

本报告保留 2026-11-28 的历史操作与证据。2026-11-29 用户澄清需要 Code 模式共享原有会话，默认安装方案已经移除；当前实现与验收见[共享会话报告](2026-11-29-code-shared-session.md)。下文旧构建和安装脚本不作为当前交付入口。

Claude Code 2.1.332 已安装到用户当前的 Code 项目，新构建也已启用首次自动安装。开发版与独立 App 的隐藏验收通过，名称、图标、ARM64 架构、深度签名和包内资源一致性通过。

## 做完了什么

新构建首次打开本机项目的 Code 模式时，会自动准备 Claude Code 2.1.332，不要求再点 Install。编辑器先打开，下载和安装在后台进行。版本来自 Anthropic 在 Open VSX 发布的官方平台包，安装复用 code-server 原生安装器；应用不重新打包第三方扩展本体。

macOS ARM64 官方包为 178,959,772 字节，分段下载后校验固定 SHA256。成功分块可以续传，校验完成的包存于用户 profile 缓存，后续项目复用。真实下载验收约 149 秒完成；产品使用 Electron 网络入口，进度显示百分比。

每个项目沿用既有隔离配置。已安装的版本和禁用状态不覆盖，成功后记录已处理的扩展；用户随后卸载的扩展，在该项目下次打开时保持移除。目录中的其他推荐扩展不自动加入固定清单。

准备和安装显示状态，失败显示错误和“重试安装”。扩展失败不阻止代码编辑，也不标记为安装成功。修正了原生安装器超时后仍返回退出码 0 的误判：超时必须失败，且实际列表确认版本后才保存成功记录。

当前 `/Users/dragonfly` 项目的扩展由未安装变为 2.1.332，默认安装记录已写入。安装不代替账号登录或工作区信任确认；本轮未复制 Dravion 订阅或 API 凭据，未发送模型请求。

## 新 App

本机包为 `.dravion/code-default-extensions/package/mac-arm64/Dravion.app`，版本 `1.4.214-local.20261128.code-default-extensions`。它已完成本地签名，未作为公开发行版公证或发布。本轮未执行用户前台 App 的重启；当前项目的扩展安装独立完成。

可选跨平台 orcad 远程模板与先前本机包一样未包含，本轮不扩大到远程主机或其他桌面架构的验证。永久验收证据保存在下面的仓库目录，不依赖 `.dravion` 构建缓存。

## 验证状态

`npm run verify` 最终通过：248 个测试文件、1,415 项测试通过，桌面相关类型检查和导入边界通过。定向安装测试 5 文件／25 项通过，归档兼容及下载边界测试另有 5 项通过；单元测试每个进程限时 60 秒。

真实隐藏 App 验收通过自动安装、编辑器先启动、损坏记录明确报错、重试采用已有版本、完整退出重开和手动卸载后不重装。独立包复用已校验的官方缓存，重新走同一安装流程；冷下载通过开发版窗口及独立下载回执证明，未把缓存安装冒充冷下载。验收结束时窗口保持隐藏，观察到的测试进程已全部退出，临时 HOME 和 profile 已删除。

打包检查确认名称与图标正确、ARM64、深度签名有效，1,338 个 renderer 资源与当前构建一致，包内 468 个 main 文件和 preload 内容一致。首次打包缺少 Web 客户端清单，已按现有 `build:web-from-renderer` 流程补齐后通过。

整仓 `check:changed --base=HEAD --timeout=1` 仍有 27／54 项失败，包括迁移目录的格式／静态规则、未跟踪文档资产、既有本地化键和全量关联测试的 60 秒超时，不能据此宣称所有仓库门禁全绿。本轮产品代码定向 lint、类型、构建和上述功能验收通过，未扩大范围修改无关迁移文件。

失败证据同样保留：首轮网络安装超时、安装进程退出码误判，以及两轮验收脚本原地 reload 超时。重开验证现使用完整退出并启动同一隔离 profile，未绕过或移除产品的草稿保护。沙箱内深度签名验证返回 `CSSMERR_TP_NOT_TRUSTED`，正常本机权限下的同一检查通过，未修改系统信任设置。

## 证据

以下回执保存了命令、超时限制和结果，均在仓库内。

- [当前项目实际安装回执](assets/2026-11-28-code-default-extensions/current-profile-result.json)
- [官方冷下载与校验](assets/2026-11-28-code-default-extensions/download-result.json)
- [定向安装测试](assets/2026-11-28-code-default-extensions/verification/target-tests-2.result.json)及[归档下载测试](assets/2026-11-28-code-default-extensions/verification/archive-tests-final.txt)
- [最终完整验证](assets/2026-11-28-code-default-extensions/verification/migration-final/result.json)及[整仓门禁的未通过项](assets/2026-11-28-code-default-extensions/verification/changed-gate.txt)
- [开发版完整验收](assets/2026-11-28-code-default-extensions/app-4/result.json)及[独立包完整验收](assets/2026-11-28-code-default-extensions/packaged-app/result.json)
- [包身份与资源一致性](assets/2026-11-28-code-default-extensions/package-result.json)及[最终打包命令](assets/2026-11-28-code-default-extensions/verification/package-build-2.result.json)

下面是独立 App 的真实已安装扩展列表，以及错误时仍可使用的编辑器。截图使用测试项目，不含用户账号和聊天内容。

![独立 App 中已安装 Claude Code](assets/2026-11-28-code-default-extensions/packaged-app/02-installed-extension.png)

![安装记录异常时保留编辑器和重试入口](assets/2026-11-28-code-default-extensions/packaged-app/03-explicit-error-editor-available.png)

## 自己复核

下面命令使用本仓已安装的 Node 24、pnpm 和 Electron 资源。隐藏窗口测试创建独立 HOME 和项目，联网仅下载扩展，不登录账号或发送模型消息；需要本机回环 socket 权限。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-28-code-default-extensions/run-check.py --name review --timeout 1560 -- node_modules/.bin/tsx docs/reports/assets/2026-11-28-code-default-extensions/verify-app.ts .dravion/code-default-extensions/package/mac-arm64/Dravion.app /private/tmp/dravion-code-defaults-review
```

手动检查时打开一个尚未进入过 Code 模式的本机项目，观察自动安装进度，再在编辑器的已安装扩展中查看 Claude Code。安装成功后卸载它并重新打开同一项目，应保持未安装。

## 参考

需求见 [R97 默认扩展](../requirements.md#r97-code-default-extensions-20261128)，运行边界见 [ADR-077](../decisions.md#adr-077)。固定清单位于 `config/code-default-extensions.json`，安装和成功记录位于 `src/main/code-workbench/code-default-extensions.ts`，原生安装器封装位于 `src/main/code-workbench/code-server-extension-cli.ts`。
