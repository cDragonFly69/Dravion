# R97 模型按钮显示提供商与纯档位思考等级报告

日期：2026-12-02
范围：OT 桌面阶段，输入区模型按钮副标题、纯档位思考滑块与本机安装更新
结论：输入区模型按钮已改为显示当前提供商名称和具体思考档位，滑块已移除合成默认档位，且已使用固定本地开发证书重新打包签名并替换 `/Applications/Tavro.app` 重启运行。

## 1. 一句话结论

输入区模型按钮的第二行现在直接显示当前使用的提供商或账号名称加上具体思考档位，不再把厂商名盖过提供商，也不再显示“默认”。思考等级滑块已去掉合成的“默认 / 推荐”停靠位，和 Codex 一样只保留模型实际支持的思考档位，未手动覆盖时自动落在具体档位上并点亮按钮上的强度条。本次改动与上一轮的运行中同供应商切换模型及思考等级修复已一并重新打包签名、替换正式安装版并重新启动运行。

## 2. 做完了什么

**模型按钮副标题优先显示提供商。** 此前按钮副标题先取模型所属厂商名，再回退到提供商名，导致通过自定义 API 供应商或订阅账号调用 GPT 模型时仍显示“OpenAI”。现在优先展示当前选中的提供商或订阅账号名，本机客户端原生配置时显示“客户端当前配置”，仅在无本地提供商路由时回退到模型厂商名。改动放在 `src/renderer/src/components/native-chat/session/options/controls/use-native-chat-model-effort.ts`。

**移除合成的“默认”思考档位。** 此前绑定路由的模型会在思考等级列表里额外插入一项 `default`（界面显示为“默认”或“推荐”），既多出一个无效停靠点，也让按钮上的强度条无法点亮。现在路由模型和滑块组件都只保留真实档位，按低到高排序展示；当路由尚未记录显式档位时，自动按原生上报值或 `Medium`（无 `Medium` 时取中间档）作为当前显示的实际档位，同时在切源时不把未手动选择过的默认值误写成显式覆盖。改动放在 `src/renderer/src/components/native-chat/session/options/controls/native-chat-model-settings.ts`、`src/renderer/src/components/native-chat/session/options/controls/NativeChatReasoningCard.tsx`、`src/renderer/src/components/native-chat/session/options/controls/NativeChatSessionOptionPopover.tsx` 和 `src/renderer/src/components/native-chat/session/options/controls/NativeChatOfficialModelCatalog.fixture.tsx`。

## 3. 没做完什么

**未执行 Apple 公证。** 本次为本机开发证书签名安装（未做公证），与此前 `/Applications/Tavro.app` 的本地开发签名方式保持一致。若需对外分发，需要走正式发布签名和公证流程。

## 4. 证据

### 测试

修改的 5 个文件执行 `oxfmt` 与 `oxlint` 均 0 警告、0 报错，`pnpm tc:web` 退出码 0，`src/shared/cc-switch/official-model-reasoning-levels.test.ts` 2 项测试全部通过（94 毫秒）。完整记录见 `docs/reports/assets/2026-12-02-model-trigger-provider-effort/verification-summary.txt`。

```sh
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" pnpm tc:web
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" pnpm test src/shared/cc-switch/official-model-reasoning-levels.test.ts --maxWorkers=2
```

### 构建与安装

`pnpm run build:release:javascript`、`pnpm run ensure:electron-runtime` 与 `node config/scripts/desktop-distribution/macos/build-mac-local.mjs --arm64 --dir` 全部退出码 0，使用与旧版相同的固定证书 `Apple Development: 8615085084938 (AMS33SRKPH)`（Team `GLW4LC32UW`，Identifier `com.stablyai.tavro`）签名。新版本为 `1.4.214-local.1796211230060.c276d0b22a8a`，ASAR SHA-256 为 `339c5bf9c3bcc4be59bda1f91e83b7e3c3dca22ea11993012d8e2624d66a465a`。

替换 `/Applications/Tavro.app` 前已正常退出旧进程 PID 28910，旧版 `1.4.214-local.1796209218487.c276d0b22a8a` 已备份至 `.dravion/backups/previous-1.4.214-local.1796209218487.c276d0b22a8a.app`。替换后 `codesign --verify --deep --strict /Applications/Tavro.app` 与 ASAR 哈希核对通过，桌面快捷方式 `/Users/dragonfly/Desktop/Tavro.app` 仍指向 `/Applications/Tavro.app`，新进程 PID 70845 已启动并稳定运行。安装回执见 `docs/reports/assets/2026-12-02-model-trigger-provider-effort/installation.json`。

### 截图

以下截图来自无头 Chromium 渲染的真实生产组件夹具（共 8 张浅深主题截图全部通过浏览器内断言，夹具服务已停止）。截图证明：未显式设置思考档位时按钮显示提供商加 `Medium` 且点亮强度条、滑块仅含真实档位无“默认 / 推荐”位、运行中切模型并调档位实时更新按钮、自定义 API 提供商在按钮上显示其真实名称（`Fixture API · Max`）。离线夹具不证明真实线上 Codex 或 Claude CLI 进程响应。

![未手选档位时按钮显示提供商与具体档位且滑块无默认停靠点（深色）](assets/2026-12-02-model-trigger-provider-effort/native-chat__session__options__controls__NativeChatOfficialModelCatalog--running.dark.png)

![运行中切换模型并调高档位后按钮同步更新（深色）](assets/2026-12-02-model-trigger-provider-effort/native-chat__session__options__controls__NativeChatOfficialModelCatalog--runningUpdated.dark.png)

![自定义 API 供应商在按钮副标题显示供应商名与档位（深色）](assets/2026-12-02-model-trigger-provider-effort/native-chat__session__options__controls__NativeChatSessionOptionPickers--providerBesideEffort.dark.png)

![浅色主题下按钮副标题与纯档位滑块状态](assets/2026-12-02-model-trigger-provider-effort/native-chat__session__options__controls__NativeChatOfficialModelCatalog--running.light.png)

## 6. 怎么自己复核

在仓库根目录且已具备 Node 24 与 `.dravion/orca-toolchain` 中的 pnpm 12.18.0 时，运行以下命令可复现类型检查、浅深主题交互截图校验和生产构建。

```sh
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" pnpm tc:web
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" pnpm fixtures:shot 'native-chat/session/options/controls/NativeChatOfficialModelCatalog:running*' --theme both --out docs/reports/assets/2026-12-02-model-trigger-provider-effort
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" pnpm fixtures:shot native-chat/session/options/controls/NativeChatSessionOptionPickers:providerBesideEffort --theme both --out docs/reports/assets/2026-12-02-model-trigger-provider-effort
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" pnpm fixtures:shot --stop
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" pnpm run build:electron-vite
```

## 7. 参考

- 阶段文档与完整完成记录：`docs/milestones/OT-desktop.md`（`#model-trigger-provider-effort-20261202`）
- 呈现规范：`docs/reporting.md`
- 需求编号：R97
- 验证摘要：`docs/reports/assets/2026-12-02-model-trigger-provider-effort/verification-summary.txt`
- 安装回执：`docs/reports/assets/2026-12-02-model-trigger-provider-effort/installation.json`

---

源码与报告留在当前工作区，未提交或推送；`/Applications/Tavro.app` 已更新到 `1.4.214-local.1796211230060.c276d0b22a8a` 并重启运行。
