# Codex 扩展试装记录（已替代）

本轮曾完成 Codex 官方扩展试装。随后用户澄清需要 Code 模式复用 Dravion 当前会话，因此这套默认安装方案已停止交付，最终实现见[共享会话报告](2026-11-29-code-shared-session.md)。

## 已发生的操作

从 Open VSX 下载并校验 Codex 26.1120.50957，共 351,721,692 字节，约 215 秒完成。隐藏窗口确认扩展可安装、登录面板能显示、失败可重试、卸载后不重装。当前用户项目中也已实际安装；未执行登录或模型请求，原 Claude 版本保留。

相关回执保留原样：[官方下载](assets/2026-11-29-code-default-codex/download-result.json)、[当前项目](assets/2026-11-29-code-default-codex/current-profile-result.json)、[隐藏试装](assets/2026-11-29-code-default-codex/app-fresh-trusted/result.json)。首次面板检查因测试目录未信任失败，证据同目录保留；仅在隔离项目确认信任后通过。

## 不作为最终交付的产物

试装版 `.dravion/code-default-codex/package/mac-arm64/Dravion.app` 已生成，但没有作为当前共享会话方案交付，也未替换或重启用户前台 App。当前产品已删除这套默认扩展下载流程；旧脚本依赖已退役产品代码，仅保留历史证据，不作为现行复核入口。

试装阶段 `npm run verify` 通过 249 文件、1,418 项测试；整仓增量门禁 28／54 项失败，不能宣称仓库全绿。[完整验证](assets/2026-11-29-code-default-codex/verification/migration-local/result.json)与[门禁失败记录](assets/2026-11-29-code-default-codex/verification/changed-gate.txt)均保留，最终状态以共享会话报告为准。

## 参考

用户澄清后的需求见 [R97 共享会话](../requirements.md#r97-code-shared-session-20261129)，实现边界见 [ADR-077](../decisions.md#adr-077)。扩展来源及许可证见[来源登记](../source-provenance.md#code-default-codex-20261129)。
