# Code 双向拖动与固定证书签名

分隔条双向拖动已修复，固定证书签名的新版已安装；开发版和最终安装包均通过隐藏界面验收，首次切换证书仍可能需要一次系统授权。

## 做完了什么

分隔条继续使用 VS Code 原有布局。旧包左拖 180 像素正常，右拖 120 像素位移为零；鼠标进入父页面聊天覆盖层后，内部编辑器收不到移动及松手事件。现在拖动时覆盖层让出输入，释放后恢复交互，不卸载会话或重建草稿。

隐藏开发版和最终签名包均通过左拖、右拖、按住反向、单次快速移动、编辑器外松手，以及恢复后输入和模型菜单检查。原 Tiptap 实例、React owner 与会话 portal 均保留；输入后的 DOM 更新不等于会话重建。

安装用 macOS 构建固定同一个证书，主应用及提前签名的 Helper 共用选择。首次自动选择只允许一个有效候选，多证书通过 CSC_NAME 选择完整名称或 SHA-1。后续证书缺失、身份冲突、无签名、临时签名均明确失败；签后检查证书、team、指定要求与深度完整性。

本机固定记录位于 `.dravion/macos-signing-identity.json`，不提交到仓库，也不得当缓存删除。证书私钥留在系统钥匙串，原 `orca Safe Storage`、加密数据及授权规则保留。

用户确认退出旧版后，新包已替换 `/Applications/Tavro.app`。安装前后都通过深度严格签名检查，ASAR 与验收包一致；安装程序未强制结束进程，也未修改用户数据。上一版保留为本轮安装回滚副本。

## 没做完什么

真实钥匙串的首次授权与日常账号重启未由自动化执行。隐藏测试使用 mock keychain，证明包内界面行为，不证明真实用户已经授权；若首次启动出现系统授权窗口，需要用户本人完成。

从临时签名首次切换到固定证书时仍可能要求一次授权。证书到期、撤销或主动换证也需要维护；此修复保证后续构建身份稳定，不承诺在所有系统状态下永远没有授权提示。此包为本机开发签名，没有进行对外公证发布。

项目增量门禁共 42 类，33 类通过、9 类失败。本轮格式、lint、四工程类型、关联测试、代码质量和导入边界通过；失败来自既有同步 I/O、轮询、本地化、其他测试 runner 与 React 编译问题，失败路径与本轮修改路径无交集。没有豁免检查，也没有扩大此次修复范围。远程主机、Windows 和 Linux 未做实机验收。

## 证据

证据保留在仓库内，区分真实安装包复现、隔离界面操作和证书实验。

- [旧包复现](assets/2026-11-29-code-resize-stable-signing/baseline-installed/result.json)：实际运行已安装 Tavro，合成配置，证明单向拖动与未释放。
- [最终开发版](assets/2026-11-29-code-resize-stable-signing/final-development-2/result.json)：真实隐藏 Electron／Code iframe，1440×960，合成 CLI，不调用线上模型。
- [最终签名包界面](assets/2026-11-29-code-resize-stable-signing/packaged/result.json)：同样的隔离条件，左移 180 像素、右移 120 像素，反向与快速移动、移出 iframe 松手及输入恢复通过；观察到的测试进程已退出，临时目录已删除。
- [两版证书实验](assets/2026-11-29-code-resize-stable-signing/certificate-result.json)：实际 codesign，两版 CDHash 不同但指定要求一致，没有运行实验应用。
- [拒绝临时签名](assets/2026-11-29-code-resize-stable-signing/verification/reject-adhoc.txt)：真实 electron-builder 以 identity=- 启动，必须退出 1；没有绕过错误。
- [定向测试](assets/2026-11-29-code-resize-stable-signing/verification/security-tests.result.json)：两个文件、两项边界与签名身份测试通过，硬超时 60 秒，实际用时 3.601 秒。
- [最终打包](assets/2026-11-29-code-resize-stable-signing/verification/package-verified.result.json)与[包核验](assets/2026-11-29-code-resize-stable-signing/package-result.json)：ARM64 打包 60.016 秒完成，1,342 个渲染资源、468 个主进程文件、1 个 preload 文件及 3 个许可文件与构建输出一致。
- [安装回执](assets/2026-11-29-code-resize-stable-signing/installation.json)与[安装后核验](assets/2026-11-29-code-resize-stable-signing/installed-verification.json)：版本 `1.4.214-local.1795956643420.c276d0b22a8a`，ASAR SHA256 为 `5bb6fb3b4a3e09e3010ff383b9d5c658b5911bb3ef38db52eb5f3079ee1864a2`。
- [门禁分析](assets/2026-11-29-code-resize-stable-signing/gate-analysis.json)与[完整门禁输出](assets/2026-11-29-code-resize-stable-signing/scoped-gate-output.txt)：保留 9 类失败，真实 Git index 未改变，临时 Git 元数据已清理。
- [最终清理](assets/2026-11-29-code-resize-stable-signing/final-cleanup.json)：8 个已记录的临时验证目录均已删除，按这些独立路径检查没有残留进程。[本轮补丁](assets/2026-11-29-code-resize-stable-signing/task-changes.diff)和[文件指纹](assets/2026-11-29-code-resize-stable-signing/source-changes.json)保留最终改动；共享文档补丁只包含本轮章节，保留其他会话的新增内容。

![最终签名包拖动后继续输入](assets/2026-11-29-code-resize-stable-signing/packaged/restored-input.png)

## 用户怎么自己复核

在仓库根目录使用 Node 24、pnpm 12.18.0，并先完成桌面、原生组件构建。以下本机构建入口支持只生成 ARM64 应用；它会读取有效签名证书，缺少证书时明确失败。

```sh
node config/scripts/desktop-distribution/macos/build-mac-local.mjs dir --arm64 --publish never
```

从应用程序目录打开 Tavro，在 Code 中按住分隔条向左右连续移动，再移到顶部工具栏松手。会话应保持显示，输入框可继续编辑、模型菜单可以打开。手动退出重启后仍使用同一签名包；第一次出现钥匙串授权时核对应用身份并由本人操作。

## 参考

需求为 [R97](../requirements.md#r97-code-resize-stable-signing-20261129)，完成记录在 [OT](../milestones/OT-desktop.md#code-resize-stable-signing-20261129)，身份规则沿用 [ADR-081](../decisions.md#adr-081)。实现位于 `src/main/code-workbench/code-conversation-slot-observer.ts`、`src/renderer/src/components/code-mode/` 与 `config/scripts/desktop-distribution/macos/local-mac-signing.cjs`。

签名依据核对 [Apple TN2206](https://developer.apple.com/library/archive/technotes/tn2206/) 和 [electron-builder v26 文档](https://www.electron.build/v26/docs/features/code-signing/code-signing-mac/)，并以本机安装的 26.15.3 源码和实际 codesign 结果验证。
