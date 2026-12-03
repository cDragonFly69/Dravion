# OT Tavro 内部身份改名报告

日期：2026-11-30

范围：R97 完整内部身份改名；CLI、数据路径、插件与移动协议

结论：源码当前名称与向外发送的协议已改为 Tavro，旧数据会保留并作为迁移输入。完整检查、桌面打包和本机安装尚未完成，因此目前不能确认安装版可用。

## 1. 一句话结论

当前产品代码使用 Tavro 的包、CLI、环境变量、数据目录和协议身份。针对性迁移、插件协议和发布策略检查通过。本机缺少可离线恢复的依赖包与有效签名身份，无法构建并安装本轮桌面版本。

## 2. 做完了什么

**当前命令和配置使用 Tavro。** CLI、插件清单、环境变量、工作区配置与技能文档改为 Tavro 名称；旧命令、环境变量、配置文件和插件清单只在读取兼容输入处保留。macOS 各本地发布通道使用当前的 Tavro 开关。

**升级时保留本地数据。** 桌面启动会在初始化持久化路径前选择 Tavro 数据目录；旧目录以兼容别名保留。profile JSON、备份和导出文件按不覆盖的方式复制。SQLite 已接管后，后续恢复产生的新状态不会再被旧 JSON 副本挡住。

**跨进程协议输出改为 Tavro。** 插件消息现在发送 `tavro` 字段，接收端仍可读取旧 `orca` 字段。APNs 推送同时带有当前和旧数据键，移动端读取两者，兼容尚未更新的手机客户端。

**修复插件 worker 启动错误。** 插件 API 对象现在通过 `activate(tavro)` 正确传入。以前局部变量仍叫旧名，会让所有插件 worker 在激活时引用未定义变量。

## 3. 没做完什么

**完整 changed gate、类型检查和构建尚未运行。** 当前本地依赖不完整；固定 pnpm 的离线安装因缺少 `pkg-types@1.3.1` tarball 失败，尝试写入用户级全局依赖目录又被文件系统权限拒绝。准备可写的依赖缓存或可访问的安装源后，才能运行完整检查并构建。

**桌面版本尚未安装。** 钥匙串没有有效代码签名身份，已有 `/Applications/Tavro.app` 深度签名校验失败；不能用现有安装版证明本轮代码。恢复固定 Apple 签名证书并补齐依赖后，需要重建、验证签名、安装，再做隐藏窗口验收。

**整机数据升级尚未在桌面包中实测。** 迁移单测验证旧目录保留与冲突拒绝，但本轮没有可运行的完整桌面依赖和签名包，尚未实际启动升级后的应用。

## 4. 证据

### 测试

使用现有 Node 24 工具链运行 174 项定向 Vitest，覆盖 CLI 环境映射、启动身份选择、目录迁移和只读命令策略。另有 4 项目录及 profile 文件迁移用例、3 项插件消息协议用例、1 项移动推送旧格式读取用例和 9 项 macOS 签名策略用例通过。其余测试输出见本目录的逐项回执。

```sh
PATH="$PWD/.dravion/orca-toolchain/node_modules/node/bin:$PATH" \
  ./mobile/node_modules/.bin/vitest run --config mobile/vitest.config.ts --root . \
  src/main/bots/bot-look-around-policy.test.ts \
  src/main/startup/profile-startup/ready-app-identity.test.ts \
  src/main/persistence/profile-state/legacy-json/profile-state-legacy-path-migration.test.ts \
  src/shared/product/product-environment.test.ts \
  src/cli/runtime/profile/metadata.test.ts
```

定向测试不替代完整 changed gate。profile-index-store 集成测试因根依赖缺少 `zod` 而未能加载；Vitest 未执行该测试中的用例。

### 构建

本轮没有生成候选 App，也没有安装代码。依赖恢复失败和本机签名身份结果分别保存在 [安装日志](assets/2026-11-30-tavro-internal-identity/dependency-install.txt)、[全局依赖目录限制](assets/2026-11-30-tavro-internal-identity/dependency-install-readonly-store.txt) 和 [签名身份检查](assets/2026-11-30-tavro-internal-identity/signing-identity.txt)。现有安装版签名无效的回执见 [签名校验](assets/2026-11-30-tavro-internal-identity/installed-app-signature.txt)。

### 截图

用户提供的截图显示了错误回复中的旧 macOS 发布开关名。当前产品源码、构建配置和测试不再包含旧的发布开关；精确搜索结果保存在 [名称扫描](assets/2026-11-30-tavro-internal-identity/old-macos-switch-scan.txt)。该截图记录问题来源，不证明界面已安装更新。

![用户反馈的旧 macOS 发布开关名称](assets/2026-11-30-tavro-internal-identity/orca-mac-release-feedback.png)

## 6. 怎么自己复核

安装固定依赖后，从仓库根目录运行 changed gate；macOS 安装验收还需要项目固定签名身份。当前旧安装版不能作为候选验收对象。

```sh
cd /Users/dragonfly/codeproject/Dravion
PATH="$PWD/.dravion/orca-toolchain/node_modules/node/bin:$PWD/.dravion/orca-toolchain/node_modules/@pnpm/exe.darwin-arm64:$PATH" \
  pnpm check:changed
```

## 7. 参考

- 阶段文档和完整记录：[OT 桌面阶段](../milestones/OT-desktop.md#tavro-internal-identity-20261130)
- 需求编号：[R97 Tavro 内部身份要求](../requirements.md#r97-tavro-internal-identity-20261130)
- 决策记录：[ADR-082](../decisions.md#adr-082)
- 证据目录：`docs/reports/assets/2026-11-30-tavro-internal-identity/`
