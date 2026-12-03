# GitHub 议题加载失败修复

日期：2026-11-29。范围：R97 的 GitHub 议题列表与本机依赖修复。

## 一句话结论

报错源于本机没有安装 GitHub CLI，现已安装并修复页面的恢复提示。当前电脑尚未登录 GitHub CLI，所以还不能确认真实仓库的议题读取成功；完成登录后可点击重试。

## 做完了什么

工具缺失已修复。终端 PATH、Homebrew 安装目录和常见可执行目录原来都没有 gh，本轮安装了 2.105.0。安装后命令可以执行，认证检查明确返回未登录，未使用其他应用的令牌。

错误提示已具体化。页面区分工具启动失败和未登录，显示来源主机、安装入口或登录命令，原始错误保留在可展开详情内。GitHub Enterprise 的命令沿用仓库来源的 hostname；仓库权限、网络和限流仍保持原分类。

本机恢复使用原有检测流程。遇到这两种错误点击重试，先刷新 PATH 和认证状态，再重新加载议题。浅色、深色与窄屏提示已截图检查，窄屏按钮移至下一行以免挤压文字。

## 没做完什么

真实 GitHub 仓库的已登录读取尚未验证。安装后的 `gh auth status --hostname github.com` 返回退出码 1，明确提示未登录；需要用户自行在浏览器完成一次授权。测试使用临时 HOME，不会让合成状态冒充真实账号访问成功。

整仓门禁尚未全通过。最终 42 类检查中 34 类通过，8 类失败来自已有迁移代码中的同步 API、定时器、本地化和 React 编译问题；本轮新增代码的质量检查、类型、关联测试及导入边界均通过。没有修改无关模块或放宽门禁。

## 证据

错误分类的 3 项定向回归全部通过，覆盖启动失败、分离 stderr 中的登录提示，以及权限、仓库不存在、网络和限流不被误认成安装问题。完整命令和结果见[定向测试](assets/2026-11-29-github-cli-repair/targeted-tests.txt)与[最终门禁](assets/2026-11-29-github-cli-repair/changed-gate-final.txt)。

隐藏 Electron 固定为 1440×960，使用临时 Git 仓库和 HOME，运行真实已安装的 gh。验证真实 `spawn gh ENOENT` 的 RPC 分类、未登录界面、复制登录命令、重试恢复 PATH、认证检测和全程不显示窗口。[完整回执](assets/2026-11-29-github-cli-repair/hidden-auth-verified/result.json)

缺失工具的组件夹具含 1100px 与 390px 宽度、浅深色共 6 张截图。它们证明提示和按钮布局；不证明 GitHub 登录或远端 API 成功。[截图回执](assets/2026-11-29-github-cli-repair/fixtures.json)

![真实未登录提示与复制按钮](assets/2026-11-29-github-cli-repair/hidden-auth-verified/sign-in-required.png)

![窄屏缺失工具提示](assets/2026-11-29-github-cli-repair/fixtures/task-page__github__listing__SourceError--missingCliNarrow.dark.png)

初期隐藏检查因应用主动补回 PATH，没有稳定停留在缺失状态；失败回执和清理结果保留。最终将真实 ENOENT 在 RPC 边界验证，缺失提示用组件夹具验证，未登录与重试用完整应用验证。没有修改产品来迎合测试。

本轮变更清单与补丁见[文件指纹](assets/2026-11-29-github-cli-repair/source-changes.json)和[源码差异](assets/2026-11-29-github-cli-repair/source-changes.diff)。用户原暂存区保持不变。

五轮隐藏检查均关闭测试进程并移除临时 HOME；组件浏览器与服务也已关闭。本轮独立验证 Git 库与源码备份已清理，回执保留源码差异、哈希及最终核对结果。[交付检查](assets/2026-11-29-github-cli-repair/delivery-check.json)

独立修复包已完成，版本为 `1.4.214-local.20261129.github-cli-repair`，位于 `.dravion/github-cli-repair/package/mac-arm64/Dravion.app`。生产构建 28,620ms、Web 投影 2,592ms、打包 38,242ms，均退出 0。未替换系统安装版或关闭用户现有应用。

最终包也通过隐藏完整应用检查，验证同一组错误分类、登录命令和重试操作，临时目录与测试进程已清理。[包内操作回执](assets/2026-11-29-github-cli-repair/packaged-verified/result.json)

正常本机环境的严格签名检查通过，1339 个 renderer 产物、468 个 main 产物、1 个 preload 和 3 个许可证文件与构建一致。ASAR SHA256 为 `a58d0e8a7b3ebf8002db90a0031ae45dad8c61d1cf819e974b9baf0580ce69fb`。沙箱中的 `CSSMERR_TP_NOT_TRUSTED` 在只读正常环境复核中消失。[包检查回执](assets/2026-11-29-github-cli-repair/package-result.json)

## 怎么自己复核

本机已安装 gh。在自己的终端执行以下命令，并按提示完成浏览器授权；授权后回到 Dravion 议题页点击重试。

```sh
gh auth login --hostname github.com --web
gh auth status --hostname github.com
gh issue list --repo cDragonFly69/Dravion --limit 5
```

源码回归需要 Node 24 和仓内 pnpm 12.18.0，运行以下命令。每个后端测试进程限制为 60 秒。

```sh
export PATH="/Users/dragonfly/codeproject/Dravion/.dravion/orca-toolchain/node_modules/.bin:$PATH"
timeout 60 pnpm test src/main/github/api/gh-error-classification.test.ts --maxWorkers=2
```

## 参考

需求、阶段完成记录和复用来源分别见 [R97](../requirements.md#r97-github-cli-repair-20261129)、[OT](../milestones/OT-desktop.md#github-cli-repair-20261129)及[来源登记](../source-provenance.md#github-cli-repair-20261129)。源码入口是 `src/main/github/api/gh-error-classification.ts` 与 `src/renderer/src/components/task-page/github/listing/SourceError.tsx`。
