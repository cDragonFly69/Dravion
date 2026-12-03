# Tavro 钥匙串重复授权排查

日期：2026-11-29，Asia/Shanghai。范围：R97 的桌面兼容身份与本机构建诊断。

## 1. 结论

安装新版后反复要求授权的主要原因已经定位：此前打包强制使用临时签名，新版本的签名身份随构建变化，macOS 会重新要求它访问原有钥匙串。此次完成原因核实，没有更换安装包或修改钥匙串授权。

用户补充，主要发生在安装新版或重启后。现有证据足以解释升级后的重新授权；尚未复现“同一个未变化的安装包，在成功选择始终允许后，每次重启仍提示”，不能把这两种情况混为一谈。

## 2. 查明了什么

**直接原因在打包参数。** 当前安装版的打包记录明确包含 `--config.mac.identity=-`。当前 Tavro、上一版 Tavro 和旧 Dravion 都是 ad-hoc 签名，没有 TeamIdentifier，指定要求直接绑定各自的 cdhash。当前与上一版 Tavro 的产品名、bundle ID 相同，签名身份仍然不同。

| 安装包       | 版本后缀       | 指定要求中的 cdhash                        |
| ------------ | -------------- | ------------------------------------------ |
| 当前 Tavro   | account-avatar | `44c7309a3e169a0dd9caac2a2084a2d7dc0fa0c1` |
| 上一版 Tavro | tavro          | `7184ffc2466361ae8c2310c89be0c3b7adb608bf` |
| 旧 Dravion   | first-message  | `de793679453699726ea53c3ee4d3c9e4d59660f7` |

macOS 钥匙串用应用的指定要求跟踪授权。保留应用路径、bundle ID 或主程序 UUID，不能让不同的 ad-hoc cdhash 自动成为同一个已授权身份。Electron 官方也明确指出，不稳定的签名会导致每次更新重新弹出钥匙串授权。

**显示 orca 有明确原因。** 两个实际安装包内的 `package.json` 都是 `name: "orca"`，没有 `productName`。Electron 45.4.1 在应用启动前读取这个名称，随后将它加上 ` Safe Storage` 作为服务名；本项目到 ready 后才改显示名为 Tavro。因此截图中的 `orca Safe Storage` 对应当前应用沿用的加密服务。

此前品牌文档把原始 `CFBundleName: Dravion` 称为实际加密服务名，这个说法不准确。本轮已修正文档：该字段仍用于原生包与 Helper 兼容；本机生产包真正使用的服务是 `orca Safe Storage`。直接把服务改成 Tavro 会切换加密密钥来源，不能用改名消除授权问题。

**已有真实授权与卡顿证据。** 只读 ACL 检查找到两条 Tavro 授权路径记录，以及旧 Dravion、历史构建和 Orca 记录。这证明授权历史存在；路径重复本身不等于逐条验明了存储的签名要求。未读取密码，也没有改变 ACL。

Tavro 主进程 PID 3565 在 19:47:58 被看门狗记录为无响应，19:53:18 恢复，记录的无响应总时长为 330,054 毫秒。原生栈停在 `Security::SecurityServer::ClientSession::decrypt`；它支持“系统解密等待造成卡顿”的判断，不能单凭这个栈指定某个业务凭据或每一次弹窗的 JavaScript 调用点。

**还有一个并存现象。** 检查时 Tavro PID 3565 与旧 Dravion PID 12748 同时运行。旧进程可能独立提出访问请求，但截图的请求者明确是 Tavro，不能把旧进程当作本次弹窗的已证实直接原因。两个系统安装包均通过 `codesign --verify --deep --strict`，默认钥匙串设置为 no-timeout。

## 3. 修复边界与未执行操作

根本修复是让后续安装包持续使用固定证书及稳定的指定要求，取消安装用途构建中的 `--config.mac.identity=-`。本机只读枚举发现一个有效 Apple Development 签名身份；尚未使用其私钥签名，也未验证其签名权限。开发证书可作为本机签名候选；对外发布的签名、公证属于另一交付范围。

从临时签名切换到固定证书本身也改变身份，旧钥匙串首次访问仍可能需要用户本人授权一次。仅为当前临时签名选择“始终允许”不能覆盖下一次产生的新 cdhash。不要删除旧 Safe Storage 条目、清空钥匙串或关闭加密，这些操作不解决身份变化，还可能使原有密文无法读取。

本轮按“找到原因”的要求保留应用与授权现场，没有退出用户的旧进程、安装新包或修改加密实现。签名修复与实际安装后的重启验收尚未进行，不能宣称弹窗已经消除。

## 4. 证据

以下是脱敏的诊断输出与可复核入口。只保留版本、签名、授权元数据和卡顿调用栈，不保存密码、密钥或业务配置。

- [诊断回执](assets/2026-11-29-keychain-prompts/diagnosis.json)：三个包的签名要求、两个安装包的严格校验、进程、ACL 元数据与卡顿摘录。
- [实际包内名称](assets/2026-11-29-keychain-prompts/package-manifests.json)：直接读取已安装 ASAR 中的产品名称和版本。
- [上一轮打包命令](assets/2026-11-29-github-account-avatar/verification/package.result.json)：包含强制临时签名参数，退出码为 0。
- [只读采集脚本](assets/2026-11-29-keychain-prompts/collect-evidence.py)与[原生元数据探针](assets/2026-11-29-keychain-prompts/read-keychain-acl.m)：探针显式禁用交互，密码输出参数为空，不解密或修改条目。

首次沙箱内 ACL 查询返回 -50，未把它误判为条目损坏。相同只读探针在本机权限下找到 orca 与 Dravion 条目，Tavro 服务不存在（-25300），与包名初始化路径一致。本轮未启动浏览器或测试 App；临时探针执行后退出。

## 5. 自己复核

在 macOS 终端运行以下命令即可查看签名，不会启动应用或读取钥匙串密码。若仍看到 `Signature=adhoc` 且指定要求为 `cdhash`，安装包还没有切换为稳定的证书身份。

```sh
codesign -dv --verbose=4 /Applications/Tavro.app
codesign -d -r- /Applications/Tavro.app
codesign --verify --deep --strict /Applications/Tavro.app
```

需要重新生成完整诊断时，在安装了 Xcode Command Line Tools 与 Python 3 的本机终端运行下面的脚本。它会覆盖本报告的 `diagnosis.json`，只查询指定的三个 Safe Storage 条目，不弹出授权窗口；受限沙箱可能拒绝读取元数据。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-29-keychain-prompts/collect-evidence.py
```

## 6. 参考

本轮更正的是诊断与身份约定，没有移植第三方源码或改变运行时行为。

- [R97 需求记录](../requirements.md#r97-keychain-prompts-20261129)、[OT 完成记录](../milestones/OT-desktop.md#keychain-prompts-20261129)、[ADR-081](../decisions.md#adr-081)。
- [Electron safeStorage 官方文档](https://www.electronjs.org/docs/latest/api/safe-storage)：签名稳定性与 macOS 交互阻塞语义。
- [Apple TN2206](https://developer.apple.com/library/archive/technotes/tn2206/)：Keychain Access Controls 使用指定要求跟踪应用身份。
- [Electron 45.4.1 app_package.cc](https://github.com/electron/electron/blob/v45.4.1/shell/browser/app_package.cc#L60)：优先应用包内 productName，其次 name。
- [Electron 45.4.1 electron_browser_main_parts.cc](https://github.com/electron/electron/blob/v45.4.1/shell/browser/electron_browser_main_parts.cc#L615)：在启动阶段固定 Safe Storage 服务与账号名。
