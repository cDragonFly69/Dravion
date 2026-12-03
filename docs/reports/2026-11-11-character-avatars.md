# 十二款机器人角色头像与动效

日期：2026-11-11。范围：R82，统一桌面客户端的角色头像。

## 1. 结论

十二款角色头像已接入，开发构建与 Mac 测试包均通过隔离应用验证。猪猪侠采用用户最后指定方向的经典圆脸墨镜款，豆奶采用黑色短发、黄色身体的二创形象。该包已与窗口恢复和交互动效合并，并替换日常安装版。

## 2. 做完了什么

角色选择器包含奶龙、奶蛙、水豚噜噜、布丁狗、玉桂狗、美乐蒂、库洛米、Hello Kitty、帕恰狗、可洛比、豆奶和猪猪侠。原先十种几何头像沿用旧保存 ID；豆奶、猪猪侠作为两个独立选项加入同一保存校验，重开后不会回退。

每款都有待机小动作、思考歪头、工作动作和一次切换招呼。工作时按角色使用弹跳、轻摇、点头、漂浮等不同节奏；只有实际忙碌状态才进入工作动作。减少动态效果会停用动作，窗口失焦与头像离屏会暂停，恢复时不补播旧招呼。

两个资料编辑入口共用同一个选择器。供应商品牌、上传图片和显式节日造型继续可用；角色模式隐藏无效的旧几何颜色与表情设置。素材随应用离线打包，运行时无需访问小红书或素材站。

豆奶在 Naiwa Hub 被收录为“奶伴”二创成员，图库提供黑短发黄身形象；没有查到其为豆包官方角色的说明。猪猪侠来自小红书 Roy猪金刚《请选择你的idol猪》第 1 张。原图、出处、裁切参数和 SHA-256 均已归档；制作方式为原图处理与界面动画，没有调用图像生成模型。

## 3. 交付范围

本轮生成了独立的 Mac 本地测试包，位于 `apps/desktop-client/release/character-avatars/mac-arm64/Dravion.app`，已通过签名校验和包内操作验证。后续主线将该包合并安装到 `/Applications/Dravion.app`，安装过程没有写入日常业务数据；详细结果见[合并安装报告](2026-11-11-merged-desktop-install.md)。

Windows 实机不在本轮验证范围内，Mac 包未公证。美术素材的原权利保持，当前记录不代表商业再分发授权；详细归属在 `assets/avatars/characters/NOTICE.md`。

## 4. 证据

下图来自正式 React 头像组件的隔离浏览器渲染，覆盖十二款头像和浅深色背景。它展示外观；保存与任务状态变化由后面的 Electron 用例证明。

![十二款头像](assets/2026-11-11-character-avatars/character-lineup.png)

下方动图为正式组件工作动作的逐帧截图合成。运行时间轴、像素姿态变化、快速重播、减少动态效果、失焦与离屏共八组检查通过，详见 [预览检查](assets/2026-11-11-character-avatars/artwork-preview-checks.json)。

![角色工作动作](assets/2026-11-11-character-avatars/character-motions.gif)

应用内真实点击验证了十二个选项逐一保存、头像同步、豆奶和猪猪侠重开后恢复，以及隔离任务开始和结束时工作动作的切换。开发构建和最终 Mac 包均无 renderer 异常，进程退出后临时数据已清理。

![Mac 包内的角色选择器](assets/2026-11-11-character-avatars/packaged-avatar-picker-light.png)

自动检查全部通过。根仓库 `npm run verify` 为 40 个文件、528 项测试，包含边界、许可与类型检查；桌面工作区为 11 个文件、280 项测试，独立类型检查和生产构建通过。现有大型 chunk 与 Zod 注释告警未阻止构建。

验证摘要见 [validation.json](assets/2026-11-11-character-avatars/validation.json)。开发构建结果见 [electron-smoke.json](assets/2026-11-11-character-avatars/electron-smoke.json)，Mac 包结果见 [packaged-smoke.json](assets/2026-11-11-character-avatars/packaged-smoke.json)，签名与包哈希见 [package-verification.json](assets/2026-11-11-character-avatars/package-verification.json)。

## 5. 自己复核

在仓库根目录执行前两组命令；需已有 Node.js 依赖。重新处理原图额外需要 Python 3 与 Pillow，浏览器预览检查需要本机 Chrome。打包验收使用已生成的 Mac arm64 本地包，不启动真实模型。

```sh
python3 apps/desktop-client/scripts/prepare-character-avatars.py
npm run verify
npm run typecheck --workspace=@dravion/desktop-client
npm test --workspace=@dravion/desktop-client
npm run build --workspace=@dravion/desktop-client

cd apps/desktop-client
node scripts/preview-avatars.mjs --characters --output .build/character-avatar-preview
node scripts/verify-character-avatars.mjs --output .build/character-avatar-checks
DRAVION_SMOKE_BINARY="$PWD/release/character-avatars/mac-arm64/Dravion.app/Contents/MacOS/Dravion" \
  DRAVION_SMOKE_OUTPUT=.build/character-packaged-recheck \
  node scripts/smoke-electron.mjs --character-avatars
```

浏览器检查脚本和 Electron 验收脚本均在结束时关闭自己启动的进程。包内 smoke 设有 60 秒硬超时。完整构建日志与中间截图放在构建目录，可随构建目录清理；本报告引用的关键证据已单独保存在仓库。

## 6. 参考

本轮对应 [U 阶段角色头像完成记录](../milestones/U-universal-desktop.md#角色头像续作完成记录2026-11-11)、[U 阶段合并安装记录](../milestones/U-universal-desktop.md#桌面端兼容修复与合并安装完成记录2026-11-11)、[R82 需求](../requirements.md) 和 [来源登记](../source-provenance.md)。

角色目录与来源在 `assets/avatars/characters/catalog.json`；组件在 `apps/desktop-client/renderer/CharacterAvatar.tsx`，动作在同目录 `character-motion.ts` 和 `character-avatars.css`。旧造型兼容与选中逻辑在 `apps/desktop-client/shared/character-avatars.ts`。OpenMausBot 原始摘要未改写，当前 26 个补丁文件摘要核对一致。

保留本机分支 `desktop/scheduler-visuals` 及其他任务的已有改动，没有创建新分支或 worktree。小红书标签、隔离 Chrome 与 Electron 均已关闭，测试包临时登记的 Widget 已移除；现在只保留日常安装版 Widget。
