# D2 验证记录

本轮没有运行 MySQL 实例。下列编译、单元测试和文件比较证据不能替代数据库迁移验证。

## 编译与不依赖数据库的单元测试

在 `platforms/admin/scaffold-system` 执行 `mvn -o -pl scaffold-admin -am test-compile -DskipTests`，退出 0，Maven 耗时 3.199 秒，编译 23 个测试源文件；包含新增迁移回归。

执行 `mvn -o -pl scaffold-framework -am test`，外部进程组硬超时 60 秒。实际退出 0，Maven 耗时 2.139 秒；common 4 项、framework 13 项全部通过。

```text
TenantContextTest: Tests run: 1, Failures: 0, Errors: 0, Skipped: 0
JwtServiceTest: Tests run: 12, Failures: 0, Errors: 0, Skipped: 0
scaffold-common: SUCCESS
scaffold-framework: SUCCESS
BUILD SUCCESS
```

原始输出临时保存在 `/private/tmp/dravion-admin-framework-tests.log`；可能被清理，关键结果已保留在本文件。

## 环境阻断

`docker version --format '{{.Server.Version}}'` 退出 1，Docker socket `unix:///Users/dragonfly/.docker/run/docker.sock` 返回 permission denied。没有创建一次性 MySQL 容器，没有运行新增数据库用例，没有通过本机 mysqld 等替代路径规避拒绝。

## 旧迁移保持不变

用 Python 将工作区文件字节与 `git show HEAD:<路径>` 比较，V1–V8 共 8 个文件全部一致。SHA-256 如下，可独立复核。

```text
V1__init_schema.sql 711569ed9577eb43d02e6be954063c0301c1dc3a9b9767ea480e3f2298d52cea
V2__seed_data.sql 2df184768c21b7df72b3213cb96b94a9b38200a993ff67a6219e91330486eecc
V3__tenancy.sql 2ee5d9b524f81a4331ef2a84d48ab544ac60b87bd58cbb612c0c516b1fbb6c4c
V4__tenancy_seed.sql 265f93458ed4ee43c2e83b032c5400248eebf07dce96991d3770fc4ab118a880
V5__approval_permissions.sql d7fec7c7def0b54a730fbaa9fa3734672282ef38cfde8e1600dd169362a77ebe
V6__tenant_admin.sql 5f8624453b387dcd846b3079cefcd61caf266b22245f0b64a55542807cced9bf
V7__connection_automation_permissions.sql b148a6602d2e4b917e6ca677a387ff6d466a38e07cfa66e579da3e5ffbf1d28d
V8__workbench_menus.sql 787f288a4c4c11c656d0f99adcfbc9887d065ad800efb08698a2a29a5c0cef88
```
