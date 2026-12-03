# 聊天输入框“完全访问”橙色调整

日期：2026-11-20。范围：R29／R82，聊天输入框左下角权限文字与盾牌。

## 当前结论

“完全访问”已换成更鲜明的橙色，并在最终安装版本的日常聊天窗口确认实际显示。此前一版虽然已装入，但视觉变化太弱；用户反馈“没有变化”后，本轮重新调整并保留了同一位置的前后截图。

当前安装的是构建 `20261120204101`。并行账号与生图任务随后安装了整包，已包含本次颜色修改；本轮保留该新包，重新完成包内颜色检查与日常窗口观察。

## 改了什么

只修改已有 `--dv-full-access-color` 变量及原外观脚本中的目标颜色。深色从 `#ffa85c` 改为 `#ff8a34`，浅色从 `#a85610` 改为 `#b84b0a`，使小字号文字更偏橙色。文字和细线盾牌使用同一颜色，透明底、布局及权限行为沿用原实现。

这次没有发现旧包覆盖本轮颜色或缓存导致的回退。上次确实更新了数值，但仅凭包内颜色断言不足以说明用户能看出变化；本轮增加了实际日常窗口的局部前后对比。

## 验证范围与限制

颜色按用户“更偏橙色，接近 Codex”的偏好调整，没有取得当前 Codex 官方色值，不宣称逐像素一致。这里只记录实现与显示结果，不把它当成用户已经认可配色。

本轮先以原已验证安装包制作 CSS 修订，逐项比较 279 个归档文件，唯一内容变化为目标 CSS，原生二进制保持一致。随后安装的并行整包包含相同颜色；最终安装包已重新验收。两次安装的消息、配置、知识与产物指纹均保持，未发送真实消息或改变权限。

## 证据

下图来自修改前与最终安装版本的实际日常窗口，只保留“完全访问”及盾牌，放大两倍方便比较。没有重新着色，不包含个人对话内容；完整截图的临时文件已删除。

![实际窗口修改前后对比](assets/2026-11-20-composer-permission-orange/revision-2/live-comparison.png)

最终签名包的隔离 Electron 验收还检查了浅深色、悬停、菜单展开、13 套主题与窄窗口。文字和图标颜色一致，检查详情见[最终包结果](assets/2026-11-20-composer-permission-orange/revision-2/gui-installed-final/result.json)与[实测颜色](assets/2026-11-20-composer-permission-orange/revision-2/gui-installed-final/appearance-checks.json)。

| 模式 | 文字与盾牌 | 与输入框背景的对比度 |
| --- | --- | --- |
| 浅色 | `rgb(184, 75, 10)` | 5.19:1 |
| 深色 | `rgb(255, 138, 52)` | 7.01:1 |

本轮 `npm run verify` 在 26.75 秒内通过，包含边界、许可、架构、类型检查和测试；Vitest 为 1,537 项通过、10 项跳过。桌面独立类型检查也通过。此前轮次的整库失败记录保留为历史，不能与本轮结果混用。

- [源码的两处单行差异](assets/2026-11-20-composer-permission-orange/revision-2/source-changes.diff)、[整库命令结果](assets/2026-11-20-composer-permission-orange/revision-2/verify.json)、[完整验证输出](assets/2026-11-20-composer-permission-orange/revision-2/verify.log)、[桌面类型检查](assets/2026-11-20-composer-permission-orange/revision-2/desktop-typecheck.json)。
- [样式修订构建](assets/2026-11-20-composer-permission-orange/revision-2/package/build.json)、[守卫安装](assets/2026-11-20-composer-permission-orange/revision-2/package/install.json)、[后续整包纳入记录](assets/2026-11-20-composer-permission-orange/revision-2/superseding-build.json)、[最终安装与清理核对](assets/2026-11-20-composer-permission-orange/revision-2/installed-verification.json)。

本轮两次隔离验收的窗口、进程和临时数据均已退出或删除，候选 App 及空目录也已清理。安装器保留的旧应用仍在废纸篓中，未清空废纸篓。

## 自己复核

查看聊天输入框左下角即可。要自动复验，需本机已安装仓库依赖及当前 Dravion；以下命令使用独立夹具，输出目录应使用新目录。

```sh
cd /Users/dragonfly/codeproject/Dravion
color_review_dir=$(mktemp -d /tmp/dravion-orange-review.XXXXXX)
DRAVION_WORKSPACE_FIXTURE=1 \
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' \
DRAVION_SMOKE_OUTPUT="$color_review_dir" \
  node apps/desktop-client/scripts/smoke-electron.mjs --appearance
```

最终安装包 ASAR SHA-256 为 `a2ae11b568334f06e83b8c44b73f220886782846810afa0215bb3402e221cdd1`。它来自构建 `20261120204101`，不再使用初版样式修订的构建标识。

## 关联记录

需求见[用户补充需求](../requirements.md#composer-permission-orange-requirements-20261120)，本轮完成记录见[U 阶段第二次调整](../milestones/U-universal-desktop.md#composer-permission-orange-revision-2-20261120)。产品源码为 `apps/desktop-client/renderer/composer.css`，验收沿用 `apps/desktop-client/scripts/smoke-appearance.mjs`。

初版的[安装回执](assets/2026-11-20-composer-permission-orange/style-package/install.json)、[颜色检查](assets/2026-11-20-composer-permission-orange/gui-packaged/appearance-checks.json)与[历史整库失败](assets/2026-11-20-composer-permission-orange/repository/verification.json)继续保留。现有未提交工作未覆盖，本轮未提交 Git。
