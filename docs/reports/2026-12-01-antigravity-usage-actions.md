# Antigravity 额度提示操作入口与模型分组精简

## 当前结论

Antigravity 额度详情已增加可点击的账号管理入口，模型菜单中重复的品牌标题已移除。组件验证通过，官方资格要求仍需用户完成；本轮尚未替换安装包。

## 做完了什么

用户确认的问题是资格提示没有点击入口。原详情组件仅渲染错误说明，Antigravity 又没有 Claude/Codex 的账号切换菜单，因此无法直接从这块提示打开对应设置。

现在详情下方显示“管理账户…”，通过状态栏已有的 `handleOpenProviderAccounts` 打开当前额度主机的 `accounts-antigravity` 设置，关闭额度菜单。设置页保留既有已保存账号切换、Google 登录与重新登录流程，不新增第二套账号状态。无法确定主机时不提供误导性的本机操作。

品牌浏览模式不再渲染 `GPT · OpenAI` 等重复组标题，搜索、左侧品牌图标和型号列表保留。未修改模型选择、保存或思考强度动画逻辑。

## 尚未完成与证据边界

没有新增“直接打开本次资格验证网址”的按钮：现有官方错误诊断不保留一次性验证 URL，当前没有可信的可打开地址。账号管理入口可用于切换账号或重新发起官方登录；它不等同于已经完成 Google 资格验证，不能承诺登录能解除资格限制。

本轮没有发送生成提示、切换真实账号或修改凭据。截图中的额度失败为合成夹具，不代表重新读取了用户账号。翻译 HTTP 401 与本次菜单入口无关，没有修改。

## 证据

深浅主题均验证账号菜单点击后目标为 `pane: accounts`、`sectionId: accounts-antigravity`，菜单关闭。模型菜单验证没有品牌组标题、型号可选并写入夹具状态，页面异常为 0，浏览器与 Vite 已清理。[验证回执](assets/2026-12-01-antigravity-usage-actions/verification.json)记录实际结果。

![资格提示与账号入口](assets/2026-12-01-antigravity-usage-actions/eligibility-actions-dark.png)

![移除重复分组标题后的菜单](assets/2026-12-01-antigravity-usage-actions/model-menu-dark.png)

增量门禁 31 项中 22 项通过、9 项失败。格式、lint、changed-code quality、设计系统及关联单测检查通过；失败涉及既有 updater 类型、迁移基线、本地化和 React Compiler。[门禁输出](assets/2026-12-01-antigravity-usage-actions/scoped-gate-output.txt)保留详情，不能宣称整仓检查通过。

生产 `build:electron-vite` 构建退出码 0，renderer 构建 13.89 秒，预加载校验通过，启动图 444 个 chunk。[构建输出](assets/2026-12-01-antigravity-usage-actions/build-output.txt)与[本轮差异](assets/2026-12-01-antigravity-usage-actions/source-changes.diff)可复核。

## 用户如何复核

在仓库根使用 Node 24、pnpm 12.18.0 和本机 Chrome 执行离线验证。脚本结束会关闭自行创建的浏览器及服务。

```sh
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
TAVRO_BACKGROUND_LAUNCH=1 timeout 180 node docs/reports/assets/2026-12-01-antigravity-usage-actions/verify-ui.mjs
```

## 参考

需求为 [Antigravity 提示操作入口](../requirements.md#antigravity-usage-actions-20261201)，原[官方调用与资格诊断](2026-12-01-antigravity-quota-catalog.md)保留真实失败证据。此次复用现有详情菜单、账号设置导航和翻译文案，无新增依赖。
