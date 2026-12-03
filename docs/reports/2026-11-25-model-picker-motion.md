# 模型选择响应与动画修复

日期：2026-11-25。范围：R29／R67／R82／R88／R96。

## 1. 结论

修复已安装，模型菜单已有选项可以立即使用，后台刷新不会锁住选择。正式包内已验证慢请求下保存、刷新失败后继续选择和重载恢复，原思考状态条保持。

## 2. 做完了什么

**已有模型立即可选。** 原菜单把目录刷新状态同时用于禁用所有模型、供应商和思考等级，导致看得到却点不了。现在继续展示已有目录，刷新只更新元数据；实际选择仍经过宿主的模型允许范围、供应商与等级校验，不自动降档或绕过权限。

**重开菜单不反复读取。** 取消打开菜单时额外读取全部连接的操作，使用原有实时投影。自动原生／供应商目录请求按连接与供应商限制为短期一次，30 秒内重开不会重复发起；手动刷新可立即重试，失败保留明确原因。

**切换有连续过渡。** 弹层打开为 140 毫秒，卡片和列表之间为 160 毫秒高度与淡入过渡，可从当前显示高度反向操作。原粗蓝色轨道、白色滑块与居中模型信息保持；减少动态效果时关闭这些动画。

## 3. 证据

测试使用隔离工作区与真实 Electron 窗口。供应商目录由本地接口夹具提供，不发送在线模型推理请求；选择通过真实宿主保存，重载后读取持久化结果。

| 验证 | 结果 |
| --- | --- |
| 修复前复现 | 3 项失败：刷新期间禁用已有选择、重开重复读取、慢刷新无法选择；[记录](assets/2026-11-25-model-picker-motion/tests-before.json) |
| 定向测试 | 5 文件、125 项通过；包含不可用模型仍拒绝选择；[记录](assets/2026-11-25-model-picker-motion/tests-final.json) |
| 类型与构建 | 类型检查 2.018 秒、构建 18.396 秒通过；[记录](assets/2026-11-25-model-picker-motion/build-motion/verification.json) |
| 整仓验证 | `npm run verify` 37.016 秒通过，1,964 项通过、1 项跳过；[记录](assets/2026-11-25-model-picker-motion/repository/verification.json) |
| 实际窗口 | 原单入口、等级、供应商、浅深色、窄窗、草稿与附件检查通过；[结果](assets/2026-11-25-model-picker-motion/window-motion/result.json) |
| 慢请求与动画 | 首次显示／模型列表／返回分别 5.5／6.0／6.4 毫秒；帧间隔 P95 为 9.0～9.2 毫秒，未记录 50 毫秒以上长任务；[采样](assets/2026-11-25-model-picker-motion/window-motion/model-menu-motion.json) |
| 清理 | 验收进程正常退出，调试窗口与隔离数据已删除；[记录](assets/2026-11-25-model-picker-motion/window-motion/fixture-cleanup.json) |
| 正式包内控件 | 全部 9 组功能、错误与清理检查通过；[结果](assets/2026-11-25-model-picker-motion/packaged/result.json) |
| 正式包内性能 | 首次显示／模型列表／返回为 4.5／3.8／4.6 毫秒，P95 帧间隔 7.4～7.7 毫秒，正反各 21 个高度；[采样](assets/2026-11-25-model-picker-motion/packaged/model-menu-motion.json) |

以上时间来自本机该次隔离测量，不代表所有设备的性能保证。慢目录测试在接口响应尚未释放时切换到另一模型并核验宿主已保存，随后返回 503，已选模型保持；失败后再次切换和手动刷新恢复均通过。DSH 模型也实际保存并重载核对，原全局 CCS 供应商未修改。

![深色模型列表](assets/2026-11-25-model-picker-motion/packaged/model-list-dark-popover.png)

![浅色设置卡](assets/2026-11-25-model-picker-motion/packaged/model-settings-light-popover.png)

首轮检查发现页面淡入已生效但高度被原 flex 规则固定，随后修正并增加连续高度帧断言；最终正反切换均采到 18 个不同高度。中途动画取消产生的 AbortError 也已明确处理，最终单测与窗口均无未处理异常。原失败及初验记录保留。

额外运行旧 `--model-picker` 脚本时，它仍查找此前撤销的三列菜单与独立等级按钮，在等候 `.dv-source-groups` 时超时；该旧套件没有通过。本轮使用已适配单入口的 `--composer-controls` 完成上述实际保存、目录失败、原生等级和布局验收，没有把旧套件计入成功。失败窗口同样已[清理](assets/2026-11-25-model-picker-motion/packaged-sources/fixture-cleanup.json)。

## 4. 打包与安装

检测到文件预览任务同时打包后，停止本轮重复构建，复用其验证包。[中止记录](assets/2026-11-25-model-picker-motion/package/interrupted.json)保留。两轮构建开始时的 4,295 个输入完全相同，组合摘要均为 `2734384ebe75fcd55720fee2fb2b7e1126b497c647f6704326fc1020bb5ee876`。

版本 `0.1.0 / 20261125231004` 构建 139.964 秒，构建前后输入稳定、严格签名通过，见[构建回执](assets/2026-11-25-code-file-preview/package/build.json)。本轮复制同一签名包到独立测试位置，核对 ASAR 与原生宿主后完成控件验收；预览任务安装后再次核验正式应用逐字节匹配，390 条消息、175 项分工和配置、知识、附件摘要保持。

实际安装版 ASAR 为 `b80cc64185b73f46d0c8592ffcc017feab264524bb71c471b9336bea48f5e918`，原生宿主为 `6fd5eec38097b89cf230c8d2997be5731f87541beafd8ee8dac1a0c7ae7b8d8a`。安装回执为 passed／verified，测试副本已清除，见[交付核验](assets/2026-11-25-model-picker-motion/delivery.json)及[安装记录](assets/2026-11-25-code-file-preview/installation.json)。

## 5. 怎么自己复核

在 macOS 仓库根目录、Node 与仓库依赖已安装时运行。窗口脚本创建自己的工作区、元数据接口和测试窗口，结束后自行清理。

```sh
node node_modules/vitest/vitest.mjs run --config apps/desktop-client/renderer/model-access.vitest.config.ts
DRAVION_WORKSPACE_FIXTURE=1 \
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' \
DRAVION_SMOKE_OUTPUT='/private/tmp/dravion-model-menu-review' \
node apps/desktop-client/scripts/smoke-electron.mjs --composer-controls
```

## 6. 参考

实现复用原模型菜单、目录投影和保存队列，没有增加执行路径或依赖。来源、需求和里程碑均有对应记录。

- [需求](../requirements.md#model-picker-motion-20261125)、[U 阶段](../milestones/U-universal-desktop.md#model-picker-motion-20261125)、[来源登记](../source-provenance.md)。
- [菜单](../../apps/desktop-client/renderer/SourceModelMenu.tsx)、[样式](../../apps/desktop-client/renderer/model-sources.css)、[入口](../../third_party/openmausbot-ui/src/components/ModelPicker.tsx)。
- [实际窗口验收脚本](../../apps/desktop-client/scripts/smoke-model-menu-motion.mjs)。

保留共享工作区已有改动，未提交或推送。图标仍处于用户选择预览的阶段，本轮没有替换正式图标。
