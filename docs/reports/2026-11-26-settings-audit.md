# 设置功能排查与修复

设置里的失效保存、无效入口和通知列表已完成源码修复，并通过专项测试与真实桌面窗口验收。完整修复已包含在正式安装版本 `20261126141101` 中；后续统一构建与安装解决了早期签名打包受阻的问题。

## 做完了什么

逐项检查了通用、账号与用量、连接与扩展、翻译、网络、运行与权限、数据与维护七类设置。旧版实际展开时会请求不存在的密码库、备份接口；现在这些区域说明当前能力，已支持功能直接进入真实页面。

| 范围 | 修复后的行为 |
| --- | --- |
| 资料 | 姓名、邮箱串行保存，快速修改不会被旧响应覆盖；失败保留草稿并可重试。背景资料进入后续调用，清空或修改后不复用旧上下文。 |
| 外观与输入 | 字体、聊天宽度、发送按键、后续消息行为及通知偏好保存到宿主；重启、随机端口变化及网页缓存清除后恢复。清除上游界面迁移与局部 CSS 的覆盖。 |
| 通知 | 从真实完成、失败、待回答与审批记录生成列表；执行中、协作子步骤、首次启动及旧事件不误报。已读复用收件箱存储；右上角工具栏不再遮挡已读按钮。 |
| 调度与知识 | 全局知识开关和预算实际生效，员工覆盖保留；关闭或改预算后新会话不复用旧上下文。未有执行消费者的设置不再显示无效表单。 |
| 功能入口 | 账号、模型连接、生图、浏览器、插件和新员工指向已有功能；快捷键、新手引导关闭设置后展示。 |

偏好保存中、保存失败及重试均有反馈。工具调用显示开关进入真实配置；宿主拒绝未知字段并在写入前校验，避免部分配置意外落盘。资料姓名和邮箱不作为模型背景发送。

## 当前边界

当前没有桌面内完整备份恢复、其他应用历史迁移、网页密码库／1Password、全局新员工模板、独立决策模型、全局主备生图服务、侧栏自定义背景及旧版工具布局。这些位置已移除无法工作的控件并写明边界；不能把本次入口修复理解为实现了这些系统。

验收使用隔离工作区与合成执行器，没有登录真实服务、修改实际账号或调用付费模型。系统通知弹窗、开机启动及真实外部服务可用性不由本轮夹具证明；通知列表和权限反馈、翻译配置与网络保存分别有界面与自动测试证据。

## 证据

证据均保存在仓内。旧版盘点的有效记录是 [before-r2](assets/2026-11-26-settings-audit/before-r2/inventory.json)，更早的空盘点不计为验收。

设置专项共 633 项通过：宿主 309 项、知识与工作区 85 项、界面 184 项、侧栏与通知区域 55 项，桌面类型检查通过。各组测试文件不重叠，每个测试进程硬超时 60 秒；原始命令见[验证回执](assets/2026-11-26-settings-audit/verification-panels/verification.json)。最后的通知区域修改后，[生产构建](assets/2026-11-26-settings-audit/build-panels.txt)也已通过。

原有[设置整合窗口回归](assets/2026-11-26-settings-audit/consolidation/result.json)通过，覆盖翻译模型目录、保存与恢复、代理失败后草稿保留、八个旧入口、聊天草稿、账号及插件页面、浅深色与紧凑布局。整库[分组验证](assets/2026-11-26-settings-audit/repository/verification.json)包含边界、许可、架构、类型检查和 2,055 项测试，1 项既有跳过，每个测试进程硬超时 60 秒。该轮早于最后的通知工具栏避让修改；后续修改由上述 633 项专项、类型检查、构建和最终窗口回归覆盖。

最终[真实窗口结果](assets/2026-11-26-settings-audit/window-delivery/result.json)全部通过。七类设置共盘点 164 个可见控件条目，包含重复导航，不等于 164 个独立功能。[交互记录](assets/2026-11-26-settings-audit/window-delivery/interactions.json)覆盖姓名、邮箱、背景资料、照片上传与移除、偏好失败后重试、清除网页缓存后恢复，以及通知生成和实际鼠标点击“全部标为已读”；未使用强制点击。浅色 900×700 与深色 1440 窗口没有横向溢出，未出现渲染异常。

真实窗口发现并复现了聊天宽度覆盖、恢复后被旧迁移清空及通知按钮遮挡，失败记录保留于 window-r1、window-r2、window-verified。自动操作的标题定位与快捷键弹窗就绪等待问题也记录为测试失败，不算产品功能通过。

![窄窗口浅色设置](assets/2026-11-26-settings-audit/window-delivery/settings-narrow-light.png)

![通知列表与已读入口](assets/2026-11-26-settings-audit/window-delivery/settings-notifications.png)

## 打包与安装状态

早期两次申请在沙箱外签名打包均收到自动权限审批超时，命令没有执行；这不代表审批认为操作危险。随后在普通沙箱中尝试，首次失败于用户目录的编译缓存不可写。将缓存移到项目可写目录后，仍在 `sandbox-exec: sandbox_apply: Operation not permitted` 处失败，未关闭或绕过安全限制。

两轮失败构建的[原始日志](assets/2026-11-26-settings-audit/package/package.log)与[项目内缓存重试日志](assets/2026-11-26-settings-audit/package-local-cache/package.log)均保留；这些早期尝试没有生成可安装候选。随后共享工作区已完成统一构建，正式应用现为 `20261126141101`，不再是早期中间版本。

统一[构建回执](assets/2026-11-26-conversation-tab-actions/package-final/build.json)记录 4,380 个输入构建前后一致、严格签名通过；[安装回执](assets/2026-11-26-conversation-tab-actions/installation.json)确认消息、分工、配置、知识与附件摘要保持一致，旧版已备份。[Fast 交付核对](assets/2026-11-26-claude-fast-mode/installation-resolution.json)再次确认完整工作区源码与正式包构建清单一致，包含此前并行的设置滚动修复。

本次统一交付的包内专项覆盖模型布局、Fast 和会话标签；没有重新运行全部设置专项，设置功能证据仍以上述 633 项测试和完整设置窗口验收为准。最终整仓[2,073 项回归](assets/2026-11-26-claude-fast-mode/repository-final/verification.json)及类型检查已通过。

最终窗口正常退出，退出码为 0，测试工作区已删除。早期 window-r1 曾超时后被清理，其失败记录保留；本次没有据后续正常退出宣称修复了退出超时根因。该轮窗口清理及当时安装状态见[早期交付复核](assets/2026-11-26-settings-audit/delivery-review.json)，当前安装状态以上述统一安装回执为准。

## 自行复核

在已安装依赖和 Electron 的 macOS 开发环境中，从仓库根目录运行以下命令。回归使用临时工作区，结束后自动关闭进程并删除测试数据；系统需允许回环监听和桌面窗口启动。

```sh
python3 scripts/verify-dsh-desktop.py --suite settings-audit --evidence-dir /private/tmp/dravion-settings-check
npm run build -w @dravion/desktop-client
DRAVION_SMOKE_OUTPUT=/private/tmp/dravion-settings-window node apps/desktop-client/scripts/smoke-window-lifecycle.mjs --settings-audit
```

## 参考

本轮细化 R29、R53、R65、R82、R96；来源与许可延续原 OpenMausBot 导入记录，没有新增第三方依赖。主要实现位于 apps/desktop-client 的宿主、共享 schema 与渲染层，供应商源码修改单独登记补丁摘要。

关联入口为[需求](../requirements.md)、[通用桌面完成记录](../milestones/U-universal-desktop.md)、[源码来源](../source-provenance.md)。
