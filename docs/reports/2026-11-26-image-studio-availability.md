# U 生图区账号可见性与配置入口报告

日期：2026-11-26。范围：R19／R29／R69／R82／R93／R96，U 统一桌面客户端的账号可见性、配置跳转与状态刷新。

## 1. 一句话结论

生图区现在会显示未绑定员工的独立账号，并解释不能选择的原因，相关修复已随 `20261126141101` 安装。此前只读核对的唯一独立 Codex 账号是 Plus，尚未绑定员工；现有生图策略仍只接受已确认的 Free 账号，因此本轮修复不代表该账号已经可以生图。套餐策略仍等待用户决定。

## 2. 做完了什么

**账号不再漏显。** 原页面从员工反查账号，独立账号没有员工绑定时会被丢失。现在从账号清单枚举，再附加员工绑定；没有连接或员工、未完成登录、账号暂停、套餐不符会分别说明，保留真实套餐信息。

**配置有明确入口。** 账号菜单提供“管理账号”和“配置绘图员工”。未绑定项会提示应选择的连接名称，用户在原员工配置页明确保存；不会自动改动普通员工的连接。

**配置变化即时更新。** 员工绑定、启停、账号登录和套餐信息变化后，当前生图区重新读取资格。草稿与所选顺序保留，刷新期间禁止使用旧资格提交；迟到响应不会覆盖新结果，隐藏页不持续轮询。

## 3. 没做完什么

真实账号尚不能按当前配置生图。主任务的[脱敏只读核对](assets/2026-11-26-image-studio-availability/account-observation.json)确认：唯一独立 Codex 账号已启用并完成官方登录观察，套餐为 Plus，绑定员工数为零；另一个普通 Codex 连接上的两名员工不属于这个独立账号。本轮没有修改这些真实配置。

Plus 不符合既有 Free-only 策略。是否允许订阅账号参与生成会改变已确认的套餐边界，尚未得到本次用户决定；在决定前保留阻塞。即使随后允许 Plus，也需要明确选择绘图员工并保存绑定，再按授权验证真实调用。

生图专项只使用源码与隔离夹具，没有真实模型调用。初次全仓类型检查处于并行 Claude Fast 改动阶段，输出列出该任务的类型错误，没有生图文件错误；最终统一检查已通过，修复也已进入正式安装包。此次安装授权没有改变套餐策略，也没有自动绑定员工。

## 4. 证据

针对性测试共 58 项通过：宿主单测 16 项、真实离线 CLI／SQLite／授权 HTTP 集成测试 4 项、界面与关联组件 38 项。每个测试进程设置 60 秒硬超时，分别见[宿主单测](assets/2026-11-26-image-studio-availability/host-unit-tests.txt)、[集成测试](assets/2026-11-26-image-studio-availability/host-integration-tests.txt)和[界面测试](assets/2026-11-26-image-studio-availability/renderer-tests.txt)。

独立前端构建成功，耗时 16.49 秒，保留现有大分块提示；见[构建输出](assets/2026-11-26-image-studio-availability/renderer-build.txt)。当轮[类型检查输出](assets/2026-11-26-image-studio-availability/typecheck.txt)保留了并行 Fast 代码的错误，不能据此宣称整仓类型检查通过。

后续[统一整仓检查](assets/2026-11-26-claude-fast-mode/repository-final/verification.json)已通过类型检查及 2,073 项测试，1 项既有跳过。稳定输入的[正式构建](assets/2026-11-26-conversation-tab-actions/package-final/build.json)包含本节修复，[保护安装](assets/2026-11-26-conversation-tab-actions/installation.json)与[源码核对](assets/2026-11-26-claude-fast-mode/installation-resolution.json)均通过。统一交付没有重跑生图区的全部包内专项，生图交互证据仍为本报告下述七组隔离流程。

实际 React 页面使用独立 HTTP 宿主、SQLite 和合成 Codex CLI 完成七组浏览器检查，覆盖未绑定 Free／Plus 展示、显式员工绑定、启停刷新、生成轮换、预览下载、浅深主题、窄窗口及隐藏暂停轮询。结果见[完整检查回执](assets/2026-11-26-image-studio-availability/browser/checks.json)与[运行输出](assets/2026-11-26-image-studio-availability/browser-smoke.txt)。外部请求、页面异常、真实登录和真实模型调用均为零；脚本正常退出前关闭浏览器与宿主并删除临时数据。

下面是隔离账号菜单截图。它证明页面可见性与说明文字，不证明真实账号资格、额度或模型画质。

![未绑定账号及配置入口](assets/2026-11-26-image-studio-availability/browser/studio-unbound-accounts.png)

## 5. 需要用户决定的问题

套餐边界有两个选项：保留 Free-only，则当前 Plus 账号继续不可选，需要添加符合策略的 Free 账号并绑定；允许已确认的 Plus 订阅账号，则需要另行修改资格规则、说明及测试。收到明确选择前保持现有 Free-only 策略。

## 6. 怎么自己复核

前置条件是仓库依赖已安装，本机 Chrome 与 Playwright 可用，允许测试监听本机回环地址。以下流程只使用合成账号，浏览器阻止所有外部请求；构建输出放临时目录，永久证据写入报告目录。

```sh
cd /Users/dragonfly/codeproject/Dravion
node_modules/.bin/vitest run --config apps/desktop-client/renderer/image-studio.vitest.config.ts
cd apps/desktop-client
../../node_modules/.bin/vitest run --config vitest.config.ts test/workspace-image-studio.test.ts test/workspace-image-studio.integration.test.ts
../../node_modules/.bin/vite build --outDir /private/tmp/dravion-image-availability-renderer
cd ../..
DRAVION_SMOKE_RENDERER=/private/tmp/dravion-image-availability-renderer DRAVION_SMOKE_OUTPUT=docs/reports/assets/2026-11-26-image-studio-availability/recheck node_modules/.bin/tsx apps/desktop-client/scripts/smoke-image-studio.ts
```

账号菜单中先观察未绑定项，再点击“配置绘图员工”选择对应连接并保存。脚本检查另一员工未改变、配置动作没有生成任务，并在后续流程才主动发送合成图片请求。

## 7. 参考

完整完成记录见 [U 阶段同日记录](../milestones/U-universal-desktop.md#image-studio-availability-20261126)。实现复用原生图区队列、独立账号仓库、员工配置与侧栏菜单，没有引入新的账号或计费真相源。

源码位于 `apps/desktop-client/host/workspace-image-studio.ts`、`apps/desktop-client/shared/image-studio.ts`、`apps/desktop-client/renderer/image-studio.tsx` 和 `apps/desktop-client/renderer/image-studio-composer.tsx`；运行时枚举接线位于 `apps/desktop-client/host/workspace-runtime.ts`。浏览器复核入口为 `apps/desktop-client/scripts/smoke-image-studio.ts`。

本轮未提交或推送，保留共享工作区已有改动。正式安装已由统一交付完成，真实套餐资格、模型画质及 Plus 开放策略仍不在已验证结论内。
