# 桌面端兼容修复与角色头像合并安装报告

日期：2026-11-11。范围：R82、ADR-061 的 U 阶段收尾，合并窗口恢复、输入与交接动效、头像切换动作及十二款角色头像。

## 1. 一句话结论

修复后的窗口恢复、交互动效、头像切换和十二款角色头像已经进入同一个 Mac 安装包，并完成替换安装。安装包签名有效，旧包可回滚；从“应用程序”打开后能看到正常主窗口，安装后的窗口、动效和头像也通过隔离验收。Windows 实机、真实模型复验、系统小组件添加和公证仍按限制分别记录。

## 2. 做完了什么

**启动与窗口恢复。** 从“应用程序”正常打开安装版后，主窗口、聊天正文和输入框都实际显示，不再是空白窗口。应用在隐藏、最小化、重复启动和通过小组件链接唤起时，也能恢复现有窗口并继续使用嵌入的额度页面。交互验收同时核对窗口只有一个、可见状态正确，动效随窗口前后台状态暂停或恢复。

**输入与交接动效。** 输入框的流光、聚焦光环、打字闪亮、空发送反馈和发送完成动作都在安装后的 Electron 窗口中实际运行。员工真实忙碌时会出现工作光环，结构化改派会出现纸飞机，历史事件不会补播；减少动态效果和减少透明度也分别生效。

**角色头像与切换动作。** 十二款角色头像全部通过正式保存校验，豆奶和经典墨镜猪猪侠在重开后仍能恢复。头像选择会同步侧栏和聊天头部，一次招呼动作结束后自动停止，快速切换、失焦、离屏和减少动态效果都不会留下重播。

**合并安装与数据保护。** 安装前确认所有员工分工都处于终态，复制到暂存包后重新验签，再原子替换日常应用。旧应用保有可校验的 ZIP 备份，安装器没有修改业务数据，临时暂存目录和回滚目录均已删除，Widget 只登记安装目录中的扩展。

## 3. 没做完什么

Windows 实机仍未验收。当前证据来自 macOS arm64，Windows 目录包和 macOS 上的隔离测试不能证明 Windows 10／11 的安装、凭据存储和进程取消。

本次安装后的 UI 复验仍使用隔离 fixture，没有重新发送真实模型调用。它证明真实 Electron 窗口、宿主协议和渲染状态可用，不证明本轮之后的真实账号额度或模型回复质量。

系统小组件链接在包内能够唤起窗口，但“添加到桌面”与实际点击仍未人工验证。Mac 包也未公证；正式外部分发需要 Developer ID 签名和公证凭据。

## 4. 证据

### 测试

安装版直接以 `/Applications/Dravion.app` 启动，四组窗口验收均使用临时数据并在结束后退出进程。交互套件包含 12 项行为和渲染器异常检查，窗口套件包含 5 项恢复场景，角色套件验证 12 个保存选项和真实忙碌动作，招呼套件验证事件同步、快速替换、浅深色、减少动态效果与失焦。

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' \
  node scripts/smoke-electron.mjs --interaction-effects
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' \
  node scripts/smoke-window-lifecycle.mjs
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' \
  node scripts/smoke-electron.mjs --character-avatars
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' \
  node scripts/smoke-electron.mjs --avatar-greetings
```

仓库总验证为 40 个文件、528 项测试，耗时 14.19 秒，边界、许可和类型检查通过。桌面工作区为 11 个文件、280 项测试，独立类型检查通过。结果分别见[交互记录](assets/2026-11-11-merged-desktop-install/interaction-result.json)、[窗口记录](assets/2026-11-11-merged-desktop-install/window-lifecycle-result.json)、[角色记录](assets/2026-11-11-merged-desktop-install/character-avatars-result.json)和[招呼记录](assets/2026-11-11-merged-desktop-install/avatar-greetings-result.json)。

另用 macOS LaunchServices 执行 `open /Applications/Dravion.app`，没有附加 fixture 或测试参数。进程启动后系统报告 1 个窗口，辅助功能树包含主聊天正文、员工、项目和可输入消息框；截图确认页面有内容而不是空白。截图含真实会话，因此只做现场核对，没有写入仓库。随后通过原生界面按 Command-Q，应用和原生宿主均退出。脱敏结果见[启动记录](assets/2026-11-11-merged-desktop-install/launch-verification.json)。

### 构建

安装版版本为 0.1.0，构建号为 20261111155116。`app.asar` 的 SHA-256 为 `dee8ad6e2212a5681d4bc6f4145ca609573fef450592d14bad05e41459e9a516`，原生宿主为 `89aab44e5dc22b782e446f9dbe1e1c913eb531cc066a32b055c9f174200e4f86`。

旧包与合并包归一化比较后只涉及前端 `App.js` 和 `ggbond.png`，原生机器码摘要未变化。安装时间、备份、签名和 Widget 登记见[安装结果](assets/2026-11-11-merged-desktop-install/install-result.json)，包内容差异见[包比较](assets/2026-11-11-merged-desktop-install/package-comparison.json)。

### 截图

以下截图来自安装后的真实 Electron 窗口，使用固定 fixture。它们证明对应交互与布局实际渲染，不证明真实模型、账户余额或系统小组件添加。

![安装版浅色输入框与光环](assets/2026-11-11-merged-desktop-install/composer-light.png)

![安装版深色输入框与光环](assets/2026-11-11-merged-desktop-install/composer-dark.png)

![安装版角色头像选择器](assets/2026-11-11-merged-desktop-install/character-picker-light.png)

![安装版员工改派纸飞机](assets/2026-11-11-merged-desktop-install/handoff-plane.png)

## 6. 怎么自己复核

前置条件为仓库依赖已安装，并正常退出正在运行的 Dravion。下面的命令只启动 fixture 实例，不连接日常业务数据。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
cd apps/desktop-client
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' \
  DRAVION_SMOKE_OUTPUT=.build/merged-desktop-recheck \
  node scripts/smoke-electron.mjs --interaction-effects
```

## 7. 参考

完整实现、安装与限制记录见 [U 阶段第 12 节](../milestones/U-universal-desktop.md#桌面端兼容修复与合并安装完成记录2026-11-11)。角色素材来源见 `assets/avatars/characters/NOTICE.md`，前端复用与补丁见 [来源登记](../source-provenance.md)。

本轮保留分支 `desktop/scheduler-visuals` 和仓库内全部既有改动，没有创建新 worktree，没有提交或推送。安装版不再作为调试进程驻留，四组验收启动的 Electron 和原生宿主均已退出。
