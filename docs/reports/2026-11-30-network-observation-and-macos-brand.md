# OT 整机网络说明与 Tavro 通知名称报告

日期：2026-11-30。范围：R97、OT 桌面网络观察与 Tavro 品牌。结论：网络说明修复已随 Tavro 独立身份版本安装；通知授权与真实 Keychain 密文仍待首次正常使用时核验。

## 1. 一句话结论

整机网络面板会把系统没有报告的字节数、代理路线和固定远端明确标出来。新版 Tavro 已安装并与官方 Orca 使用不同的 macOS 主应用身份。系统授权查询仍为未决定状态；没有读取真实凭据或替用户接受权限请求。

## 2. 做完了什么

**整机网络信息。** 空白字节数显示“未报告”，没有固定远端的 UDP 显示“无固定远端地址”，系统没有提供代理路线时显示“路线未报告”；界面不据此猜测代理状态或补成零流量。文案位于 `src/renderer/src/components/settings/advanced/network/ManagedNetworkConnections.tsx` 和 `src/renderer/src/i18n/locales/{zh,en}.json`。

**macOS 应用身份。** Tavro 主应用、四个 Electron Helper、Tavro Agents 和通知状态查询程序都用 `com.stablyai.tavro`，而官方 Orca 继续使用 `com.stablyai.orca`。Windows 标识、`CFBundleName: Dravion`、`orca Safe Storage`、`appData/Dravion` 和主程序 UUID 继续保留；Computer Use 辅助 App 保留自己的 `com.stablyai.orca.computer-use` 身份。固定证书校验只放行把旧主应用 ID 精确改为 Tavro ID，证书、Team 和其余签名条件必须完全相同。

## 3. 没做完什么

**首次启动后的系统权限仍待核验。** 新版已经安装，桌面快捷方式仍指向 `/Applications/Tavro.app`。只读通知查询返回 `not-determined`，没有发通知或请求权限；首次正常使用时，macOS 可能显示通知、辅助功能或文件访问授权提示。安装流程用进程检查与原子替换完成，没有使用截图中的 AppleScript 自动化权限，也没有强制结束 Tavro。

**真实 Keychain 密文尚未实测。** 新版仍使用 `orca Safe Storage` 和原主程序 UUID，但静态核验不能证明 macOS Keychain 里的旧密文可读取。本轮没有读取真实凭据。请从桌面正常打开 Tavro，并在日常使用中确认现有账号可用；若 macOS 重新询问系统权限，请按你的选择处理。

## 4. 证据

### 测试与打包

定向 Vitest 输出为 40 个测试文件、88 项通过；macOS UUID、Helper 与本地化名称检查为 5 项通过。修改文件的 lint 与格式检查通过。单次 `check:changed --base=HEAD` 选择了 83,667 个变更路径，900 秒超时，相关测试仍未结束。其格式链接检查、批量 lint（`E2BIG`）和本地化抽取（3 个既有未引用键）失败；类型检查、导入边界与死设计类检查通过。完整结果见[增量门禁记录](assets/2026-11-30-network-observation-and-macos-brand/changed-gate.txt)。

arm64 包使用本机固定的 Apple Development 证书，安装后主包深度签名校验通过；Web 投影检查覆盖 221 项资源、16,556,527 字节。主应用、四个 Electron Helper、Tavro Agents 与通知状态程序均使用 Tavro 身份；Computer Use 保留独立辅助 App 标识。该签名结果证明包身份，不等于通知授权已授予。

本机 `nettop` 采样在执行环境退出码 70，未保留含本地套接字元数据的输出；整机数据说明依据系统采样接口的实际字段和空值处理逻辑核对。

安装回执记录了新旧版本、哈希、原子替换结果和回滚位置；旧版保留在 `/private/tmp/dravion-macos-candidate-8/previous-Tavro.app`。桌面快捷方式仍解析到正式安装目录。[安装回执](assets/2026-11-30-network-observation-and-macos-brand/install-result.json) · [候选包身份核验](assets/2026-11-30-network-observation-and-macos-brand/candidate-verification.json)。[构建与状态查询](assets/2026-11-30-network-observation-and-macos-brand/candidate-build.txt)和[定向测试输出](assets/2026-11-30-network-observation-and-macos-brand/targeted-tests.txt)保存了构建、签名及测试结果。

### 原始现象截图

下图是本轮修复前的用户截图，只记录原始问题，不证明修改后的界面或通知设置结果。

![修复前整机网络列表](assets/2026-11-30-network-observation-and-macos-brand/network-unknowns-before.png)

![修复前通知设置中的 Orca 名称](assets/2026-11-30-network-observation-and-macos-brand/orca-notifications-before.png)

## 6. 怎么自己复核

以下命令检查 `/Applications` 中的已安装包；通知状态程序只读取当前状态，不发通知也不申请权限。

```sh
/usr/bin/codesign --verify --deep --strict /Applications/Tavro.app
/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' /Applications/Tavro.app/Contents/Info.plist
/usr/libexec/PlistBuddy -c 'Print :CFBundleName' /Applications/Tavro.app/Contents/Info.plist
/usr/bin/codesign -d --verbose=2 /Applications/Tavro.app/Contents/MacOS/orca-notification-status 2>&1
/Applications/Tavro.app/Contents/MacOS/orca-notification-status
```

网络文案可用 `node_modules/.bin/oxlint` 和 `node_modules/.bin/oxfmt --check` 检查本报告第 2 段列出的界面文件。增量门禁没有重跑，因为按仓库规则只运行一次。

## 7. 参考

- 阶段记录：[OT 桌面完成记录](../milestones/OT-desktop.md#network-observation-brand-20261130)
- 需求编号：[R97 整机网络与通知品牌](../requirements.md#r97-network-observation-brand-20261130)
- 兼容决策：[ADR-081](../decisions.md#adr-081)
- 原始身份诊断：[diagnosis.json](assets/2026-11-30-network-observation-and-macos-brand/diagnosis.json)
- 用户呈现规范：[docs/reporting.md](../reporting.md)

---

代码及证据保留在当前 `desktop/scheduler-visuals` 工作区，没有提交或推送。已安装版本与旧版回滚副本分别保留在 `/Applications/Tavro.app` 和 `/private/tmp/dravion-macos-candidate-8/previous-Tavro.app`。本轮没有打开可见窗口；桌面快捷方式可由用户正常启动新版。
