# 输入框内模型与思考等级报告

日期：2026-11-12
范围：R88；统一桌面 Bot 输入框、模型选择与原生思考等级
结论：模型和思考等级已移入输入框内部，实际安装版可用

## 1. 一句话结论

聊天头部不再显示模型选择。输入框右下角现在用一个模型胶囊同时显示当前模型和思考等级，紧邻麦克风和发送按钮；模型菜单仍沿用原有 provider、账号与模型选择逻辑。

## 2. 做完了什么

**模型选择回到输入框右侧。** `ChatView.tsx` 把同一个 `ModelPicker` 从聊天头部移到 Composer 的右下角操作组；`Composer.tsx` 把它排在麦克风和发送按钮之前。点击模型控件仍打开原模型菜单，不新增第二套模型列表或 provider 状态。

**思考等级与模型合并在一个胶囊。** `ModelPicker.tsx` 增加 composer 模式，在模型名后显示当前连接和模型声明的原生思考等级。没有可验证等级时显示“默认”；旧的不支持值不会被折算，也不会被标成已验证。

**保存路径保持不变。** 模型和思考等级仍通过原 `setModel` 更新。本地所有者修改思考等级时继续同步 Bot 员工默认，已开始调用、模型时段、连接并发和未确认调用保护没有改变。

## 3. 没做完什么

**没有发送真实模型消息。** 本轮验证目标是位置、菜单和参数控件，不依赖新的模型回复；使用隔离 fixture 检查界面，实际安装版通过辅助功能树确认控件存在。没有必要为布局改动消耗一次真实模型调用。

**上游全量测试不能作为通过证据。** 从仓库根直接运行 OpenMausBot 全部测试时，测试环境缺根级 `happy-dom`，并包含与本轮无关的 i18n、头像和旧布局失败。因此本轮只登记修改相关文件：`ModelPicker.test.ts` 与 `ChatView.controls.test.ts` 共 98 项通过。

## 4. 证据

### 测试

桌面客户端 19 个测试文件、305 项通过；模型选择和输入框控件定向 98 项通过；TypeScript 类型检查通过；根 `npm run verify` 为 48 个测试文件、553 项通过。

```sh
npm test -w @dravion/desktop-client
npx vitest run --root . --config apps/desktop-client/vite.config.ts \
  third_party/openmausbot-ui/src/components/ModelPicker.test.ts \
  third_party/openmausbot-ui/src/components/ChatView.controls.test.ts
npm run verify
```

日志在 `docs/reports/assets/2026-11-12-composer-model-controls/`：`desktop-tests.log`、`upstream-targeted-tests.log`、`root-verify.log`。

### 构建与安装

统一 Renderer/Host 构建通过。最终安装版构建号为 `20261112135230`，安装位置为 `/Applications/Dravion.app`，`codesign --verify --deep --strict` 通过。`app.asar` SHA-256 为 `a18b129a69130c85a8a2b4126c793ad6cbbf476fa76c15b6f1be3b156ff9c513`。

实际安装版辅助功能树确认聊天头部没有模型控件，输入框右下角操作组内存在“Pi deepseek-flash 默认”同一控件，麦克风紧随其后。旧安装版备份在 `apps/desktop-client/.build/install-backup/Dravion-20261112134102-before-20261112135230.app`。

打包父命令曾在并发签名时因一个 locale 文件被改写而返回错误，但独立 electron-builder 进程随后完成；最终 `.app` 深度签名校验和安装后启动均通过，因此只把最终有效产物登记为交付版本。

### 截图

浅色和深色截图来自隔离 Electron fixture。模型菜单截图证明原位点击仍能打开原 provider/model 菜单；截图不证明真实上游模型可用。

![浅色输入框模型与思考等级](assets/2026-11-12-composer-model-controls/composer-controls-light.png)

![深色输入框模型与思考等级](assets/2026-11-12-composer-model-controls/composer-controls-dark.png)

![输入框模型菜单](assets/2026-11-12-composer-model-controls/composer-model-menu-light.png)

## 5. 怎么自己复核

打开 `/Applications/Dravion.app` 的 Bot 会话，看一眼输入框右下角：模型名和思考等级应在同一个胶囊内，右侧紧邻麦克风和发送按钮；聊天标题右侧不应再出现模型选择。点击模型胶囊应打开原有模型菜单。

需要重跑隔离界面验收时：

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
npm run build
node scripts/smoke-electron.mjs --composer-controls
```

本轮调试 Electron 已正常退出，fixture 数据已清理，没有遗留远程调试端口。

## 6. 参考

- 需求：R88
- 阶段完成记录：`docs/milestones/U-universal-desktop.md`
- 输入框：`third_party/openmausbot-ui/src/components/Composer.tsx`
- 模型与思考控件：`third_party/openmausbot-ui/src/components/ModelPicker.tsx`
- 聊天挂载：`third_party/openmausbot-ui/src/components/ChatView.tsx`
- 专项冒烟：`apps/desktop-client/scripts/smoke-composer-controls.mjs`

代码留在当前工作区，未提交、未推送；其他并行未提交改动继续保留。
