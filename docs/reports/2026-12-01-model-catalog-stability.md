# 模型菜单固定尺寸与持久缓存

日期：2026-12-01。范围：R97 官方型号目录及聊天、Code 模型菜单。

## 结论

缓存修复已完成代码验证和构建，最新修复尚未安装。源码中的菜单现在先恢复本机已保存目录；首次没有有效缓存时使用经官方来源核验的初始目录，后台检查失败保留列表。

## 做完了什么

聊天和 Code 的模型菜单固定为 416 × 392 CSS 像素。搜索、少量型号、空态和错误不再改变外框，长列表在内部滚动，小窗口受视口限制。运行中不能切换来源的提示只显示一次。

每个品牌共用一份磁盘目录和一份渲染状态。启动时通过只读缓存 IPC 恢复完成后才显示界面；重开菜单、切换品牌和 Code 复用已有结果。每 24 小时在使用时检查官方更新，支持条件请求的来源返回 304 时保留现有列表；失败保留型号并退避 1 小时，主动刷新可立即重试。

实际安装反馈揭示了此前漏掉的情况：OpenAI 缓存只有 `network` 错误，型号数量为 0。此前没有可恢复的成功目录，界面仍等待首次下载。现在由同一生产解析器生成九个品牌的官方初始数据，包含来源和抓取时间，首次或空缓存时立即写盘；已有有效本机目录始终优先，安装包不会覆盖它。

初始目录共 84 个型号，涵盖 OpenAI、Claude、xAI、Gemini、DeepSeek、智谱、Kimi、MiniMax 和 Qwen。它们是官方公开声明的目录范围，不代表某个账号或中转供应商的授权范围。选择和调用来源继续独立，不需要供应商提供 `/models`。

## 限制

最新修复的签名、安装和完整应用重启验收尚未完成。签名打包的自动审批两次超时，沙箱内尝试则报 `No unique stable macOS signing identity`，不能访问已固定的本机签名身份；没有改用临时签名绕过限制。已向用户请求明确确认，收到后继续打包、断网两次重启、安装及旧版本清理。

Mistral 尚未核实存在完整、无凭据的官方公开目录，保持未接入说明和手工输入；未把 Vibe 客户端的两个默认型号冒充完整列表。此次没有发送付费推理请求。

仓库增量门禁 42 项中 25 项通过，17 项仍失败，包括已有更新器三处类型错误、迁移 ratchet、本地化、RPC 生成目录及测试 runner 登记。本轮格式、lint、changed-code quality、定向测试及导入边界通过；没有将整体门禁标为通过，也没有修改真实 Git 索引。

实际配置的原始网络失败只保留了 `network` 分类，无法从旧缓存还原底层原因。本轮保留异常 cause 供后续诊断；不绕过用户的网络设置。目录恢复不再依赖这次请求成功。

## 证据

定向测试 4 个文件共 11 项通过，覆盖磁盘往返、重启恢复、空失败缓存迁移、并发去重、304、同内容不替换、新型号更新、失败保留、损坏缓存、路径越界与请求头注入。完整桌面、Web 和移动端构建通过，耗时 48.1 秒。

- [测试回执](assets/2026-12-01-model-catalog-stability/verification/catalog-persistence-tests.result.json) 与 [测试输出](assets/2026-12-01-model-catalog-stability/verification/catalog-persistence-tests.txt)
- [构建回执](assets/2026-12-01-model-catalog-stability/verification/persistence-release-build.result.json)
- [沙箱内签名失败回执](assets/2026-12-01-model-catalog-stability/verification/persistence-sandbox-package.result.json)
- [门禁回执](assets/2026-12-01-model-catalog-stability/scoped-gate-result.json) 与 [失败详情](assets/2026-12-01-model-catalog-stability/scoped-gate-output.txt)
- [实际旧缓存的安全摘要](assets/2026-12-01-model-catalog-stability/installed-cache-before.json) 与 [官方来源及响应摘要](assets/2026-12-01-model-catalog-stability/bundled-official-sources.json)
- [固定尺寸与交互验证](assets/2026-12-01-model-catalog-stability/ui-verification.json) 与 [本轮差异](assets/2026-12-01-model-catalog-stability/changes.patch)

以下是隔离夹具的渲染截图，证明固定布局和后台检查期间已有列表可用；它不证明真实账号支持列表中的全部型号。

![后台检查保留列表](assets/2026-12-01-model-catalog-stability/background-pending.png)

## 自己复核

使用仓库固定的 Node 24 与 pnpm 12.18.0。在仓库根执行下面命令可重跑持久化和并发不变量；单个测试进程硬超时 60 秒。

```sh
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
python3 docs/reports/assets/2026-12-01-model-catalog-stability/run-check.py \
  --name catalog-persistence-tests --timeout 60 -- \
  pnpm test src/main/cc-switch/cc-switch-official-catalog-cache.test.ts \
  src/renderer/src/hooks/official-model-catalog-store.test.ts \
  src/main/cc-switch/cc-switch-brand-catalogs.test.ts \
  src/main/cc-switch/cc-switch-official-public-catalog.test.ts --maxWorkers=2
```

## 参考

实施记录见 [OT 阶段](../milestones/OT-desktop.md)，需求见 [R97 型号目录补充](../requirements.md)，外部数据来源见 [来源登记](../source-provenance.md)。主实现位于 `src/main/cc-switch/cc-switch-official-catalog-cache.ts`、`src/renderer/src/hooks/official-model-catalog-store.ts` 和 `src/renderer/src/main.tsx`。

保留原工作分支和已有改动，本轮未提交、推送或创建工作树。临时打包目录随本机构建清理，报告中的回执和截图均位于仓库证据目录。
