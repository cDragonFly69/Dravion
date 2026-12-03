# Tavro Code 工作台原型

本目录独立安装、编译 monaco-vscode-api 40.1.0，在 Tavro iframe 内运行 VS Code Workbench。它与原 Tavro Monaco 不共享模块实例或 CSS。项目路径和文件权限由 Tavro 父页面固定；工作台只能通过版本化消息协议访问当前项目。

使用 Node 24。仓库正常 `pnpm install` 会通过 postinstall 安装本目录的锁定依赖；已有安装或跳过安装脚本时，在仓库根执行以下命令。正常 Tavro renderer 的构建和开发启动随后会自动构建该工作台。

```sh
pnpm run setup:code-workbench
npm run typecheck --prefix src/code-workbench
pnpm run build:electron-vite
```

开发时修改本目录后需重新执行工作台构建并重开 Code 模式。工作台的静态产物不提交。

```sh
npm run build --prefix src/code-workbench
```

已接入的原型范围是目录浏览、全文搜索、文件名搜索、已有 UTF-8 文本编辑和条件保存、外部变更监听。文件名搜索在本机使用 Tavro 的多词包含匹配；不承诺 VS Code 的全部模糊匹配行为。文件新建／删除／重命名、数据库、终端、Git 操作、语言服务器及扩展安装尚未接入。

返回 Tavro 保留同一 iframe 和未保存编辑；切换到其他项目、关闭窗口时有脏文档保护。此次原型没有跨重启的未保存草稿恢复，异常退出仍可能丢失草稿。保存要求读取时的磁盘签名仍然匹配，不允许跳过校验强行覆盖；工作台的完整冲突比较和合并流程尚未验收。

当前构建、独立类型检查与真实隐藏窗口 CDP 操作已通过，完整 golden E2E 重放仍被启动权限审核超时拦截。实机截图和具体范围以 `docs/reports/2026-11-27-orca-code-workbench-prototype.md` 为准。

依赖通过锁文件固定，上游包未修改。来源与许可见 `docs/source-provenance.md`；随产物复制 `public/THIRD_PARTY_NOTICES.txt`。
