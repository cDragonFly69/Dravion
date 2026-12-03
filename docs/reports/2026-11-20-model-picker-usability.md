# 模型选择弹窗修复

模型列表遮挡和搜索回车无效已修复，浅深色与小窗口可以选中、应用并恢复模型；新版 App 已安装并重新打开，原有数据完整保留。

## 做完了什么

完整选择器原来沿用简单菜单的 480 像素高度上限。用量、连接、搜索及底部操作区一起出现时，模型列表只剩 98 像素，展开供应商后很难看到模型行。

现在根据窗口可用高度安排弹窗，在同一 1440×960 场景下列表增至 304 像素；900×640 窗口保留 187 像素。确认区独立固定，长目录可以连续滚动。展开供应商、重新打开及窗口缩放后，当前模型会完整露出；极矮空间允许上方控件区域滚动，不把列表挤成零高度。

搜索框的回车处理原来读取另一层未更新的搜索状态，现在读取实际输入框。回车先选中匹配项，再由“应用选择”保存；Escape 先清搜索，再关闭菜单。底部区分“当前使用”和“待应用”。连接下拉、模型和原生思考等级可以一起保存，旧的不支持等级仍要求明确选择，不自动替换。

实现沿用已有选择器、位置算法、权限与宿主命令。未改变 CCS 全局供应商、员工官方头像、消息或正在执行的调用。

## 交付范围

本轮没有调用真实模型，用量和模型目录均为合成验收数据。真实执行器的账号权限及截图中先前的 403 拒绝不由界面修复解决；Windows、Linux 实机不在此次验收范围。

Mac 签名包已安装并重新打开，构建号为 `20261120172606`，仍为 Apple Development 签名、未新增公证声明。安装前后 314 条消息、136 条任务分工及配置、知识库、产物指纹一致。原有迁移备份与用户数据保留。

安装后的独立核对发现共享工作区另有五个宿主／翻译文件继续变化，这些后续改动未进入本次安装包。本轮八个关键实现与验收文件仍匹配已验收构建；具体路径和摘要记录在独立复核文件中，没有覆盖其他工作。

## 证据

同一 Electron 隔离场景对比证明列表空间变化，不能用截图中的示例额度或模型名称推断真实账号能力。开发验收覆盖旧宿主和当前 Workspace 宿主，两条路径都能保存及重载模型。

| 验证 | 结果与证据 |
| --- | --- |
| 旧安装包复现 | [列表 98 像素的几何记录](assets/2026-11-20-model-picker-usability/gui-before/model-picker-geometry.json)，触发最小可用高度断言，属于预期失败 |
| 交互回归 | [74 项通过](assets/2026-11-20-model-picker-usability/interaction-final.log)，包括新搜索回车、Escape 和不可用模型用例及原选择器回归 |
| 来源与等级边界 | [7 项通过](assets/2026-11-20-model-picker-usability/source-tests-final.log)，覆盖同名模型的供应商隔离、等级兼容、私人历史和不可用目录 |
| 类型检查 | [桌面通过](assets/2026-11-20-model-picker-usability/typecheck-final.log) |
| 项目验证 | [npm run verify](assets/2026-11-20-model-picker-usability/verify.log)：1,477 项通过、10 项跳过，21.484 秒；60 秒进程组硬超时内完成 |
| 实际窗口 | [Workspace 隔离验收](assets/2026-11-20-model-picker-usability/gui-workspace/result.json)，滚轮到最后一项、鼠标点击、回车、显式应用、持久化、连接下拉、浅深色和小窗口均通过 |
| 最终包模型选择 | [签名包内验收](assets/2026-11-20-model-picker-usability/gui-packaged/result.json)，Workspace 权威、列表 304／187 像素、确认按钮点击命中均通过 |
| 最终包输入框回归 | [原输入框验收](assets/2026-11-20-model-picker-usability/composer-packaged-current/result.json)，供应商隔离、等级兼容、Pi 保存、长草稿、附件与减少动态通过 |
| 构建安装 | [构建记录](assets/2026-11-20-model-picker-usability/package/build.json)确认 4,050 个源码输入在构建期间一致且严格签名通过；[安装记录](assets/2026-11-20-model-picker-usability/package/install.json)确认包身份一致、数据保留、应用与宿主运行 |
| 清理与复核 | [旧 App 删除](assets/2026-11-20-model-picker-usability/cleanup/old-apps.json)、[构建产物清理](assets/2026-11-20-model-picker-usability/cleanup/build-artifacts.json)、[安装后独立复核](assets/2026-11-20-model-picker-usability/installed-verification.json) |

原输入框回归首次因旧脚本只匹配“不存在”而失败；Workspace 实际返回“没有可验证的模型目录”，无效保存已被拒绝。已按实际宿主分别断言，最终包复跑通过。构建后只修改这一条验收断言，[精确差异及摘要](assets/2026-11-20-model-picker-usability/package/accepted-post-build-changes.json)可复核；该脚本未打入 App，所有运行时代码及包字节保持原签名候选一致。

被替换旧 App 与新版额外副本已删除，固定清单内 30 项构建产物共约 2.36 GB 已清理。七次验收的窗口正常退出，调试端口全部关闭，临时目录全部删除；源码、依赖、迁移备份和用户数据保留。

旧版在相同合成目录中只露出少量模型内容。

![旧版模型列表](assets/2026-11-20-model-picker-usability/gui-before/model-picker-light-expanded.png)

新版常规窗口有足够列表空间，底部确认区保持可见。

![新版模型列表](assets/2026-11-20-model-picker-usability/gui-packaged/model-picker-light-expanded.png)

小窗口会将已选模型滚动到可见区域，保留思考等级和确认按钮。

![小窗口深色模型选择](assets/2026-11-20-model-picker-usability/gui-packaged/model-picker-small-dark.png)

## 自己复核

打开输入框右下角的模型按钮，展开供应商或输入模型名。点击模型后底部显示“待应用”，选择支持的思考等级并点击“应用选择”；重新打开仍应看到该模型。搜索时按回车选中结果，按一次 Escape 清搜索，再按一次关闭。

维护者可从仓库根目录执行以下命令。需要本机已安装 Dravion、Node 依赖及开发工具；验收使用临时数据，结束自动关闭本次窗口并删除夹具，不修改日常工作区。

```sh
npm run build -w @dravion/desktop-client
DRAVION_WORKSPACE_FIXTURE=1 \
DRAVION_NATIVE_HOST='/Applications/Dravion.app/Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost' \
node apps/desktop-client/scripts/smoke-electron.mjs --model-picker
```

## 参考

需求归于 R67／R82／R88／R89，阶段记录见 [U 统一桌面客户端](../milestones/U-universal-desktop.md)。主要实现位于 [SourceModelMenu](../../apps/desktop-client/renderer/SourceModelMenu.tsx)、[模型菜单样式](../../apps/desktop-client/renderer/model-sources.css)、[原 ModelPicker](../../third_party/openmausbot-ui/src/components/ModelPicker.tsx) 与 [共享键盘处理](../../third_party/openmausbot-ui/src/components/model-menu-keys.ts)。固定源码来源及修改摘要分别保留在原始清单和 patch 清单中。
