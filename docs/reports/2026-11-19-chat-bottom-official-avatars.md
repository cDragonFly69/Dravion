# 底部可见范围修复与官方员工头像

日期：2026-11-19。范围：R82、桌面客户端 D 阶段。

## 结论

已安装并启动新版。窗口移到屏幕下沿时会自动保持在可用区域内，员工默认已恢复对应厂商的官方头像。聊天记录和员工配置保持一致。

## 做完了什么

窗口创建、恢复、移动、调整大小以及显示器变化时，按当前屏幕扣除菜单栏和 Dock 后的区域限制位置与大小。保留可见的用户窗口尺寸；最大化和全屏继续由系统管理。旧版本可稳定复现窗口底部移出可用区域 120 像素，新版本在相同操作后回到屏幕内。

员工默认使用已有 Claude Code Clawd、OpenAI Blossom、DeepSeek 和 WorkBuddy 官方图标。未自定义的旧员工同步使用新默认；空的图片或裁剪元数据不会误判为自定义。上传头像、显式自选角色及私人助手球球保留，官方图标不再附加 Q 版身体或五官。

## 验证范围

原截图只包含局部聊天区域，无法从中还原当时的完整窗口位置。隔离旧版中的长错误详情可以滚动到输入框上方；本轮确认并修复的是原生窗口越过屏幕可用边界的情况，没有凭截图推断错误详情撑大了页面。回归仍覆盖长诊断、多行草稿和浅深色小窗口。

所有界面测试使用临时数据与合成错误，不向真实模型发送请求，也不修改用户聊天。截图中的服务端 403 错误不属于本次布局及头像改动。

## 证据

专项单测 144 项通过，包含官方资源、旧偏好兼容、活动状态和窗口边界；桌面类型检查、构建通过。仓库 `npm run verify` 通过，1152 项测试通过、6 项跳过。结果及准确命令见[验证摘要](assets/2026-11-19-chat-bottom-official-avatars/validation.json)，长日志留在 `apps/desktop-client/.build/dravion-chat-bottom-*.log`，随构建目录清理。

旧版与修复版使用同一个原生窗口脚本。旧版第二项失败，新版四项通过，覆盖当前两块显示器。

- [旧版窗口边界记录](assets/2026-11-19-chat-bottom-official-avatars/window-before/result.json)
- [正式包窗口边界记录](assets/2026-11-19-chat-bottom-official-avatars/window-packaged/result.json)
- [正式包聊天几何测量](assets/2026-11-19-chat-bottom-official-avatars/chat-packaged/chat-bottom-geometry.json)，覆盖 1280×840、1000×640、800×640 的浅深色窗口，并实测发送按钮能接收点击（只做点击可达性检查，不发送）。
- [正式包官方头像与动效验收](assets/2026-11-19-chat-bottom-official-avatars/avatars-packaged/result.json)，涵盖四家默认图标、切换招呼、实际忙碌状态、失焦及减少动态效果。

下面是实际 Electron 渲染的合成错误页面，可见展开的详情、输入框、底部工具和发送按钮。该截图证明界面布局，不证明上游账号可调用。

![深色长错误与完整输入框](assets/2026-11-19-chat-bottom-official-avatars/chat-packaged/chat-bottom-dark-1280x840.png)

签名候选为 0.1.0／20261119230629，严格深度验签通过，21,168 个源码输入在构建前后完全一致。首次包装核对把新生成的输出目录也算进源码，因新增 942 项产物而返回失败；核对确认原源码没有任何变化后，将产物移至既有忽略目录，并重新独立计算全部输入摘要，没有跳过源码差异。原始记录和精确恢复过程见[构建记录](assets/2026-11-19-chat-bottom-official-avatars/build/build.json)及[恢复脚本](assets/2026-11-19-chat-bottom-official-avatars/recover-build-record.py)。

正式安装到 `/Applications/Dravion.app`，运行中的主程序及原生宿主正常，无调试参数。替换前后 312 条消息的完整摘要、员工及连接配置摘要、135 项委派数量一致，数据库检查正常；旧包移入废纸篓备份，测试副本已清理。签名、数据核对与进程记录见[安装记录](assets/2026-11-19-chat-bottom-official-avatars/installation.json)。没有提交或推送代码。

安装后只更正了可选角色素材说明中“默认”的旧措辞，未更改画稿、许可或运行代码；包内角色说明保留构建时的历史文字。工作区差异及安装包一致性见[最终源码核对](assets/2026-11-19-chat-bottom-official-avatars/delivery-source-check.json)，正式运行窗口也已[只读确认完整位于屏幕内](assets/2026-11-19-chat-bottom-official-avatars/installed-window.txt)。

## 自己复核

以下命令在仓库根目录执行，前提是本机已安装依赖并完成桌面构建。所有验收会创建并清理自己的临时数据。

```sh
timeout -k 5 60 npm test -w @dravion/desktop-client -- test/window-bounds.test.ts test/brand-avatars.test.ts test/character-avatars.test.ts
npm run typecheck -w @dravion/desktop-client
npm run build -w @dravion/desktop-client
node apps/desktop-client/scripts/smoke-window-lifecycle.mjs --bounds
node apps/desktop-client/scripts/smoke-electron.mjs --chat-bottom
node apps/desktop-client/scripts/smoke-electron.mjs --avatar-greetings
```

## 参考

需求以[最新官方默认头像修订](../requirements.md)为准，之前 Q 版默认的报告保留为历史记录。窗口算法来源见[源码登记](../source-provenance.md)，原素材来源见[官方头像说明](../../assets/brand/providers/NOTICE.md)。

代码主要位于 `apps/desktop-client/electron/window-bounds.ts`、`electron/main.ts`、`renderer/BrandAvatar.tsx` 和 `shared/brand-avatars.ts`；完整完成记录写入[D 阶段文档](../milestones/D-desktop-client.md)。
