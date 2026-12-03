# Code 编程语言支持范围核验

日期：2026-11-29。范围：R97 的本机 Code 工作台；本轮按“全部编程语言”理解用户问题，核查现状和全量接入的取舍。

## 一句话结论

当前 Code 已内置多种语言的基础编辑支持，但没有为所有语言预装补全、调试和运行环境。全量预装存在体积、维护、兼容与项目版本选择的取舍，建议保留内置基础能力，按项目补齐语言扩展和工具链。

## 核实了什么

当前固定运行时与上一轮 GitHub 修复包都包含 94 个内置扩展，登记 75 个去重语言／文件模式，其中 73 个模式有直接关联的语法文件。清单和语法文件内容一致；计数包括 JSON、日志、差异和内部模式，不能描述为“75 种编程语言全部可运行”。

源码没有按编程语言设置打开文件的白名单。语言识别与扩展能力交给完整 Code OSS 工作台；无法识别的文本文件可以按纯文本编辑。当前语言支持分为三层：

| 能力                         | 当前默认范围                                                                | 仍需什么                                                        |
| ---------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------- |
| 基础编辑、语言模式和语法资源 | 含 JS/TS、Python、Java、C/C++、C#、Go、Rust、Swift、Dart、PHP、Ruby、Lua 等 | 未登记语言需要合适的语法扩展                                    |
| 补全、诊断和代码导航         | 内置 JS/TS、HTML/CSS、JSON 等语言服务；各语言功能不等价                     | Python、Java、C/C++、Go、Rust、Swift 等需选择兼容的语言服务扩展 |
| 运行与调试                   | 内置 JavaScript 调试器与终端接入                                            | 项目解释器／编译器／SDK、依赖和对应调试适配器                   |

`vscode.python`、`vscode.java`、`vscode.cpp`、`vscode.go`、`vscode.rust` 和 `vscode.swift` 在该运行时中仅声明基础语言资源，没有 Node 或 Web 执行入口，不能视为完整语言服务。用户手动安装的扩展另存于项目 profile，本轮没有读取或改写这些个人扩展目录。

## 为什么需要取舍

VS Code 的官方语言说明也区分高亮、补全、导航、重构与调试，不同语言及扩展的支持程度不同。Python 扩展不包含解释器，C++ 调试需要本机编译器；把插件安装齐仍不能让所有项目开箱运行。

当前使用 code-server，扩展来源是 Open VSX 或具有使用许可的 VSIX。它与 Microsoft 发行版并非完全等价，不能承诺所有专有扩展和 Marketplace 能力均可复用。

全量预装会增加分发内容和更新维护范围；多个提供相同功能的扩展还需要选择项目默认格式化器和调试器。这是工程取舍，未测量全量安装后的具体体积或启动耗时。扩展可以按语言激活，不能把“装了很多”说成“所有语言服务同时运行”。

建议的默认策略是保留现有内置语法，对项目所需的补全／调试扩展提供明确安装选择，并检测已有运行环境、提示缺失依赖。其他语言继续通过原生扩展市场接入，不建立语言白名单。此策略属于建议，本轮没有新增自动检测或自动安装功能。

## 本轮未实施什么

未批量安装语言插件、SDK 或编译器，也未修改 App 的运行时或个人配置。用户的“无需取舍则全部接入”条件不成立；若要改变默认安装行为，需要先确定采用按项目补齐还是固定预装集合，不能把无限语言和全部版本作为可验收范围。

本轮没有逐个语言运行程序、启动语言服务器或调试器。静态清点只能证明包内资源及声明，不证明每一种语言的运行质量；远程、移动端和其他桌面平台没有新增验收。没有产品源码变更，因此没有重新构建 App 或启动测试窗口。

## 证据

清点脚本读取两个运行时的内置扩展清单，并逐个读取、计算语法文件 SHA256。结果包含完整语言 ID、扩展版本、入口和调试器声明；任一语法文件不存在或两个包内容不一致都会明确失败。

- [静态清点结果](assets/2026-11-29-code-language-support/inventory.json)：两个运行时的扩展清单和语法内容一致。
- [可复跑清点脚本](assets/2026-11-29-code-language-support/inventory.py)：只读运行时文件，不激活扩展。
- [既有运行时自检](assets/2026-11-29-code-language-support/runtime-verification.txt)：固定文件校验及真实 `--version` 通过，code-server 4.146.0、Code OSS 1.146.0、包内 Node v24.22.1。原有模块类型警告保留，命令退出 0。
- [本轮检查回执](assets/2026-11-29-code-language-support/verification.json)：命令、门禁、差异范围和真实 Git index 核对。

## 自己复核

前置条件为本机仓库和固定运行时仍存在。下面清点只需要 Python 3；第二条命令需要仓库已有依赖和指定 Node 工具链。旧 App 清理后，可仅传入开发运行时，得到清单而不执行包间比较。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-29-code-language-support/inventory.py \
  .dravion/code-server-runtime \
  .dravion/github-cli-repair/package/mac-arm64/Dravion.app/Contents/Resources/code-server-runtime

export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
ORCA_BACKGROUND_LAUNCH=1 timeout 60 node scripts/code-workbench/verify-code-server-runtime.mjs
```

## 参考

本轮结论对应 [R97](../requirements.md#r97-code-language-support-20261129)和 [OT 核验记录](../milestones/OT-desktop.md#code-language-support-20261129)，延续 [ADR-077](../decisions.md#adr-077)。源码依据为 `src/main/code-workbench/code-server-runtime.ts`、`config/code-server-runtime.json` 和 `config/electron-builder.config.cjs`；没有导入第三方源码。

官方资料于 2026-11-29 查阅：VS Code 的 Programming Languages、Python Tutorial、Using Clang on macOS、Activation Events，以及 code-server FAQ。对应地址如下，前两类支持与 SDK 的区别、扩展来源和按需激活分别以原文为依据。

```text
https://code.visualstudio.com/docs/languages/overview
https://code.visualstudio.com/docs/python/python-tutorial
https://code.visualstudio.com/docs/cpp/config-clang-mac
https://code.visualstudio.com/api/references/activation-events
https://coder.com/docs/code-server/FAQ
```

保留 `desktop/scheduler-visuals`，未提交、推送或替换用户 App。
