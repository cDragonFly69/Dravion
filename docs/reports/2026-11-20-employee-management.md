# 员工管理目录与资料页改版报告

日期：2026-11-20。范围：员工管理入口、目录、资料与配置。状态：实现、最终包验收、Mac 安装及重新打开均已完成。

## 1. 结论

员工管理已改为先查看团队目录、再按需打开员工资料，并已随正式版本安装和重新打开，原有业务数据保留。

## 2. 做完了什么

### 打开后先看员工和工作状态

旧页面一进入就选中员工并展示长配置表单，浏览团队和修改配置混在一起。现在默认打开普通员工目录，集中展示名字、职责、分组、工作状态、当前进展与模型连接；选择员工后才打开资料，新增员工也必须明确点击入口。

搜索覆盖名字、职责、分组、连接和模型，可与分组、状态筛选组合使用。无匹配结果时提供清除筛选；从资料返回目录时保留原筛选。页面与功能导航统一使用“员工管理”名称，私人 Bot 继续独立管理。

目录使用紧凑行高、细分隔与中性浅深色，保留状态文字及必要的颜色提示。资料标签在表单滚动时固定在顶部，窄窗口继续保留员工和工作状态等主要信息。

工作状态复用现有 employeeActivity 投影，区分工作中、待处理、排队、空闲、暂停与停用。暂停或停用影响接收新工作的资格，不能遮住仍在运行或执行未确认的工作；目录同时保留这两类信息。值班与倡议仍由原组件承载，放在可展开的区域中。

### 资料与配置按任务分开

选择员工默认显示概览，先看当前或最近工作、接收工作状态、模型连接、默认项目、工作时间、记忆技能和账号额度。工作记录通过既有 openThread 定位原会话；不在当前列表中的会话明确显示不可打开。

需要修改时进入对应标签。“配置”管理身份、职责、模型与运行限制；“工作安排”保留项目、工作时段和值班设置；“记忆与技能”使用原员工记忆及技能入口。同一员工资料内切换标签保留未保存的表单草稿，方向键及 Home／End 可以切换标签，隐藏表单不会因切换而提交。

保存继续调用原有命令与宿主校验，失败保留错误及草稿。已移除的员工显示资料不可用，不能退化成新增表单。暂停、停用、模型时段、文件权限和私人 Bot 边界沿用原规则，页面改版没有新增调度器或业务数据权威。

新增员工已创建、但分组保存失败时，同一表单中的重试沿用原员工 ID 更新资料，再次保存分组，不重复创建员工。失败仍明确显示，只有分组保存成功后才进入该员工资料页。

### 验证改为实际交互

旧的静态页面断言已替换为十一项真实渲染交互测试，覆盖默认目录、组合筛选、未确认状态、资料返回、草稿和保存、失败反馈、键盘、原会话导航、员工移除、显式新增及创建后分组失败重试。原有三十三项值班测试继续保留，五份既有 smoke 脚本已适配新的资料入口。

主要实现位于 `apps/desktop-client/renderer/employees.tsx`、`apps/desktop-client/renderer/people.tsx` 和 `apps/desktop-client/renderer/employee-management.css`，功能标签由 `apps/desktop-client/renderer/DravionExtension.tsx` 提供。本轮只复用已有组件、状态和命令，没有新增第三方源码。

## 3. 验收范围

本轮功能、最终签名包验收与 Mac 安装已完成，没有等待用户决定的事项。Windows／Linux 实机和真实模型调用不在本轮验收范围内，不能由本次结果推定通过。

浏览器验收使用最终签名包提取的 renderer、隔离员工和合成执行器，没有使用用户业务数据或调用真实模型。截图展示包内界面在隔离程序中的结果，不是用户的日常账号窗口；正式安装与重新打开另有签名、进程及数据保留记录证明。旧安装包仅用于改版前对照。

## 4. 证据

证据保存在 `docs/reports/assets/2026-11-20-employee-management/`。测试记录、最终包与源码关联、截图和安装后复核均已归档；各组验证用途不同，数量不相加为独立新增测试总数。

| 验证 | 最终结果 | 永久证据 |
| --- | --- | --- |
| 员工与值班渲染交互 | 2 个文件、44 项通过，其中员工 11 项、值班 33 项；执行耗时 0.876 秒 | [执行记录](assets/2026-11-20-employee-management/renderer-validation.json) |
| 桌面类型检查 | 通过，耗时 2.281 秒 | [执行记录](assets/2026-11-20-employee-management/renderer-validation.json) |
| 根目录 npm run verify | 1,486 项通过、1 项跳过；总耗时 27.252 秒，进程组硬上限 60 秒 | [执行记录](assets/2026-11-20-employee-management/repository-validation-final/verification.json)、[完整日志](assets/2026-11-20-employee-management/repository-validation-final/repository-validation.txt) |
| 最终包源码一致性 | 4,048 个构建输入一致，包含本轮最终变更 | [包内实现关联](assets/2026-11-20-employee-management/package-inclusion.json) |

此前清理构建目录后缺少 `apps/desktop-client/.build/native-build.json`，导致九项验证失败；原生构建恢复该记录后，整库重跑已通过。原[失败日志](assets/2026-11-20-employee-management/repository-validation/repository-validation.txt)保留用于追溯，没有删除失败或放宽校验。

[最终包浏览器记录](assets/2026-11-20-employee-management/browser-checks.json)通过三组检查：普通员工目录与真实状态，组合筛选、资料标签及原命令保存，以及原会话导航、显式新增和窄窗口。该轮包含八位合成员工，验证了浅深色、800 px 窄窗口及减少动态模式；页面异常与外部请求均为空，真实模型调用为零。

最终 renderer SHA-256 为 `0b32dced4c6df11864ae772aaf7e53d84a03046328d02421be982fc2c36b8060`。[安装后复核](assets/2026-11-20-employee-management/installed-verification.json)直接读取已安装包中的 183 个界面资源计算组合指纹，确认与上述浏览器验收完全一致。

下面两张图使用同一组合成员展示改版前后。改版前取自旧安装包的 renderer，其 SHA-256 为 `a46cdd1f9595d2ae17e476cb3f691f07a13da1ead5a9d5a93a1d82ccca1577b0`，见[对照记录](assets/2026-11-20-employee-management/baseline-checks.json)；所有改版后截图均已由最终签名包重新验收生成。

![改版前：进入员工页面就打开选中员工的长配置表单](assets/2026-11-20-employee-management/before-light.png)

![最终包改版后：先显示员工目录、筛选和实际工作状态](assets/2026-11-20-employee-management/directory-light.png)

资料页和窄窗口另有独立截图，可核对分层和实际宽度下的内容排列：[浅色概览](assets/2026-11-20-employee-management/profile-light.png)、[深色概览](assets/2026-11-20-employee-management/profile-dark.png)、[深色目录](assets/2026-11-20-employee-management/directory-dark.png)、[深色配置](assets/2026-11-20-employee-management/configuration-dark.png)、[窄窗口目录](assets/2026-11-20-employee-management/directory-narrow.png)与[窄窗口配置](assets/2026-11-20-employee-management/configuration-narrow.png)。这些图片展示隔离样本，不是用户的日常账号窗口。

[最终清理记录](assets/2026-11-20-employee-management/browser-cleanup.json)与[对照清理记录](assets/2026-11-20-employee-management/baseline-cleanup.json)均确认本次浏览器已断开，服务和运行时已关闭，临时业务夹具已删除。验收脚本 `apps/desktop-client/scripts/smoke-employee-management.ts` 复用现有 WorkspaceRuntime、host 与 Playwright，并在退出时执行清理。

Dravion 0.1.0、构建 `20261120163905` 已安装到 `/Applications/Dravion.app` 并重新打开。正式安装复用另一聊天的[永久安装记录](assets/2026-11-20-sidebar-bot-appearance/package-final/install.json)，本会话只读等待并核验同一签名包，没有重复安装或向另一聊天发消息。

[安装后只读复核](assets/2026-11-20-employee-management/installed-verification.json)确认严格签名通过，主进程和原生宿主正在运行且没有调试参数，ASAR 和原生宿主哈希均与验收包相同。安装前后消息、配置、任务、知识库及产物指纹保持一致，业务权威为 Workspace，安装器没有写入应用数据。

[最终复核记录](assets/2026-11-20-employee-management/final-review.json)确认八个本轮关键输入仍与打包指纹一致，差异检查和浏览器清理通过，并固定八张前后对照及最终界面截图的哈希。

## 5. 自己复核

在本机 Mac 上可以先核对安装版本、签名和产物哈希。下列命令只读已安装文件及永久记录，预期版本为 0.1.0、构建为 `20261120163905`，哈希应与安装后复核记录一致。

```sh
cd /Users/dragonfly/codeproject/Dravion
/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' /Applications/Dravion.app/Contents/Info.plist
/usr/libexec/PlistBuddy -c 'Print :CFBundleVersion' /Applications/Dravion.app/Contents/Info.plist
codesign --verify --deep --strict /Applications/Dravion.app
shasum -a 256 /Applications/Dravion.app/Contents/Resources/app.asar \
  '/Applications/Dravion.app/Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost'
python3 -m json.tool docs/reports/assets/2026-11-20-employee-management/installed-verification.json
python3 -m json.tool docs/reports/assets/2026-11-20-employee-management/browser-checks.json
python3 -m json.tool docs/reports/assets/2026-11-20-employee-management/browser-cleanup.json
```

界面复核可以打开“员工管理”，组合搜索与筛选后选择员工，在概览打开原工作会话；再切换配置和记忆标签，确认草稿保留。新增及保存会修改所选工作区，自动化复核应使用下列隔离测试。

测试前需要本仓依赖、Xcode 和既有集成测试环境已就绪。如果构建清理已移除原生构建记录，先运行 `npm run build:native -w @dravion/desktop-client` 重新生成。根目录验证复用已有脚本，员工和值班测试及类型检查逐组执行，每个进程组限时 60 秒；新日志写入临时目录，不覆盖交付证据。

```sh
cd /Users/dragonfly/codeproject/Dravion
employee_review_root=$(mktemp -d "${TMPDIR:-/tmp}/dravion-employee-review.XXXXXX")
python3 scripts/verify-dsh-desktop.py --suite repository --evidence-dir "$employee_review_root/repository"
EMPLOYEE_REVIEW_ROOT="$employee_review_root" python3 - <<'PY'
import os, signal, subprocess
from pathlib import Path

commands = [
    ("employee-and-duty", ["node", "../../node_modules/vitest/vitest.mjs", "run", "--config", "renderer/duty.vitest.config.ts"]),
    ("desktop-typecheck", ["npm", "run", "typecheck"]),
]
for name, command in commands:
    log = Path(os.environ["EMPLOYEE_REVIEW_ROOT"]) / (name + ".txt")
    with log.open("w") as output:
        child = subprocess.Popen(command, cwd="apps/desktop-client", stdout=output,
                                 stderr=subprocess.STDOUT, start_new_session=True)
        try:
            code = child.wait(timeout=60)
        except subprocess.TimeoutExpired:
            os.killpg(child.pid, signal.SIGKILL)
            child.wait()
            raise
    print(name, "exit", code, log)
    if code:
        raise SystemExit(code)
PY
```

## 6. 参考

本轮细化长期员工、既有功能保留、会话导航与统一桌面的要求，原身份和运行边界继续有效。需求、实施状态和来源可从以下记录追溯。

- [本轮需求](../requirements.md)、[U 阶段实施记录](../milestones/U-universal-desktop.md#employee-management-20261120)及[来源登记](../source-provenance.md#employee-management-reuse-20261120)。
- [员工工作状态与会话交接报告](2026-11-19-employee-workbench.md)、[员工多会话报告](2026-11-16-employee-conversations.md)及[报告规范](../reporting.md)。
- [架构](../architecture.md)与[已定决策](../decisions.md)，包括 R96 对应的 ADR-070 单一工作区宿主边界。
