# 模型菜单、Claude 来源与思考等级修复

日期：2026-11-28。范围：R97 模型选择补充需求。

## 1. 一句话结论

三个问题的源码修复和生产构建已完成，相关类型、单元测试和代码检查通过。最终隐藏窗口验收与新应用打包仍被运行环境拦住，因此本轮没有可交付的新安装包，也没有打开或替换用户正在使用的旧应用。

## 2. 做完了什么

**模型可以继续选择。** 已有 Codex 历史不能直接跨客户端配置、官方登录与 API 来源，这是执行器的限制。菜单现在允许浏览并选择目标模型，再明确点击“在新会话中使用”；当前项目新建空会话，原历史和未发送草稿保留。相同来源中的模型和兼容供应商仍原地切换。

**Claude 读取自己的提供商目录。** 左侧 Claude Code／Codex 现在表示实际客户端。此前点击 Claude 只按模型品牌过滤 Codex 目录，造成只剩一个提供商；现在按需读取对应客户端完整的本机 CC Switch 目录，保留官方来源、API 来源、搜索和刷新。目录存在不代表账号已获调用权限。

**思考等级有固定入口。** 菜单顶部直接显示“模型／思考等级”，不必先换一次模型。API 模型只展示目录声明的等级；“默认”会删除显式 effort，保存失败显示真实错误。底部确认与刷新区保持固定，长目录独立滚动；最终底部布局修正尚未完成浏览器复验。

**新会话的选择一次性保存。** 提供商、模型和 effort 随原生会话创建请求进入同一持久化操作，贯穿重试和重载。主进程验证本地桌面调用、新建空会话及模型与等级一致性，在线程创建前由 worker 解析渠道。请求不携带密钥或地址；已有操作重放沿用已保存绑定。

## 3. 没做完什么

**最终隐藏窗口验证受阻。** 用户已两次明确允许临时 HOME、合成配置和隐藏 Chromium／Electron 验证。自动审批服务仍连续超时，最后一次命令未执行；默认沙箱内 Electron 启动报 `Process failed to launch!`，此前 fixture 服务报 `listen EPERM 127.0.0.1`。测试临时目录已清理。这不是缺少用户授权，需要执行环境恢复已授权的进程／本地 IPC 权限，才能继续运行已准备的脚本。

**新 App 打包未完成。** 独立包已写入本轮源码，但打包器的终端运行检查在临时 Unix socket 上报 `listen EPERM`，停止在整体签名之前。产物已移至 `dist/Dravion-20261128-picker-incomplete` 并加上未完成说明，不作为新版安装包交付，也没有通过跳过检查继续签名。无需用户重复确认同一权限。

**完整门禁不是全绿。** 本轮最终快照的 42 类检查中 35 类直接通过，一类 CSS 检查因临时 Git 排除规则过宽失败，修正验证元数据后独立通过。剩余 6 类问题涉及既有同步 I/O、阻塞 API/helper、定时器、Zod eager schema 和 React Compiler；其报错位置均不在本轮 27 个产品修改文件内。未扩大到其他任务，也未修改基线消除报错。

本轮未重复调用真实付费模型，没有验证新的账号额度或上游服务恢复。此前真实渠道的成功、限流和空回答结论仍以[真实渠道报告](2026-11-28-live-model-channels.md)为准。远程主机、移动端和其他操作系统没有本轮真实运行证据。

## 4. 证据

### 自动检查与构建

以下证据均位于仓库报告目录，可独立阅读；它们分别证明源码不变量、可构建性或界面交互，不互相替代。

| 检查                                                                                                                                                                                     | 实际结果与范围                                                                                                                       |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| [创建与重载不变量](assets/2026-11-28-model-picker-repair/picker-route-create-manifest.json)                                                                                              | 3 个测试文件、4 项测试通过；覆盖 route 校验、持久化记录与创建绑定，单进程上限 60 秒。                                                |
| [最终快照增量门禁](assets/2026-11-28-model-picker-repair/verification/snapshot-changed-gate-ready.txt)                                                                                   | 本轮 27 文件；四个类型工程、相关单元测试、format、lint、导入边界、本地化与变更质量通过。完整门禁失败分类见上文。                     |
| [CSS 独立复核](assets/2026-11-28-model-picker-repair/verification/snapshot-css-scope.txt)                                                                                                | 修正临时 Git 元数据后，19 份样式表通过。                                                                                             |
| [生产构建](assets/2026-11-28-model-picker-repair/verification/snapshot-production-build-ready.txt)                                                                                       | 冻结快照中的最终源码构建成功，用时 26.388 秒，生产不暴露 renderer store。                                                            |
| [CLI 边界](assets/2026-11-28-model-picker-repair/verification/snapshot-cli-boundary.txt)与[Web 产物](assets/2026-11-28-model-picker-repair/verification/snapshot-web-check.txt)          | CLI 构建／入口和桌面 Web 投影检查通过，没有安装或改写日常 CLI shim。                                                                 |
| [未完成包内容](assets/2026-11-28-model-picker-repair/package-content.json)                                                                                                               | 462 个 main/preload 文件、1,729 个 renderer 文件与独立构建逐字节一致；7 份关键源码映射一致。仅静态内容证明，`readyToInstall:false`。 |
| [打包失败](assets/2026-11-28-model-picker-repair/verification/package-snapshot.txt)                                                                                                      | 版本 `1.4.214-local.1795838554971.c276d0b22a8a`；终端 socket 检查受沙箱阻塞，未完成整体签名。                                        |
| [隐藏启动失败](assets/2026-11-28-model-picker-repair/verification/snapshot-hidden-electron-sandbox.txt)与[清理记录](assets/2026-11-28-model-picker-repair/electron-sandbox/cleanup.json) | Electron launch 未返回应用句柄；临时 profile 已删除。沙箱不允许 `ps`，不声称完成了额外的系统进程扫描。                               |

独立快照来自此前基线并叠加本轮修改，避免将另一会话正在编辑的 WorkBuddy／豆包中间态纳入构建。归档遗漏的既有 ignored `release/` 源码、生成资源和 workspace 依赖已补齐，并留有[来源与摘要](assets/2026-11-28-model-picker-repair/release-snapshot.json)。真实 Git index 摘要保持不变。

### 界面证据的边界

[初轮组件交互](assets/2026-11-28-model-picker-repair/fixture-initial-result.json)在 600／360 像素、浅／深主题下验证了直接进入思考等级、供应商隔离、模型选择、新会话确认、默认恢复、忙碌与错误状态，页面异常为零。它使用合成目录和组件回调，不证明生产 IPC、真实会话创建或模型连通性。

下图是初轮组件截图，显示 Claude 独立来源与明确的新会话按钮。复核时发现底部刷新区被裁切，源码已修正 flex 高度；截图没有重拍，不能作为最终布局通过的证据。

![初轮合成目录中的 Claude 选择器](assets/2026-11-28-model-picker-repair/ui/claude-600-light.png)

最终 Electron 验证脚本已静态检查通过，覆盖计划包括历史与草稿保留、首次渠道绑定、空会话、Claude 完整目录及 low／high／default 重载。其[静态检查回执](assets/2026-11-28-model-picker-repair/picker-script-final-verification.json)明确不代表脚本已在 Electron 执行。

## 6. 怎么自己复核

需要本机已有 Node 24.22.3、pnpm 12.18.0、已安装的项目依赖，并允许隐藏 Electron 及临时本地 IPC。以下命令使用合成账号与脚本化 CLI，不发送真实模型消息；证据目录必须尚不存在。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-28-model-picker-repair/run-check.py \
  --name hidden-ui-resume --timeout 300 -- \
  node --import tsx \
  docs/reports/assets/2026-11-28-model-picker-repair/verify-picker-electron.ts \
  /private/tmp/dravion-picker-release-4js1bhz8 \
  docs/reports/assets/2026-11-28-model-picker-repair/electron-resume
```

隐藏验证通过后，运行现有打包脚本。它会重新执行所有原打包检查和签名，不复用未完成包；成功后仍须对实际包执行同一隐藏验收。临时快照路径可能随系统清理失效，源码与永久证据不依赖它存续。

```sh
python3 docs/reports/assets/2026-11-28-model-picker-repair/run-check.py \
  --name package-resume --timeout 300 -- \
  node docs/reports/assets/2026-11-28-model-picker-repair/package-app.cjs
```

## 7. 参考

本轮基于现有 Orca 原生模型菜单、CC Switch 目录、会话创建与持久化实现，没有新增第三方依赖或第二套执行器。

- [R97 补充需求](../requirements.md#model-picker-repair-20261128)与[OT 完成记录](../milestones/OT-desktop.md#model-picker-repair-20261128)。
- [来源登记](../source-provenance.md#model-picker-repair-20261128)、[27 文件清单及 SHA](assets/2026-11-28-model-picker-repair/source-changes.json)和[本轮源码 diff](assets/2026-11-28-model-picker-repair/source-changes.diff)。
- [菜单源码](../../src/renderer/src/components/native-chat/session/options/controls/NativeChatSessionOptionPopover.tsx)、[新会话入口](../../src/renderer/src/lib/agent-session/launch/open-model-route-chat.ts)及[主进程路由校验](../../src/main/runtime/rpc/methods/structured-sessions/creation/structured-agent-session-create-route.ts)。

修改保留在当前 `desktop/scheduler-visuals` 工作区，未提交、推送或更改真实 Git index，也未覆盖其他会话的工作。
