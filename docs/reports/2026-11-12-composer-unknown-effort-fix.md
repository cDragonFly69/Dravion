# R93 原生思考等级与桌面续作修复报告

日期：2026-11-12
范围：R88、R89、R92、R93；输入框模型／思考等级、原生等级值、桌面导航回归与安装更新
结论：模型和思考等级切换已修复并安装

## 1. 一句话结论

输入框中的模型和思考等级现在可以直接切换并保存，未知但合法的原生等级也不会再让整页报错。签名包已经替换正在使用的安装版，旧的员工、项目群聊和知识库页面回归通过；GitHub 连接界面已进入应用，但真实连接仍等待公开 Client ID 和账号本人的 GitHub 安全确认。

## 2. 做完了什么

**模型和思考等级可以连续切换。** 模型菜单按 Claude CLI、Codex、DSH、WorkBuddy 和豆包分组，供应商、模型和等级作为同一选择保存。选择第二供应商时，如果原等级不受支持，界面要求明确重选，不自动降档。

**未知原生等级不会再让页面崩溃。** 原生目录可能返回 `ultra` 这类不在本地翻译表中的合法值。以前页面把动态名称直接当翻译键，字典缺失时抛错；现在已知等级使用本地文字，未知等级原样显示并继续保存、传入实际调用。

**切换不会丢草稿或中断当前回答。** 正在执行的回答继续使用开始时的配置，新选择从下一次调用生效。重新载入后供应商、模型和等级恢复；无效供应商保存会被拒绝，CC Switch 的全局当前供应商不会被改写。

**桌面其它续作没有回退。** 圆形 Bot 悬浮、员工行圆角、员工／项目群聊二级导航、项目标识、知识库概览和过程头像位置在同一签名包中重新验收通过。

修复集中在 `third_party/openmausbot-ui/src/components/ModelPicker.tsx`，对应回归在 `ModelPicker.test.ts`。冒烟失败时的 DOM 诊断也补进了 `apps/desktop-client/scripts/smoke-electron.mjs`，后续同类错误会保留页面异常上下文。

## 3. 没做完什么

**GitHub 真实连接尚未完成。** 安装版里的 GitHub 卡片会显示“尚未配置”。创建私有 GitHub App 时需要账号本人完成 sudo 密码、Passkey 或 GitHub Mobile 确认；自动化没有代填安全凭据，也没有公开 Client ID 可随这次构建提供。

## 4. 证据

### 测试

模型选择专项 39 项通过，桌面客户端 22 个文件、328 项通过，根仓 51 个文件、576 项通过；类型检查、边界、许可和架构清单均通过。

```sh
cd /Users/dragonfly/codeproject/Dravion
npx vitest run --root . --config apps/desktop-client/vite.config.ts \
  third_party/openmausbot-ui/src/components/ModelPicker.test.ts
npm test --workspace @dravion/desktop-client
npm run verify
```

日志见 [模型专项](assets/2026-11-12-composer-unknown-effort-fix/model-picker-tests.log)、[桌面测试](assets/2026-11-12-composer-unknown-effort-fix/desktop-tests.log)、[根验证](assets/2026-11-12-composer-unknown-effort-fix/root-verify.log)和[类型检查](assets/2026-11-12-composer-unknown-effort-fix/typecheck.log)。

### 签名包

签名包构建号为 `20261112184644`，`codesign --verify --deep --strict` 返回有效。包内输入框专项 7 项、GitHub 连接界面 6 项、员工／项目导航 8 项、项目群协作 9 项通过，均使用隔离数据，没有调用真实模型。

安装版已经替换为同一构建号。旧版构建 `20261112162117` 保存在 `apps/desktop-client/release/previous/Dravion-20261112162117-20261112184644.app`。安装后的主应用和原生宿主已经正常启动，且没有调试参数。版本、进程、哈希和签名见 [安装摘要](assets/2026-11-12-composer-unknown-effort-fix/install.json)。

### 截图

修复前，切换 `ultra` 后整页进入错误边界。下图来自隔离包，不是你的真实会话。

![未知等级触发的页面错误](assets/2026-11-12-composer-unknown-effort-fix/before-fix-error.png)

修复后，模型和思考等级在输入框右下角正常显示，菜单可以选择供应商、模型和等级。

![浅色输入框与模型选择](assets/2026-11-12-composer-unknown-effort-fix/packaged/composer-controls-light.png)

![菜单同时保存模型和原生思考等级](assets/2026-11-12-composer-unknown-effort-fix/packaged/composer-model-menu-light.png)

![深色输入框](assets/2026-11-12-composer-unknown-effort-fix/packaged/composer-controls-dark.png)

报告链接、38 张截图、15 份 JSON、安装构建号和普通启动参数核对见 [validation.json](assets/2026-11-12-composer-unknown-effort-fix/validation.json)。

## 5. 需要你决定的问题

没有会影响现有功能的待选项。GitHub 的下一步不是产品选择，而是需要你本人完成一次账号安全确认并提供 GitHub App 的公开 Client ID。

## 6. 怎么自己复核

打开 `/Applications/Dravion.app` 的 Bot 会话，点击输入框右下角的模型胶囊，依次选择 Codex 的两个供应商和不同思考等级。当前回答不会被中断，重新载入后选择仍应保留。

需要重跑隔离验收时：

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion \
DRAVION_SMOKE_OUTPUT=/tmp/dravion-composer-installed \
node scripts/smoke-electron.mjs --composer-controls
```

## 7. 参考

- 需求：`docs/requirements.md` 的 R88、R89、R92、R93。
- 决策：`docs/decisions.md` 的 ADR-067、ADR-068。
- 阶段记录：`docs/milestones/U-universal-desktop.md`。
- GitHub 配置与剩余步骤：[GitHub 连接扩展报告](2026-11-12-github-connector.md)。
- 呈现规范：`docs/reporting.md`。

代码和证据保留在 `desktop/scheduler-visuals` 工作区，未提交、未推送；其他未提交改动保持原样。
