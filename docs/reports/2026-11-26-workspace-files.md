# 工作空间文件与中央预览

右上角现在可以打开当前工作空间的文件目录，文件会在聊天旁的中央标签中预览；目录选择和上次会话由宿主持久保存。已安装到本机客户端，并通过已安装版本的隔离窗口验证。

## 做完了什么

点击右上角文件夹按钮可浏览当前工作空间。目录按需展开，每次最多展示 200 项，并可继续加载、筛选已加载文件和手动刷新，避免进入页面时递归扫描整个目录。

点击文件打开独立中央标签，重复点击会选中原标签。聊天组件保持挂载，返回聊天保留原草稿；关闭文件标签不会删除文件、清空聊天或停止后台执行。文本、Markdown、图片与 PDF 沿用原预览实现。

工作空间原本已保存在宿主数据库，本轮保留这份权威并补齐重启回归。启动强制切到私人 Bot 的逻辑已移除；上次会话也保存到宿主 UI 存储，避免重启时本机 HTTP 端口变化造成网页本地存储失效。不同会话的目录独立保存，任务目录沿用冻结规则。

## 范围与限制

这是一套只读文件浏览和预览入口。敏感文件、依赖目录和符号链接不显示；文件预览上限沿用 8 MiB，单目录超过 5000 项时明确提示选择更具体目录。未支持的格式给出下载入口，错误保留原因和重试操作。

文件标签仅保留在本次打开的窗口中；本轮持久化的是工作空间与会话选择。实际验证针对 macOS 隔离窗口，不代表 Windows 实机验证完成。

## 证据

首轮单测 47 项通过，补充持久化和既有文件接口回归后，共 184 项通过。宿主测试实际关闭并重建 WorkspaceRuntime，验证第一次目录、第二次显式切换、独立会话和上次会话身份；HTTP 测试覆盖身份授权、只读方法、目录越界和文件大小限制。

完整日志保存在[前端测试](assets/2026-11-26-workspace-files/renderer-tests-final.txt)、[宿主及 HTTP 测试](assets/2026-11-26-workspace-files/host-tests-final.txt)和[构建记录](assets/2026-11-26-workspace-files/build-release.txt)。HTTP 测试输出两条 Socket 监听数警告，未抑制警告，全部断言通过。

实际窗口使用合成执行器与临时文件，没有调用真实模型。[完整窗口记录](assets/2026-11-26-workspace-files/window-final/result.json)覆盖文件夹选择、子目录、文件标签、草稿、浅深色及窄窗，并清空网页存储验证宿主恢复；窗口和临时目录正常清理。第一轮仍保留，第二轮补齐了关闭动画结束后的截图。

正式安装版 `20261126113055` 也通过[专项验证](assets/2026-11-26-workspace-files/installed/result.json)，没有渲染异常，测试进程以 0 退出，临时目录已删除。下方截图来自这个安装版的隔离窗口，使用合成项目文件。

![浅色工作空间目录与中央文件标签](assets/2026-11-26-workspace-files/installed/workspace-files-light.png)

![深色窄窗口文件预览](assets/2026-11-26-workspace-files/installed/workspace-preview-narrow.png)

整库 `npm run verify` 通过，151 个测试文件通过、3 个跳过，共 2009 项通过／10 项跳过，测试阶段 25.70 秒。首次检查因架构清单过期停止，重新生成后通过，原[失败记录](assets/2026-11-26-workspace-files/verify-first.txt)与[通过记录](assets/2026-11-26-workspace-files/verify-final.txt)保留。另一次分组校验启用了桌面集成夹具，共 2018 项通过／1 项跳过，每个进程组均低于 60 秒，见[回执](assets/2026-11-26-workspace-files/repository/verification.json)。

签名包构建前后 4356 项输入一致，严格签名通过，见[构建回执](assets/2026-11-26-workspace-files/package/build.json)。共享工作区的账号名称任务使用保护安装器安装了同一候选包；[安装回执](assets/2026-11-26-complete-account-names/installation.json)记录安装及验证成功、10 项业务状态保持一致、旧版本保留在废纸篓。当前安装版的 ASAR 和原生宿主摘要与本轮签名包一致，见[交付复核](assets/2026-11-26-workspace-files/delivery-review.json)。

包内验证曾多次在退出阶段超过 5 秒，虽然功能断言均通过，这几轮仍判为失败。原[失败回执](assets/2026-11-26-workspace-files/packaged-final/result.json)与[退出诊断](assets/2026-11-26-workspace-files/shutdown-diagnostic-5s/electron.log)保留：原生宿主已退出，应用已发出 quit 事件，但当次进程仍超时，根因未确定。25 秒诊断只用于观察，没有替代验收；最终安装版用原脚本、原 5 秒上限完整通过。本轮未更改产品退出逻辑，不宣称修复了这项偶发问题。

## 自己复核

打开一个员工或群会话，选择输入框下方工作文件夹，再点击右上文件夹按钮。展开目录并点文件，中央应出现文件标签；点击聊天标签可继续输入，关闭文件标签只结束预览。

退出并重新打开客户端，检查会话和工作文件夹仍是原选择。再次选择另一个文件夹后，右侧列表应更新，原工作空间的文件标签应消失。

开发环境可使用既有隔离窗口脚本复验，需要已构建桌面前端与原生宿主：

```sh
DRAVION_NATIVE_HOST="$PWD/platforms/desktop/.build/out/Products/Debug/DravionDesktopHost" \
DRAVION_SMOKE_OUTPUT="$PWD/docs/reports/assets/2026-11-26-workspace-files/recheck" \
node apps/desktop-client/scripts/smoke-window-lifecycle.mjs --workspace-files
```

## 参考

需求见 [requirements §24](../requirements.md)，完成记录见 [U 通用桌面](../milestones/U-universal-desktop.md)。主要实现是 `apps/desktop-client/renderer/workspace-files.tsx`、`conversation-tabs.tsx`、`saved-conversation.ts` 和 `apps/desktop-client/host/workspace-files.ts`；原目录权威仍在 `workspace-composer.ts`。
