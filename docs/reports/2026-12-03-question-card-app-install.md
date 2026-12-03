# 询问卡片修复后的应用重建与安装

日期：2026-12-03。用户要求重新构建 app、打开新版并删除旧 app。

## 1. 一句话结论

新版已重新构建并通过固定签名、包内文件及原生终端校验。安装命令的自动权限审核连续超时，尚未替换、打开或删除旧应用；已准备好一条本机安装命令。

## 2. 做完了什么

重新构建主进程、界面、CLI、配对网页和移动网页资源。询问卡片相关 58 个源码文件在构建期间没有变化。签名包版本为 `1.4.214-local.1796285059503.c276d0b22a8a`，继续使用本机固定的 Apple Development 身份。

核对包内 7074 个构建文件及相关源码哈希，确认这次输出进入安装包。深度严格签名、固定指定要求及 arm64 架构检查通过；打包流程中的终端宿主真实 PTY 检查通过。

## 3. 没做完什么

完整原生重新编译在 Swift 模块缓存处遭遇 `Operation not permitted`，申请系统权限的两次审核均超时。后续 JavaScript 发布构建成功，未改动的原生组件复用已有产物并经过正式打包校验。

安装器及缩小后的原子交换操作均在自动权限审核阶段超时，命令没有执行。这是审核超时，不是已观察到的安全否决。已安装版本仍为 `1.4.214-local.1796283009273.c276d0b22a8a`。需要在本机终端执行下文命令，完成系统应用替换、打开和删除旧包。

本轮没有改动安装版、应用设置、账号或会话数据，也没有打开调试浏览器。前一轮输入时数秒停顿未复现及完整会话验证限制仍然有效，重建本身不消除这些限制。

## 4. 证据

构建和签名成功记录均已保存到仓库；失败记录也保留，便于区分构建问题与安装权限阻塞。

- [发布 JavaScript 构建回执](assets/2026-12-03-question-card-app-install/build-javascript.result.json)及[输出](assets/2026-12-03-question-card-app-install/build-javascript.txt)。
- [签名打包回执](assets/2026-12-03-question-card-app-install/package.result.json)及[输出](assets/2026-12-03-question-card-app-install/package.txt)。
- [最终签名与文件校验](assets/2026-12-03-question-card-app-install/package-result.json)、[构建文件清单](assets/2026-12-03-question-card-app-install/build-manifest.json)。
- [安装前状态](assets/2026-12-03-question-card-app-install/installed-before.json)、[安装阻塞记录](assets/2026-12-03-question-card-app-install/installation-pending.json)。
- [原生编译失败记录](assets/2026-12-03-question-card-app-install/build.txt)。

新版 ASAR SHA-256 为 `f0389b6257c5d92f74e0ca4fd054b27529a43da1f49c73a4e1d30fe175008eef`。构建包位于 `.dravion/question-card-app-install/package/mac-arm64/Tavro.app`；该路径是临时安装产物，持久证据为上方仓内回执。

## 6. 怎么自己复核与安装

在本机终端执行以下命令。它复用既有安装器，核对当前版本及新包签名，正常退出旧版，原子替换应用；打开新版并观察窗口稳定至少 10 秒后，才删除已校验的旧应用备份。任一步失败会明确退出，替换后签名检查失败会回滚。

```sh
python3 /Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-12-03-question-card-app-install/install-and-clean.py
```

前置条件是候选包仍在上述路径，安装版未被其他会话更新，本机可访问既有签名证书和系统应用目录。成功后会生成同一证据目录的 `installation.json`，包含新版本、运行进程、稳定可见窗口及旧应用删除结果。

## 7. 参考

本轮仅复用仓内构建、签名、文件校验及安装脚本，没有修改产品源码或引入外部依赖。

- [询问卡片修复报告](2026-12-03-question-card-response.md)。
- [安装脚本](assets/2026-12-03-question-card-app-install/install-and-clean.py)。
- [原有安装器](assets/2026-12-01-model-picker-fidelity/install-built-app.py)。
- [OT 记录](../milestones/OT-desktop.md#question-card-app-install-20261203)。
