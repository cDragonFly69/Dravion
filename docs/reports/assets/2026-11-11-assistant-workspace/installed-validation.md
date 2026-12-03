# 安装版验证记录

验证日期：2026-11-11 23:03 至 23:05（Asia/Shanghai）。

## 安装信息

最终安装位置为 `/Applications/Dravion.app`，版本 `0.1.0`，构建号 `20261111230116`，架构 arm64。旧安装包保存在 `/Users/dragonfly/.Trash/Dravion-assistant-workspace-install-20261111230116.app`，可恢复。

| 项目 | 结果 |
| --- | --- |
| `app.asar` SHA-256 | `d132dcbdc740ee92b69e58e52af24aa60fd17d2057dd0163ed5c2e60dcfd37e7` |
| 原生宿主 SHA-256 | `d73a7f10f05d35fee01d360c69c42e531154e23aa5342c2923bafeccae61cf7` |
| 外层签名 | `codesign --verify --deep --strict` 通过 |
| 原生宿主与 Widget | `MAC_PACKAGE_VERIFIED` 通过 |
| release 与安装版 `app.asar` | 逐字节一致 |
| Gatekeeper | Apple Development 签名，未公证；`spctl` 不作为本地验证通过条件 |

## 安装版 smoke

安装版 `--workspace` 使用 `/Applications/Dravion.app/Contents/MacOS/Dravion` 和临时 fixture，结果为 `passed`。它验证了知识快捷位、助手头像详情与回答员工保存、八个 Dravion 管理入口、工作流三视图、浏览器关闭撤权、浅深色、无渲染器异常和 fixture 清理。

安装版默认 smoke 使用同一安装二进制和临时 fixture，结果为 `passed`。它验证了原生启动、两轮聊天、历史重载、头像保存与恢复、浅深色、员工头像、右栏浏览器标签以及进程退出。原始结果在 `installed-workspace/result.json` 与 `installed-baseline/result.json`。

## 真实数据启动

无调试参数的安装版重新启动后，主进程、Renderer、网络进程和原生宿主均存在，只有一个主窗口且应用在前台。进程参数不包含远程调试端口，因此没有留下本次调试会话。

Workforce 数据库只读 `quick_check` 为 `ok`，活动、排队和未确认 assignment 为 0。安装前消息为 221 条，最终检查为 223 条；新增两条属于 `dm:doubao-engineer`，并非 fixture smoke 写入，验证期间也未读取或复制消息正文。应用自身的系统日志在最近三分钟没有 error 或 fault。
