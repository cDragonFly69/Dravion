# M8 交付与架构验收

- 状态：未开始（预计第 12 周）
- 平台：全部
- 覆盖需求：G6、G7、R05；全部需求回归

## 1. 目标

1. **单机私有化可交付**（G6、R05）：一条命令完成部署、初始化、升级和备份。
2. **可观测**：Run 轨迹、工具调用、模型用量都能查。
3. **MVP 验收**（G7）：`docs/requirements.md` 中每一条 MVP 需求都有自动化测试证据。

## 2. 范围

| 做 | 不做 |
| --- | --- |
| compose 全量 profile；安装 / 升级 / 备份 / 恢复脚本；OTel Collector + Langfuse（可选 profile）；许可证交付清单；安全检查；验收报告 | Helm、k8s 沙箱、企业 SSO（MVP 后） |

## 3. 复用

| 组件 | 来源 | 许可 |
| --- | --- | --- |
| 可观测 | OpenTelemetry Collector、Langfuse | Apache-2.0、MIT core（`ee` 部分除外） |
| 备份 | `pg_dump` / `mysqldump` / SeaweedFS 快照 | — |

## 4. 设计

- `infra/install.sh`：检查前置条件（Docker、端口、Linux 上的 gVisor）→ 生成 `compose.env`（随机密码）→ 拉取锁定版本的镜像 → 迁移 → 初始化管理员 → 健康检查。
- `infra/upgrade.sh`：备份 → 拉取新版本 → 迁移 → 健康检查 → 失败时给出回滚步骤。
- `infra/backup.sh` / `restore.sh`：MySQL、Postgres（dravion、newapi、temporal）、SeaweedFS、OpenBao。
- 许可证交付清单：由 `docs/source-provenance.md` 自动生成 `THIRD_PARTY_NOTICES`；类别 C 组件附上源码获取方式；类别 D/E 在交付前清零或取得授权（C3）。
- 安全检查：仓库扫描密钥；镜像漏洞扫描；默认密码检查（安装脚本拒绝 `CHANGE_ME`）。

## 5. 任务清单

| # | 任务 | 验收 |
| --- | --- | --- |
| 8.1 | 全量 compose 与安装脚本 | 在一台干净的 Linux 虚拟机上完成安装，所有健康检查通过 |
| 8.2 | 升级、备份、恢复 | 恢复演练：备份 → 销毁 → 恢复 → 任务数据一致 |
| 8.3 | 可观测 profile | 一个任务的完整轨迹可以在 Langfuse 中查到 |
| 8.4 | 许可证交付清单 | 自动生成；不存在 D/E 类组件 |
| 8.5 | 安全检查 | 密钥扫描、漏洞扫描、默认密码检查全部通过 |
| 8.6 | MVP 验收报告 | `docs/acceptance-report.md`：逐条列出需求、对应测试和结果 |

## 6. 验收标准

8.1–8.6 全部完成；验收报告中 MVP 范围内的需求全部为“通过”，未通过项写明原因和计划。

## 7. 风险

| 风险 | 对策 |
| --- | --- |
| 组件多，安装失败点多 | 每个组件都有健康检查；安装脚本逐步报告，失败即停 |
| 客户环境没有 gVisor | 安装脚本检测；没有 gVisor 时禁用 execute 类工具，其他功能照常 |
