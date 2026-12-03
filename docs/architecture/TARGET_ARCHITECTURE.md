# Architecture 2.1 目标架构索引

完整方案在 [ARCHITECTURE_V2.1.md](ARCHITECTURE_V2.1.md)。本文件只给出实施时用来判断边界的短表，避免目标图被误当成已经实现。

## 目标与现状

| 目标 | 当前基线 | 迁移方向 |
| --- | --- | --- |
| 统一领域模型 | TypeScript Zod 与 Swift Codable 手工镜像 | JSON Schema 事实源加双向契约夹具 |
| 统一公开协议 | 平台 Fastify、桌面本地 HTTP、Host JSON-line 分别定义 | Protocol Spec、OpenAPI 和版本化命令 schema |
| 能力可发现 | 桌面快照声明能力；平台没有统一 capabilities 路由 | 共享 Capability Discovery 模型与 API |
| Core 不依赖 UI | 平台模块已基本独立；Swift Core 仍有 Foundation、SQLite、Security 和进程依赖 | 抽 Platform Contract，再逐项迁移可移植规则 |
| 多 Host | macOS Swift、Windows TypeScript 已有不同能力 | 每个能力显式声明，缺失时拒绝而不是模拟 |
| 可扩展 | Pack、Tool、Skill、Automation 均已存在 | 统一 Extension Manifest、Tool schema 和权限模型 |
| SDK | `DravionKit` 面向平台设备，和桌面核心耦合较深 | 拆 Protocol Client 与 Execution Host |
| 独立 Runtime | 服务端 Runtime Host 与桌面 Embedded Runtime 已有雏形 | 先完成配置、健康检查和协议客户端，再独立部署 |

## 不变量

1. 同一个任务只有一个调度权威。
2. 同一种业务状态只有一个可写来源，其他位置只存投影。
3. Host 能力是声明，不是授权。
4. 未声明、未知或过期能力不能满足硬要求。
5. 外部调用未确认结束时不得重放。
6. 协议新增字段必须有默认值、兼容窗口或明确版本升级。
7. 迁移期间现有桌面功能和数据不可丢。
8. 文档未实现的能力只写目标，不写成现状。
