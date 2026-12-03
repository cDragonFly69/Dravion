# 历史会话右键菜单与筛选

日期：2026-11-25。范围：U 阶段，细化 R29／R65／R66／R82／R96。

## 一句话结论

历史会话已支持选中后右键操作、时间筛选和置顶，正式客户端已安装更新。功能与包内全链路验收通过，原有会话数据完整保留。

## 做完了什么

在任意历史会话行右键，或点击行尾“更多”，可以重命名、置顶／取消置顶、复制会话 ID／名称、归档／恢复。键盘支持 Shift+F10、方向键和 Escape，菜单会适应窗口边缘；总助手和普通员工共用这套入口。重命名输入框保留原生文本右键，中文输入确认不会误触保存。

搜索支持名称及实际会话 ID，范围可选未归档、仅置顶、未读、已归档和全部。“时间与排序”提供今天、最近 7 天、最近 30 天、自定义起止日期，以及最近或最早活动优先。时间按本地自然日计算，结束日期包含整天；置顶只在符合筛选的结果里排前。关闭列表或刷新后，筛选恢复默认。

名称、置顶和归档沿用工作区保存，完整重启后仍会恢复。归档保留消息、会话归属和当前聊天，正在排队、执行或等待处理的工作会阻止归档；保存失败显示错误，保留原记录和重命名草稿。没有增加永久删除、分享或新窗口入口。

## 没做完什么

安装后的正式窗口只读观察被 Mac 锁屏阻挡，电脑控制工具要求手动解锁后继续。安装器已核对正式应用版本、签名、启动和数据，下面的截图来自同一签名包的隔离窗口；未将它们当作真实账号页面验收。解锁 Mac 后可按复核步骤检查正式历史列表。

## 证据

最终专项为宿主 331 项、界面 658 项通过，类型检查通过。覆盖真实认证 HTTP、SQLite 保存、完整重启恢复、归属校验、运行／排队时拒绝归档及写入失败回滚；界面验证选中后右键、键盘、总助手、剪贴板失败、筛选、草稿与重命名输入。见[专项回执](assets/2026-11-25-conversation-management/final-targeted/verification.json)。

`npm run verify` 在 33.695 秒完成，148 个文件／1,928 项测试通过，1 个文件／1 项跳过；边界、许可、类型和架构检查通过。见[整仓回执](assets/2026-11-25-conversation-management/repository/verification.json)与[原始日志](assets/2026-11-25-conversation-management/repository/repository-validation.txt)。后端测试进程组均保留 60 秒硬超时。

同一签名包四组 Electron 验收全部通过：会话管理 30.701 秒、工作区 16.737 秒、输入控件 13.816 秒、长任务 19.888 秒。覆盖右键、系统剪贴板、置顶、重命名、归档与恢复、筛选排序，以及浅色、深色、窄窗菜单命中和边界。见[四组验收回执](assets/2026-11-25-conversation-management/package-gates.json)和[会话窗口完整结果](assets/2026-11-25-conversation-management/packaged-conversations/result.json)。

测试使用隔离工作区，没有调用真实模型；结束后恢复原剪贴板，消息、归属和草稿保持一致。以下截图为隔离样例，[菜单几何与交互断言](assets/2026-11-25-conversation-management/packaged-conversations/conversation-management.json)同时保留，不仅凭截图判断通过。

![浅色会话右键菜单](assets/2026-11-25-conversation-management/packaged-conversations/conversation-menu-light.png)

![时间与排序筛选](assets/2026-11-25-conversation-management/packaged-conversations/conversation-filters.png)

![深色窄窗口菜单](assets/2026-11-25-conversation-management/packaged-conversations/conversation-menu-narrow.png)

正式客户端从 `20261125173906` 更新到 `0.1.0 / 20261125181031`，严格签名和 4,259 个构建输入一致性检查通过。安装前后 386 条消息、173 项分工、配置、知识与附件摘要一致，数据库检查通过；见[构建回执](assets/2026-11-25-conversation-management/package/build.json)和[安装回执](assets/2026-11-25-conversation-management/installation.json)。旧版保存在废纸篓的本轮目录，候选额外副本已移除。

本轮相对上一正式版本只涉及 13 个会话实现及验证文件，[源码差异清单](assets/2026-11-25-conversation-management/source-changes.json)保留摘要。隔离窗口、临时目录、调试端口和子进程的[清理核对](assets/2026-11-25-conversation-management/cleanup-verification.json)，以及签名、运行状态、源码与文档链接的[交付复核](assets/2026-11-25-conversation-management/delivery-review.json)均单独留证；[正式窗口限制](assets/2026-11-25-conversation-management/installed-observation.json)明确记录锁屏状态。

## 用户怎么自己复核

打开 Bot 或员工聊天的“历史会话”，先左键选择，再右键同一行，点击“复制会话 ID”。在临时文本中粘贴即可核对；行尾“更多”和 Shift+F10 也能打开相同菜单。

选择“置顶”，确认该会话排到匹配结果前面；展开“时间与排序”选择时间范围。归档后从“已归档”切换查看，右键“取消归档”即可恢复。重启应用后检查名称、置顶和归档状态；筛选本身不持久化。

开发环境需已安装仓库依赖，使用一个尚不存在的证据目录运行专项。窗口验收需要 macOS 图形会话和正式安装包，使用全新隔离工作区。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 scripts/verify-dsh-desktop.py --suite workspace-conversations --evidence-dir /tmp/dravion-conversation-check
python3 docs/reports/assets/2026-11-25-conversation-management/verify-window.py --root "$PWD" --output /tmp/dravion-conversation-window --app /Applications/Dravion.app
```

## 参考

需求见[历史会话管理](../requirements.md#conversation-management-20261125)，实现见[会话列表](../../apps/desktop-client/renderer/EmployeeConversations.tsx)、[操作菜单](../../apps/desktop-client/renderer/ConversationActions.tsx)与[筛选逻辑](../../apps/desktop-client/renderer/conversation-list-filter.ts)。[源码复用登记](../source-provenance.md)记录既有 OpenMausBot 菜单、定位、时间和剪贴板工具，没有新增依赖或修改第三方源码。

存储边界见[架构说明](../architecture.md)和[ADR 会话视图细化](../decisions.md)，[阶段完成记录](../milestones/U-universal-desktop.md#conversation-management-20261125)保留命令与摘要。本轮保留当前分支和全部既有改动，没有提交或推送。
