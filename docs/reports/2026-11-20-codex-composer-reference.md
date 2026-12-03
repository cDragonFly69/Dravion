# 输入区、侧栏底部与原生客户端调查报告

日期：2026-11-20。范围：U 桌面输入区、侧栏底部与本机客户端调查。状态：实现、验收、安装及重新打开均已完成。

## 1. 结论

完全访问、排队消息、文件修改汇总，以及侧栏去重和底部账号区均已完成，并通过包内界面的隔离浏览器验收。本机 Codex、Claude 调查及 Muyu 布局观察已完成。

Dravion 0.1.0、构建 `20261120153038` 已安装到 `/Applications/Dravion.app` 并重新打开。安装包通过严格签名检查，主进程与原生宿主正常启动且没有调试参数，安装前后的业务数据指纹一致；当前业务权威仍为 Workspace。

## 2. 做完了什么

完全访问改为透明底、细线盾牌和橙金文字，沿用既有审批模式及执行器权限边界。队列紧贴输入框上沿，长正文单行截断，删除直接可见，编辑放在更多菜单里；不支持的重启菜单已隐藏。

文件修改汇总居中显示，绿色表示新增行、红色表示删除行，点击同一个入口打开对应轮次的差异。统计复用真实文件回执及已有 diff，缺少行数时保持未知，只取得部分差异时显示提示；新轮次没有文件改动时清除旧摘要。截图中的“26 个文件已更改 +786 -76”只用于排版参考。

原排队 HTTP 入口会返回未实现错误，本轮已接回 Workspace 的现有队列。删除在同一次操作中校验会话、排队状态和空闲调用，拒绝已经运行或由项目调度的条目。编辑只有在取消原排队成功后才恢复草稿，避免把未取消的消息又放回输入框。

Bot 与群聊的“停止并继续”复用现有停止接口，携带当前轮次及目标队列标识；目标已出队时拒绝过期操作，确认原调用停止后才继续下一条。这是停止后推进队列，界面没有把它标成不中断的原生引导。

### 侧栏去重与底部账号区

左侧深色竖栏的重复登录箭头已从代码移除，设置按入口身份固定在底部。浅色侧栏底部改用紧凑连接卡，下面显示头像、用户名、真实工作区与版本菜单；原来的本地插件、Dravion 功能两行和大应用胶囊移除。连接卡打开现有模型页，版本菜单保留本地插件、应用、员工、额度和设置入口。

账号信息共用现有快照订阅和原账号菜单。Claude 状态判断抽为共享函数，Codex 登录结果仅应用于同一 connectionID；CLI 可用或状态未知不会显示为已登录。页面不编造套餐，也不把当前版本称为已核实的最新版本。

代码位于 `apps/desktop-client/renderer/MuseActivityRail.tsx`、`apps/desktop-client/renderer/DravionSidebarFooter.tsx` 和 `apps/desktop-client/shared/connection-status.ts`。连接状态测试、侧栏回归、桌面类型检查和包内界面的浏览器操作均已通过，相关源码与最终安装包的构建输入一致。

布局参考来自对本机 Muyu 2.0.1 的 CUA 只读窗口观察：底部浅灰账号卡展示提供方、截断账号标识和实际状态，下方左侧是用户信息，右侧是版本及更新状态。Dravion 只借鉴布局，展示自己的工作区和已知版本，没有复制参考应用的私有代码、素材、个人邮箱、姓名或终端内容。

### 本机 Codex、Claude 调查得到什么

调查针对本机 Codex 26.1111.71025（构建 28661）和 Claude 6.6395.1。本机 Codex 的应用目录名为 ChatGPT.app，以 `com.openai.codex` 标识确认身份；以下发现只适用于记录的安装版本与文件指纹。

Codex 的原生引导向活动轮次追加输入，发送前核对目标轮次，回执区分已接受与结果未知。排队消息则保留发送时的目录、权限、执行主机和附件等快照，编辑时还处理草稿并发变化。Claude 的“立即发送”存在停止当前回复、开始新回复或下一步读取等不同分支，不能把所有入口都理解为不中断引导。

子 agent 的触发和展示可以分成以下步骤理解。请求表达委派意图，工具权限决定能否执行，原生运行时的结果证明是否真的创建了子任务。

| 客户端 | 委派如何发生 | 界面凭什么显示子任务 |
| --- | --- | --- |
| Codex | 用户或项目／技能指令提出委派，运行时开放多 Agent 工具后，由模型调用原生创建工具 | 原生事件提供父子线程身份，以及创建、跟进、等待和结束状态 |
| Claude | 主 Claude 根据任务或明确请求调用 Agent 工具；旧 Task 名称保留兼容，调用受工具表和权限限制 | Agent 结果与任务系统事件提供任务身份，并关联到父工具调用 |

Dravion 当前能显示部分 Codex 原生子 agent 事件，但这不等于工具已启用或本机已实际创建子任务。所查 Claude 订阅路径只暴露 Read、Glob、Grep、Edit、Write 和 Bash，尚未开放 Agent／Task，也未保留专用父子任务关联。原生子 agent 与 Dravion 的员工分工仍是不同机制。

权限文案也有范围差异：Codex 所查 Full access 分支涉及文件与网络，Claude 所查小模块表达的是网络范围。Dravion 改用完全访问文字后，实际能力仍由原权限与执行器决定。文件差异同样以原生事件及真实 diff 为准，单次写入成功不能证明完整轮次差异已经取得。

## 3. 能力与验收边界

原生引导与子 agent 属于本轮调查范围，调查不自动授权扩大执行器工具或权限。所查 Codex 适配器支持启动与中断，尚未接入活动轮次追加输入；当前“停止并继续”按其实际行为命名。Claude 订阅路径的 Agent／Task 也保持现有工具表边界，本轮没有承诺开放这些能力。

本轮没有实际操作 Codex／Claude 的队列、权限、引导或子 agent，也未调用真实模型。静态调查不能证明用户账号已启用相关功能；Muyu 的只读窗口观察也不证明 Dravion 连接已登录。本机 Codex 与公开协议的部分事件名仍需按版本区分，Windows／Linux 实机未纳入本批已验范围。

本报告截图来自实际 App 包内的 renderer，在隔离夹具和浏览器验收程序中运行；图中的账号、消息与调用均为合成样本。安装与实际启动另由文件、签名、进程和数据保留记录证明，截图不展示用户的日常账号窗口。

## 4. 证据

本轮永久证据保存在 `docs/reports/assets/2026-11-20-codex-composer-reference/`。最终全量验证和针对性检查如下，各组覆盖有重叠，不能相加为独立新增测试总数。

| 验证 | 结果 | 永久记录 |
| --- | --- | --- |
| 根目录 `npm run verify` | 1,489 项通过、1 项跳过；总耗时 29.081 秒，进程组硬上限 60 秒 | [执行记录](assets/2026-11-20-codex-composer-reference/repository-final/verification.json)、[完整日志](assets/2026-11-20-codex-composer-reference/repository-final/repository-validation.txt) |
| 桌面后端最终重跑 | 1,201 项通过、50 项跳过；总耗时 16.04 秒，进程组硬上限 60 秒 | [执行记录](assets/2026-11-20-codex-composer-reference/backend-final-retry.json)、[完整日志](assets/2026-11-20-codex-composer-reference/backend-final-retry.txt) |
| renderer 通知与输入区回归 | 23 文件、399 项通过；测试耗时 2.19 秒 | [日志](assets/2026-11-20-codex-composer-reference/renderer-final.log) |
| 连接状态判断 | 1 文件、10 项通过；193 ms | [日志](assets/2026-11-20-codex-composer-reference/connection-status-tests.txt) |
| 侧栏回归 | 2 文件、47 项通过；1.35 秒 | [日志](assets/2026-11-20-codex-composer-reference/sidebar-regression.txt) |
| 完整桌面类型检查 | 通过 | [日志](assets/2026-11-20-codex-composer-reference/sidebar-typecheck.txt) |

最终构建的 4,036 个源码输入在验证后仍与打包时记录一致，[源码复核](assets/2026-11-20-codex-composer-reference/packaged-20261120153038/source-after-verification.json)没有差异。[本轮差异检查](assets/2026-11-20-codex-composer-reference/diff-check-final.json)覆盖 34 个相关文件，没有空白格式问题。

构建 `20261120152114` 的 renderer 从实际 App 包提取后，通过[五组浏览器检查](assets/2026-11-20-codex-composer-reference/packaged-20261120152114/browser-checks.json)，[执行记录](assets/2026-11-20-codex-composer-reference/packaged-20261120152114/browser-smoke.json)耗时 4.703 秒。最终构建 `20261120153038` 的 renderer 字节与其完全一致，因此沿用这组验收和截图；[最终包关联记录](assets/2026-11-20-codex-composer-reference/packaged-20261120153038/package-reference.json)同时确认 34 个相关源码文件匹配。

两个包与浏览器记录的 renderer SHA-256 均为 `a46cdd1f9595d2ae17e476cb3f691f07a13da1ead5a9d5a93a1d82ccca1577b0`。浏览器检查确认重复登录箭头消失、设置贴底、连接卡打开模型页、版本菜单七项及原账号菜单可用；实际点击本地插件和连接应用进入不同页面。深色 OpenAI 图标已反色，窄窗口侧栏无溢出。

两次调用均来自合成执行器，真实模型调用为零，页面异常及外部请求均为空。浅色与深色完全访问文字对比度分别为 5.37:1 和 7.84:1，背景均透明；950 px 高视口内，输入框底部位于 934 px。

以下浅深色细节图展示包内界面的配色、紧贴输入框的队列和居中文件汇总，图中内容为隔离样本。完整视图与操作证据另见[浅色全图](assets/2026-11-20-codex-composer-reference/packaged-20261120152114/composer-light.png)、[深色全图](assets/2026-11-20-codex-composer-reference/packaged-20261120152114/composer-dark.png)、[窄窗口](assets/2026-11-20-codex-composer-reference/packaged-20261120152114/composer-narrow.png)和[文件差异](assets/2026-11-20-codex-composer-reference/packaged-20261120152114/file-diff.png)。

![浅色输入区：透明底完全访问、贴边队列与居中文件汇总](assets/2026-11-20-codex-composer-reference/packaged-20261120152114/composer-light-detail.png)

![深色输入区：橙金文字、贴边队列与增删行数](assets/2026-11-20-codex-composer-reference/packaged-20261120152114/composer-dark-detail.png)

侧栏截图同样来自包内 renderer 与隔离数据，展示连接卡、用户与工作区以及版本菜单。浅色图如下，另有[深色侧栏](assets/2026-11-20-codex-composer-reference/packaged-20261120152114/sidebar-dark.png)和[版本菜单](assets/2026-11-20-codex-composer-reference/packaged-20261120152114/sidebar-menu.png)。

![浅色侧栏底部的连接卡、用户信息与版本入口](assets/2026-11-20-codex-composer-reference/packaged-20261120152114/sidebar-light.png)

[浏览器清理记录](assets/2026-11-20-codex-composer-reference/packaged-20261120152114/browser-cleanup.json)确认本次 Chrome 已断开，server 与 Runtime 已关闭，临时夹具目录已删除。

正式构建与安装复用共享交付的[构建记录](assets/2026-11-20-dsh-completion/package-final-v2/build.json)和[安装记录](assets/2026-11-20-dsh-completion/package-final-v2/install.json)，本轮没有重复安装。安装前后消息、配置、任务、知识与产物指纹一致，安装器未写入应用数据；共享最终包另通过[七组 Electron GUI 验收](assets/2026-11-20-dsh-completion/gui-packaged-v2/summary.json)，作为补充证据。

[安装后只读复核](assets/2026-11-20-codex-composer-reference/installed-app-verification.json)确认 `/Applications/Dravion.app` 为 0.1.0／`20261120153038`，严格签名通过，归档与原生宿主哈希均匹配候选包。记录时主进程 PID 为 81072、原生宿主 PID 为 81159，没有调试参数；这些 PID 只表示当次启动记录。共享交付的[实际窗口观察](assets/2026-11-20-dsh-completion/package-final-v2/installed-runtime.json)也确认窗口已打开，检查只读且未导出个人界面内容。

[原生调查摘要](assets/2026-11-20-codex-composer-reference/native-app-analysis.json)记录 REA 6.8.0 的三份容器清单，以及 Craft 0.6.1 的八次单文件分析。调查有界读取 31 个资源，11 个相关源码分支承担事实依据；选定资源的声明哈希均核对一致。资源读取由独立 ASAR 偏移读取器完成，未把它写成 REA 执行了提取。

Codex 和 Claude 主包分别存在 7 项、8 项原生扩展的声明与实际字节差异，工具按不可信观察保留，没有判定原因或算作严格校验通过；Claude ion 包没有此类差异。REA 的 complete 只代表清单子步骤，Craft 的 complete 各只覆盖一个输入文件，均不代表完整应用理解或运行成功。

Codex／Claude 静态调查未读取账号、用户配置、会话、数据库或凭据，也未复制私有源码和素材进产品。31 个提取资源和 8 个 Craft 临时项目已按摘要中的清理记录删除。

[Muyu 侧栏观察](assets/2026-11-20-codex-composer-reference/muyu-sidebar-observation.json)记录当前 2.0.1 包指纹与只读观察范围，没有保留个人账号值、终端内容或参考应用截图。当前 ASAR 与 11 月 19 日 REA／Craft 分析的包不同，旧工具覆盖不延伸到本次安装版本。

## 5. 自己复核

先核对安装版本、签名与两个产物哈希。下列命令只读已安装文件；预期版本为 0.1.0、构建为 `20261120153038`，哈希应与上面的安装后复核记录一致。

```sh
cd /Users/dragonfly/codeproject/Dravion
/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' /Applications/Dravion.app/Contents/Info.plist
/usr/libexec/PlistBuddy -c 'Print :CFBundleVersion' /Applications/Dravion.app/Contents/Info.plist
codesign --verify --deep --strict /Applications/Dravion.app
shasum -a 256 /Applications/Dravion.app/Contents/Resources/app.asar \
  '/Applications/Dravion.app/Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost'
python3 -m json.tool docs/reports/assets/2026-11-20-codex-composer-reference/installed-app-verification.json
```

需要重跑测试时，先确保仓库依赖和现有测试环境已就绪。根目录验证复用已有脚本；桌面后端、renderer、侧栏和类型检查逐组执行，每组均保留 60 秒硬上限。新输出写入临时目录，不覆盖本轮永久证据。

```sh
cd /Users/dragonfly/codeproject/Dravion
review_root=$(mktemp -d "${TMPDIR:-/tmp}/dravion-composer-review.XXXXXX")
python3 scripts/verify-dsh-desktop.py --suite repository --evidence-dir "$review_root/repository"
COMPOSER_REVIEW_ROOT="$review_root" python3 - <<'PY'
import os, signal, subprocess
from pathlib import Path

for suite in ("test", "test:notices", "test:sidebar", "typecheck"):
    log = Path(os.environ["COMPOSER_REVIEW_ROOT"]) / (suite.replace(":", "-") + ".txt")
    with log.open("w") as output:
        child = subprocess.Popen(["npm", "run", suite, "-w", "@dravion/desktop-client"],
                                 stdout=output, stderr=subprocess.STDOUT, start_new_session=True)
        try:
            code = child.wait(timeout=60)
        except subprocess.TimeoutExpired:
            os.killpg(child.pid, signal.SIGKILL)
            child.wait()
            raise
    print(suite, "exit", code, log)
    if code:
        raise SystemExit(code)
PY
```

浏览器复核需要本机 Chrome。下面从当前已安装包单独提取 renderer，再运行同一隔离验收脚本；脚本使用合成执行器，结束时关闭本次浏览器、服务与运行时并删除业务夹具。提取文件和新截图保留在独立临时目录，便于查看；若安装版本已变化，这次输出只能证明新版本，不能替代历史证据。

```sh
cd /Users/dragonfly/codeproject/Dravion
browser_review_root=$(mktemp -d "${TMPDIR:-/tmp}/dravion-composer-browser.XXXXXX")
COMPOSER_REVIEW_ROOT="$browser_review_root" node --input-type=module <<'JS'
import { listPackage, statFile, extractFile } from '@electron/asar';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';

const archive = '/Applications/Dravion.app/Contents/Resources/app.asar';
const prefix = 'dist/renderer/';
const destination = resolve(process.env.COMPOSER_REVIEW_ROOT, 'renderer');
for (const entry of listPackage(archive)) {
  const path = entry.replace(/^\//, '');
  if (!path.startsWith(prefix) || statFile(archive, path).files) continue;
  const target = resolve(destination, path.slice(prefix.length));
  if (!target.startsWith(destination + sep)) throw new Error('包内路径越界');
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, extractFile(archive, path));
}
JS
DRAVION_SMOKE_RENDERER="$browser_review_root/renderer" \
DRAVION_SMOKE_OUTPUT="$browser_review_root/evidence" \
  node --import tsx apps/desktop-client/scripts/smoke-codex-composer-reference.ts
python3 -m json.tool "$browser_review_root/evidence/browser-cleanup.json"
```

## 6. 参考

本轮继续使用既有队列和唯一业务宿主，来源登记区分许可源码复用与私有应用行为调查。实现状态、协议边界和原始摘要可从以下记录追溯。

- [本轮需求](../requirements.md)与 [U 阶段记录](../milestones/U-universal-desktop.md#codex-composer-reference-20261120)。
- [架构与宿主边界](../architecture.md)、[已定决策](../decisions.md)及[源码来源登记](../source-provenance.md)。
- [上一批聊天反馈报告](2026-11-20-chat-native-feedback.md)与[报告规范](../reporting.md)。

本轮文档只记录这次输入区、侧栏截图要求与客户端调查，共享工作区的其他改动保留其各自交付范围。
