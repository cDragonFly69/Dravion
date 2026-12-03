# 普通群聊删除修复

左侧“群聊”的“删除群组聊天”已修复并随构建 `20261126215039` 安装。隔离工作区内的删除、取消和重启回归通过。[安装版窗口验收](assets/2026-11-26-group-chat-deletion/installed/verified.json)

## 问题与修复

截图中的“新群聊”是一个空群。原确认框正常发送删除请求，但桌面宿主缺少对应路由，返回 `501 NOT_IMPLEMENTED`。修复后，从两个同名临时群中删除一个，请求返回 `200`，目标群历史返回 `404`，另一个群的历史仍可打开。修复前后均使用实际 HTTP 请求处理器和临时 SQLite 数据库，通过进程内调用采集结果。[修复前](assets/2026-11-26-group-chat-deletion/route-before.json) · [修复后](assets/2026-11-26-group-chat-deletion/route-after.json)

确认后，宿主按群 ID 删除群、当前及迁入的聊天消息和关联译文。群组删除事件更新左栏和当前选中项；如果右侧也打开了这个群，会关闭该侧聊并忽略迟到的加载结果。点击取消时，当前群保持选中，删除请求数为零。[侧栏回归](assets/2026-11-26-group-chat-deletion/dom/sidebar-tests.log)

已有运行、待答、待验收或未确认发送时，删除会说明原因。工作处理完毕后可以重试。重启后，成员、关联项目、另一群和历史用量仍在；用原群名新建的群从空记录开始。[宿主回归](../../apps/desktop-client/test/workspace-runtime.test.ts) · [旧宿主验证](assets/2026-11-26-group-chat-deletion/legacy-host-validation.json)

## 验证范围

本轮有 79 项宿主定向测试、119 项侧栏测试、285 项状态层测试及 1 项 Swift 原生删除回归通过。79 项中包含 Portable 宿主的 20 项测试。侧栏与状态层使用真实 React 组件和 Happy DOM。仓库与桌面类型检查、边界、许可和架构检查均通过。[汇总回执](assets/2026-11-26-group-chat-deletion/validation.json) · [状态层回归](assets/2026-11-26-group-chat-deletion/dom/store-tests.log)

首次验证遇到沙箱限制。续办后，完整回归及签名安装均通过，窗口验证仅删除临时测试群。[完整回归](assets/2026-11-26-delegation-freeze/repository.json) · [安装回执](assets/2026-11-26-delegation-freeze/installation.json)

## 自行复核

在仓库根目录、已安装仓库依赖的环境中，以下命令会新建临时工作区，建立两个同名群，删除其中一个并核对两群的历史入口。结束时临时数据会自动清理。

```sh
node --import tsx docs/reports/assets/2026-11-26-group-chat-deletion/check-route.mjs 200
```

<details>
<summary>本机审批恢复后的签名、窗口验证与安装命令</summary>

在可使用本机 Xcode、已有签名身份及图形界面的 macOS 会话中，从仓库根目录依次运行。候选包和正式版窗口验收都使用隔离群。安装器会在更换应用前检查日常工作区是否空闲，并在重开后核对数据摘要。

```sh
set -e
release_dir=.build/releases/group-chat-deletion-final
evidence_dir=docs/reports/assets/2026-11-26-group-chat-deletion
proof_dir="$evidence_dir/release"
window_check=docs/reports/assets/2026-11-26-file-editor-layout/verify-windows.py

npm run verify
python3 scripts/package-verified-macos.py --root . --output "$release_dir" --evidence "$proof_dir"
python3 "$window_check" --app "$release_dir/mac-arm64/Dravion.app" \
  --expected "$proof_dir/build.json" --output "$evidence_dir/candidate" group-delete
python3 scripts/install-verified-macos.py --root . --candidate "$release_dir/mac-arm64/Dravion.app" \
  --expected "$proof_dir/build.json" --sources "$proof_dir/source-after-build.json" \
  --record "$evidence_dir/installation.json" --trash-directory "$HOME/.Trash/Dravion-group-chat-deletion-20261126"
python3 "$window_check" --app /Applications/Dravion.app \
  --expected "$proof_dir/build.json" --output "$evidence_dir/installed" group-delete
```

</details>

完成安装后，可新建一个测试群，在左栏右键选“删除群组聊天”，先取消，再确认，重新打开应用核对列表。[需求记录](../requirements.md#group-chat-deletion-20261126) · [阶段记录](../milestones/D-desktop-client.md#group-chat-deletion-20261126)
