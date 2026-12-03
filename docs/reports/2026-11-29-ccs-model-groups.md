# 官方模型与 CCS 供应商模型分组

## 一句话结论

模型菜单已按要求分组，搜索、切换、映射选择和保存已通过隐藏窗口验证。独立安装包暂未完成终端自检，因此尚未替换日常使用的版本。

## 做完了什么

右侧上方显示当前 Claude／Codex 客户端模型，下方显示所选 API 供应商的 CCS 配置模型。两组分别滚动、共用搜索框，列表利用整列空间；模型行至少 44px，来源行至少 40px，触控时至少 44px。

CCS 的 Codex `modelCatalog`、默认模型和 Claude 环境映射都保留显式配置标记。映射名称与实际模型 ID 同时显示；即使与官方模型 ID 相同，也在下方保留供应商条目。修复同一模型同时设有默认值和命名映射时丢失映射名称的问题。

选择映射名称提交实际 ID，搜索完整名称后按回车不会误把名称当作自定义 ID。切换供应商只更新其配置目录；未配置模型时有明确提示，也可手动输入模型。当前自定义模型不再被错误归入官方目录，账号与模型仍可自由组合。

本机只读检查确认，14 个 Codex 来源中有 13 个配置了模型，合计 17 条；18 个 Claude 来源中有 14 个配置了模型，合计 22 条。这里按供应商累计、不跨供应商去重；未复制数据库、凭据或私人配置，读取前后原数据库字节一致。

## 没做完什么

独立 App 打包尚未完成。沙箱外运行的自动权限审核连续两次超时，命令没有启动；沙箱内替代尝试在标准终端宿主自检报 `listen EPERM`，无法创建本机 socket。已请求继续打包与包内验收，未跳过终端自检，也未把半成品替换到安装目录。

## 证据

针对 CCS 解析、凭据隔离、跨来源模型路由的 2 个测试文件、3 项测试通过。最终 `npm run verify` 在允许本机 socket 的环境用时 202.040 秒，四工程类型、导入边界和 289 个测试文件／1,568 项测试全部通过；每个测试进程的硬超时为 60 秒。

- [完整回归回执](assets/2026-11-29-ccs-model-groups/verification/full-verify-final.result.json)与[各批结果](assets/2026-11-29-ccs-model-groups/verification/migration-final/result.json)。
- [定向测试](assets/2026-11-29-ccs-model-groups/verification/target-tests.txt)与[本机 CCS 脱敏检查](assets/2026-11-29-ccs-model-groups/local-read-result.json)。
- [隐藏窗口验收](assets/2026-11-29-ccs-model-groups/app-final/result.json)，用时 14.438 秒；[源码差异](assets/2026-11-29-ccs-model-groups/source-changes.diff)及[文件哈希](assets/2026-11-29-ccs-model-groups/source-changes.json)。

独立临时 Git 索引的增量门禁，42 类中 34 类通过。本轮格式、lint、四工程类型、单测、代码质量、设计系统和导入边界全部通过；余下 8 类为已有同步 I/O／SQLite、轮询、本地化和其他 React 组件问题，没有修改基线或跳过检查。真实 Git 索引保持不变。

- [门禁完整输出](assets/2026-11-29-ccs-model-groups/scoped-gate-output.txt)与[索引回执](assets/2026-11-29-ccs-model-groups/scoped-gate-result.json)。
- 相同类别的既有失败见[此前主题统一门禁](assets/2026-11-29-code-theme-unification/scoped-gate-output.txt)。

最终桌面生产构建用时 23.207 秒，Web 资源投影用时 3.384 秒。标准打包在终端宿主自检受限失败，具体回执保留；候选目录只是本机中间产物，不作为完成证据。

- [桌面构建](assets/2026-11-29-ccs-model-groups/verification/desktop-build-reviewed.result.json)、[Web 构建](assets/2026-11-29-ccs-model-groups/verification/web-build-final.result.json)。
- [打包阻塞回执](assets/2026-11-29-ccs-model-groups/verification/package-build-sandbox.txt)。

以下截图来自真实隐藏 Electron，使用合成 CCS 配置与脚本 CLI。验收检查了实际 IPC、CLI 启动模型与供应商、journal 保存、思考等级、重载草稿、刷新 CCS、独立滚动及深浅色；没有向真实付费模型发送请求，不能据此承诺供应商支持目录中的每个模型。测试窗口始终隐藏，观察到的本次进程与临时资料已清理。

![浅色：官方模型与所选供应商的 CCS 模型](assets/2026-11-29-ccs-model-groups/app-final/01-codex-groups-light.png)

![Claude 环境映射保留名称和实际 ID](assets/2026-11-29-ccs-model-groups/app-final/04-claude-mappings.png)

深色和较小窗口也已检查，分别使用 1440×900 与 760×620 的固定窗口尺寸。[深色截图](assets/2026-11-29-ccs-model-groups/app-final/02-codex-groups-dark.png) · [较小窗口截图](assets/2026-11-29-ccs-model-groups/app-final/03-compact-menu.png)

## 怎么自己复核

在本仓库使用已安装的 Node 24、pnpm 12.18.0 和依赖。隐藏验收需要允许本机 socket，使用独立临时资料，不会修改真实 CCS 或会话。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
npm run verify
pnpm exec tsx docs/reports/assets/2026-11-29-ccs-model-groups/verify-model-groups.mts out /private/tmp/dravion-ccs-model-review
```

在更新后的 App 中打开模型菜单，先选客户端，再选 API 供应商。上方应显示该客户端目录，下方显示该供应商的 CCS 模型；输入映射名称，选择后再打开菜单，应保留实际模型及来源。

## 参考

需求与来源可由下列文档追溯。本轮保留原分支及已有修改，没有提交、推送或改变用户暂存区。

- [R97 需求](../requirements.md#r97-ccs-model-groups-20261129)、[OT 完成记录](../milestones/OT-desktop.md#ccs-model-groups-20261129)、[来源登记](../source-provenance.md#ccs-model-groups-20261129)。
- [决策 ADR-078](../decisions.md)、[本轮索引与源码完整性](assets/2026-11-29-ccs-model-groups/source-integrity.json)。
- 源码主要位于 `src/main/cc-switch/cc-switch-settings.ts` 和 `src/renderer/src/components/native-chat/session/options/controls/NativeChatModelRoutePicker.tsx`，完整涉及文件见哈希清单。
