# R97 网络面板连接分类与切换反馈报告

日期：2026-12-01  
范围：OT 桌面阶段，R97 整机连接列表与受管代理视图  
结论：源码修复和隔离界面验证已完成；新的 arm64 签名包尚未生成。

## 1. 一句话结论

整机连接优先显示系统报告了远端地址的项目；没有固定远端的套接字被归入可展开分组。切换到“受管连接”会明确选中范围，并说明当前是否有经过 Tavro 代理的记录。最终源码已通过隐藏 Electron 的合成交互验证，但新的签名包因自动审查拒绝尚未构建。

## 2. 做完了什么

**整机列表更易读。** 500 条采样上限内，有固定远端地址的连接优先显示；`airportd` 一类没有固定远端的套接字归入折叠组。搜索匹配时分组自动展开，仍可手动收起。排序和上限处理在 `src/main/network/managed/system-network.ts`，共享哨兵值在 `src/shared/network/managed-network.ts`。

**范围切换有明确反馈。** “受管连接”为空时显示“尚无经过本机受管代理的连接记录”，整机采样为空时显示单独提示；路线和字节仍保留系统实际报告的值，不推断代理状态。两种范围共用 `src/renderer/src/components/settings/advanced/network/ManagedNetworkConnections.tsx` 和既有网络 IPC。

**刷新保留原行为。** 连接列表仍按原周期采样并显示错误；Promise 链替换编译器无法优化的 `try/finally` 语句，移除该组件的 React Compiler bailout。

## 3. 没做完什么

**最终源码还没有重新打包安装。** 当前 `/Applications/Tavro.app` 是 `1.4.214-local.1796101928393.c276d0b22a8a`，其 ASAR 与此前安装回执一致，静态内容已包含远端优先、无远端折叠和两个空状态。最后的箭头与刷新实现仍在源码及已验证的 E2E 构建中；本轮没有创建新候选包或替换安装。自动审查拒绝了本机签名构建，因为该操作会使用有效签名身份并可能替换、启动已安装的 Tavro；此前授权只涵盖归档旧数据并启动已安装版本，没有涵盖新包的构建和签名。

**完整增量门禁未通过。** 限定 6 个源码文件运行了 42 项检查，24 项通过、18 项失败。剩余错误包括既有更新器类型冲突、迁移和阻塞操作 ratchet、本地化目录、未纳入 runner 的脚本测试及其他页面的 React Compiler bailout；最终网络列表文件没有门禁错误。网页类型检查、格式、Oxlint、关联单测及网络界面 E2E 均通过。要让全仓门禁通过，需要先修复或同步这些既有基线。

## 4. 证据

### 测试与类型检查

2 个网络相关测试文件共 5 项通过。隐藏 Electron 测试在 4.2 秒内通过真实鼠标切换、键盘切回、无远端分组折叠、搜索展开和受管空状态；界面数据是合成 IPC，不含真实系统连接。`pnpm tc:web` 通过；全仓合并类型检查仍被更新器文件中的 `TS2416` 与 `TS2339` 阻断。

```sh
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" \
  timeout 60 pnpm test \
  src/main/network/managed/system-network.test.ts \
  src/main/network/managed/network-protection.test.ts --maxWorkers=2

PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" \
  timeout 60 pnpm tc:web

sh docs/reports/assets/2026-12-01-network-connections-clarity/run-hidden-e2e.sh
```

E2E 专用 Electron 构建成功。增量门禁使用临时 Git 索引，真实索引哈希未变；24/42 通过及失败摘要见[门禁摘要](assets/2026-12-01-network-connections-clarity/scoped-gate-summary.txt)和[索引回执](assets/2026-12-01-network-connections-clarity/scoped-gate-result.json)。完整检查还发现当前英文运行目录与日文文案校验等已有问题，详见原始[完整门禁输出](assets/2026-12-01-network-connections-clarity/scoped-gate-output.txt)。

### 当前安装内容

静态核对确认当前安装版的版本和 ASAR 指纹与此前成功安装回执相同；应用包中能找到远端排序、折叠组和两个空状态。它不是由本轮最终源码重新构建的候选包。[安装内容核对](assets/2026-12-01-network-connections-clarity/installed-content.json) · [此前安装回执](assets/2026-12-01-model-picker-fidelity/installation.json)

### 截图

下图来自隐藏 Electron 窗口中的合成交互测试，画面为 359 × 262 像素裁剪。它们证明标签反馈、分组和空状态；不证明真实 `nettop` 权限或实际代理流量。

![整机范围优先显示有远端地址的连接，并折叠无固定远端分组](assets/2026-12-01-network-connections-clarity/computer.png)

![受管连接已选中，且无连接记录时显示专属说明](assets/2026-12-01-network-connections-clarity/managed-empty.png)

## 5. 需要你决定的问题

**是否授权生成并安装新的签名版？** 这会使用固定 Apple Development 证书构建 arm64 候选包，正常退出正在运行的 Tavro，保留现有安装作回滚，替换 `/Applications/Tavro.app` 并打开新版。自动审查没有执行这项操作；批准后我才能继续安装。

## 6. 怎么自己复核

前置条件是仓内 Node 24.22.3、pnpm 12.18.0、已安装依赖和 macOS。下面的脚本会重建 E2E 版本，在隐藏 Electron 窗口中运行合成数据用例，并自动移除临时测试文件和 Playwright 输出。

```sh
cd /Users/dragonfly/codeproject/Dravion
sh docs/reports/assets/2026-12-01-network-connections-clarity/run-hidden-e2e.sh
```

## 7. 参考

- [OT 桌面完成记录](../milestones/OT-desktop.md#network-connections-clarity-20261201)
- [R97 需求](../requirements.md#r97-network-connections-clarity-20261201)
- [本轮源码差异](assets/2026-12-01-network-connections-clarity/source-changes.diff)
- [自动审查回执](assets/2026-12-01-network-connections-clarity/signed-build-review.json)
- [呈现规范](../reporting.md)

---

源码和证据保留在 `desktop/scheduler-visuals` 分支，未提交或推送。当前正式安装仍为上一轮已签名版本；新的本机签名候选包没有生成。
