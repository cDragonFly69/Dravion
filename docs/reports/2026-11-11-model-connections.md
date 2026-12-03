# Dravion 模型连接与全链路修复

日期：2026-11-11
范围：R82 统一桌面客户端的模型连接页、旧 Dravionbot 连接复用、客户端检测和真实消息回复
结论：安装版可以正常接收消息并收到员工正文回复；连接页已精简，剩余两个客户端需要 macOS 辅助功能权限，两个外部账号仍各有独立问题。

## 1. 一句话结论

“模型与连接”已经改成沿用旧 Dravionbot 的连接卡片，用户不再在这里重复填写 API 地址、协议、可执行文件或密钥。DeepSeek Harness 的只读脚本问题已修复，Claude Code 也通过最终安装版回了真实正文。WorkBuddy 和豆包还需要用户打开 macOS 辅助功能权限，Codex 自定义令牌与 Claude 上游账户状态仍由外部账号条件决定。

## 2. 做完了什么

**连接页现在只回答“哪些客户端能用、最近调用是否成功、失败原因是什么”。** 页面保留六个旧连接，显示每个客户端关联的模型和员工，并区分“客户端可用”与“最近调用成功”。检测成功或失败都会写回原连接记录，应用重开后仍保留结果，见 [settings.tsx](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/renderer/settings.tsx:22)和 [Commands.swift](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/native/Sources/DravionDesktopHost/Commands.swift:51)。

**DeepSeek Harness 不再被误报“未找到”。** 应用包内的 `dsh` 是只读脚本，原探测按常规可执行文件处理，所以找不到启动入口。现在 Dravion 在自己的数据目录生成固定权限为 `0700` 的私有启动器，不改 DeepSeek 应用文件；探测结果已显示 `0.2.2-rc.1` 可用，见 [Providers.swift](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Providers.swift:147)与对应回归测试。

**最终安装包完成了真实消息全链路。** Bot 当前使用“Claude · 复审”，消息序号 `46` 发出后，序号 `47` 收到正文“持久化版本连接正常”。assignment 终态为 `completed / idle / ended`，调用状态为 `succeeded`，不是依靠界面模拟或 fixture 回复。

最终重启结果中，Claude Code、Codex、DeepSeek Harness 和 Codex 官方命令行共 4 个客户端可用，WorkBuddy 与豆包共 2 个需要处理，六条旧配置均保留。Claude Code 的最近真实调用也已在连接卡片上显示为成功。

## 3. 没做完什么

**WorkBuddy 和豆包还不能直接执行。** 客户端本身存在，但 Dravion 尚未获得 macOS 辅助功能权限，所以自动操作被系统拒绝。需要用户在“系统设置 → 隐私与安全性 → 辅助功能”中为 Dravion 授权，再回连接页点击“重新检测”。

**Codex 官方命令行仍无法使用当前自定义令牌。** 客户端版本和登录探测正常，但最近一次真实请求返回 `401 Unauthorized`，需要更新这条连接对应的令牌或账号。

**Claude Code 的账户和上游模型仍可能波动。** 本次最终回复成功，但请求开始阶段曾出现一条可恢复的 `unrecognized_model` 进度诊断，Claude 账户验证和外部 `429` 也可能再次出现。Dravion 会保留真实状态并允许重试，不能保证第三方账号始终可用。Windows 实机与 Mac 公证不在本轮通过范围内。

## 4. 证据

### 测试

仓库总验证为 44 个测试文件、538 项测试，14.50 秒通过，边界、许可、类型检查和测试均通过。桌面工作区为 15 个测试文件、290 项测试通过；原生宿主为 RelayCore 759 项、79 个 suite，以及浏览器 6 项、2 个 suite。

与安装包哈希相同的 release 包重新执行了基础 smoke 和连接页专项 smoke，分别通过 10 项与 8 项检查。两组都确认隔离数据清理、进程退出和渲染器无异常。

```sh
npm run verify
cd apps/desktop-client
npm run typecheck
npm test
python3 ../../platforms/desktop/Scripts/test.py
```

完整日志和机器可读结果见[验证记录](assets/2026-11-11-model-connections/validation.md)。

### 构建

安装版为 `/Applications/Dravion.app`，版本 `0.1.0`，构建号 `20261111194300`。`app.asar` 的 SHA-256 为 `a475a95aa5515518f10a97bb6af7b473525a13a4925b8a14952b5c7b0895ea90`，原生宿主为 `12718b8f2ecf26937bfa66a247b53be4663d419cd6ebf3ce44f28942571d20a7`。`codesign --verify --deep --strict` 通过。

安装信息见 [installed-app.json](assets/2026-11-11-model-connections/installed-app.json)。

### 截图

连接页来自最终安装版，展示 4 个客户端可用、2 个需处理及各自原因：

![最终模型连接页](assets/2026-11-11-model-connections/connections-final.png)

最终聊天截图包含序号 `46` 的用户消息和序号 `47` 的真实回复：

![最终版真实回复](assets/2026-11-11-model-connections/final-persistence-success.png)

## 5. 怎么自己复核

应用当前保持打开在“模型与连接”页。可以直接查看六张连接卡片，或打开私人助手发送一条文本消息，等待回复后回到连接页查看“最近调用成功”。

安装信息可以用下面的命令复核：

```sh
plutil -p /Applications/Dravion.app/Contents/Info.plist |
  rg 'CFBundleIdentifier|CFBundleShortVersionString|CFBundleVersion'
shasum -a 256 \
  /Applications/Dravion.app/Contents/Resources/app.asar \
  "/Applications/Dravion.app/Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost"
codesign --verify --deep --strict --verbose=2 /Applications/Dravion.app
```

## 6. 参考

- 阶段文档与完成记录：[U 统一桌面客户端](milestones/U-universal-desktop.md)
- 连接与全链路验证：[validation.md](assets/2026-11-11-model-connections/validation.md)
- 需求追踪：[requirements.md](requirements.md)
- 呈现规范：[reporting.md](reporting.md)

本轮没有提交或推送代码。当前分支仍为 `desktop/scheduler-visuals`，工作区已有改动全部保留。旧应用已移入 `/Users/dragonfly/.Trash/Dravion-model-connections-persist-install-20261111-194405`，约 3.5 GB 构建目录已移入 `/Users/dragonfly/.Trash/Dravion-model-connections-build-artifacts-20261111-1951`，两处均可恢复。
