# 桌面读取性能与翻译调查报告

日期：2026-11-20。范围：宿主数据与知识读取、翻译进度查询、Muyu 翻译静态调查。状态：实现、专项与整库验证、最终包界面验收、Mac 安装及重新打开均已完成。

## 1. 结论

桌面读取与翻译进度修复已通过最终包验收并安装，原有业务数据保留，Muyu 翻译专项静态调查也已完成。

## 2. 已完成的修改与调查

### 页面取数减少重复解析

原快照在读取不同对象类型和会话时，反复取出同一批数据、解析内容；知识页每次快照也重复读取并验证知识记录。现在按数据库读取版本保存可丢弃的内存投影，同一版本只分组和解析一次，返回值另行复制，避免调用方修改缓存。

读取版本由原数据库提供，包含本进程的分类写入计数、事务回滚计数和 SQLite 外部提交版本。知识仍从经过校验的原记录构建，写入、删除、回滚及外部提交后重新读取；Workspace 仍是唯一业务权威，没有新增可写数据库。

在同一真实工作区的只读采样中，普通知识总数均为 3,011，投影消息均为 302。下表分别列出首个样本与后续两次重复读取，单位为毫秒；这些数值不代表启动时间或点击到页面显示的端到端延迟。

| 读取范围 | 修改前首个样本 | 最终首个样本 | 修改前后续两次 | 最终后续两次 |
| --- | ---: | ---: | ---: | ---: |
| 知识读取 | 3,204.515 | 495.126 | 537.794–544.091 | 0.244–0.326 |
| 工作区快照 | 593.121 | 60.094 | 618.556–643.272 | 13.223–13.863 |

首个样本的桌面对象整批读取从 17 次降为 1 次，旧消息整批读取从 39 次降为 1 次；后续未变化样本不再执行这两项整批读取。其他工作记录读取仍存在，投影和未变化差异计算也仍有成本，不能把上述改善理解为全部加载耗时已消除。

修改前快照为 5,913,550 字节，最终为 5,913,544 字节。两轮采样间后台仍在运行，聚合结果相差 6 字节；条数相同不等于所有业务字节一致，本轮没有冻结全部业务状态。永久记录只保留耗时、计数和源码指纹，没有复制用户数据库或消息正文。

### 首次搜索不再构建昂贵的字符索引

最初将 trigram 索引延后到首次搜索，只解决了浏览时的等待。随后专项采样发现，一次无匹配搜索首次仍需 2,151.211 毫秒；最终改为在已校验、预处理的字段上使用原生字符串字面匹配，同类首次搜索为 2.803 毫秒。

搜索继续使用原来的关键词、标题／标签／正文权重、时间排序、过滤和分页；没有新增搜索服务。最终样本的重复搜索为 2.480–2.901 毫秒，而延迟建索引方案的第二次为 0.619 毫秒，因此本轮证明的是消除了这组样本的首次索引阻塞，并非每种查询都更快。

### 翻译进度可恢复，局部读取不再牵动全局刷新

原翻译进度轮询属于读取，却走了全部翻译命令共用的变化通知；前端收到通知后重新获取完整快照。知识查询也存在类似的刷新扩散。现在宿主运行时和 HTTP 层共同使用一份只读命令清单，读取直接返回结果，不通知全局变化、不刷新执行准入，也不触发 HTTP 全局刷新；真正修改状态的命令保持原行为。

原先一次网络或解析错误会停止轮询，而界面仍保留“正在翻译”。现在读取错误和模型执行状态分别显示，并提供“重新读取进度”：继续查询原翻译 ID，读取到完成状态后恢复译文操作。专项界面测试确认请求序列为一次 `translation.request`、两次 `translation.get`，没有第二次模型任务；输入改变及组件卸载后旧响应也不会覆盖新内容。

默认关闭翻译、输入先预览再采用、采用后仍需发送、历史回复手动翻译，以及原文关联和严格占位符校验继续保留。现有静态证据没有发现打开应用便自动重翻全部历史的路径，不能把全部桌面迟缓归因于翻译。

### 最终包内页面响应已实测

最终签名包的 renderer 在真实浏览器、HTTP 和 SQLite 链路中完成隔离验收，使用 3,000 条合成知识、39 个会话和 314 条消息。员工目录五次点击为 36.218–92.837 毫秒，知识页保留全库总数和每页 60 条；这组数据没有使用用户业务内容，也没有调用模型或原生 IPC。

| 操作 | 最终包隔离样本耗时 |
| --- | ---: |
| 启动宿主并首次装载知识，不含原生进程 | 347.877 毫秒 |
| renderer 加载到员工导航可用 | 262.306 毫秒 |
| 打开知识页并显示首屏 | 71.290 毫秒 |
| 首次知识搜索并显示匹配结果 | 34.185 毫秒 |
| 点击知识并显示详情 | 255.905 毫秒 |

连续执行六次翻译进度与六次知识列表读取，完整快照刷新次数为零，页面异常和外部请求均为空。另用实际 Electron 应用与 Swift 系统进程完成 Workspace 权威、消息发送、历史重载、取消和文件产物等验收，执行器仍为隔离合成实现；浏览器计时不冒充原生整机启动计时。

### REA 与 Craft 用过，但旧证据不足以证明翻译专项已做完

2026-11-19 的永久记录确认实际使用了 REA 6.8.0 和 Craft Anything 0.6.1。旧 Muyu Craft 调查标为 partial，仅覆盖 12 项，另有 1,130 个已列出文件因限制未读、20,829 个图节点被裁剪；摘要没有翻译语言方向、请求、流式或缓存分支的专项事实与源码指纹。因此不能声称当时已经系统拆解翻译，也不能反推当时完全没见过翻译代码。

本轮已对本机 Muyu 2.0.1 补做翻译专项静态调查。REA 实际执行严格容器检查，独立有界 ASAR 读取选取 11 个资源并增加 1 处直接静态阅读，逐文件验证声明指纹；Craft 实际执行 6 次单文件分析，再人工核对相关控制分支。当前包与旧调查包哈希不同，旧覆盖不能直接延伸到本轮版本。

调查确认了双向语言、发送前翻译、原回复完成后再接收流式译文、进行中去重、原文切换和受保护内容还原。与当前 Dravion 的关系如下；表中功能差异不自动变成本轮实现承诺。

| 行为 | 本轮所查 Muyu | 当前 Dravion |
| --- | --- | --- |
| 输入与历史回复 | 发送前自动翻译；所查回复入口未见 Dravion 的加载时间门槛 | 默认关闭；手动预览并采用；旧回复手动触发 |
| 无需翻译的内容 | 按同语言、无自然语言正文及启发式目标语言判断跳过 | 尚无同类跳过规则，不能据此推定启动瓶颈 |
| 回复结果 | 原回复完成后，通过专用服务 SSE 接收部分译文 | 复用原 Workspace 队列和所选员工，完成后提供译文；尚无部分译文契约 |
| 复用与切换 | 有进行中去重与结果缓存，原文切换不再请求 | 已有按会话、原文、用途、语言及执行身份隔离的复用，原文切换保留 |
| 代码与链接保护 | 还原占位，缺失内容可附加到末尾 | 缺失或重复占位明确拒绝，不降低原校验 |

REA 的 complete 只表示容器清单检查完成，六次 Craft 的 complete 各指一个选定文件，均不代表整包或动态行为全覆盖。本轮没有执行 REA 提取、启动或操作 Muyu、读取账号配置和聊天，也没有调用真实翻译服务；11 个提取资源与 6 个临时 Craft 项目已清理，永久材料未保留私有源码或素材。

## 3. 验收范围与保留边界

本轮源码、专项与整库回归、最终包界面、安装和重开均已完成，没有等待用户补充或决定的事项。交付为 Dravion 0.1.0、构建 `20261120175949`，本报告的响应数字限定于所述路径和样本，不能推定全部操作或所有数据规模都已消除延迟。

| 项目 | 验收范围 |
| --- | --- |
| 读取与页面响应 | 真实库只读测量、最终包 renderer 合成大样本和实际 Electron／Swift 验收分别记录，样本与时间不能混用 |
| 数据保留与安装 | 已安装包匹配验收包，严格签名、进程、消息／配置／任务／知识／产物核对通过 |
| 平台 | 本轮实机为 Mac；Windows／Linux 实机不由本次结果推定通过 |
| 模型质量与参考应用动态性能 | 本轮静态调查未调用真实模型或服务，没有译文质量、真实流延迟或 Muyu 启动耗时结论 |

正式安装后的启动生命周期在 1,669 毫秒记录首次导航可用，1,769 毫秒记录第二次通知；旧安装版对应为 1,651 和 1,753 毫秒。两轮启动条件未受控且结果接近，不能宣称端到端启动大幅提速。读取路径对照和包内页面可用性是本轮主要依据，不以短时 CPU 样本宣称改善。

参考调查里记录的 Dravion 缺陷和源码哈希属于修复前快照，最终实现以本报告所引修复与验证记录为准。语言跳过规则和部分译文显示仍是与 Muyu 的已知差异，不属于本轮已实现功能。

## 4. 永久证据

证据按测量、回归和参考调查分别保存。读取前后各三次样本只能证明本次数据规模与路径的结果，不是全面性能基准；测试组之间不相加为互不重叠的新增用例数。

| 范围 | 已有结果 | 证据 |
| --- | --- | --- |
| 原读取基线与最终读取 | 同一工作区只读，无原生 IPC、启动或浏览器交互计时 | [修改前](assets/2026-11-20-desktop-performance-translation/read-path-before.json)、[最终](assets/2026-11-20-desktop-performance-translation/read-path-final.json) |
| 中间方案与首次搜索定位 | 浏览改善后，首次搜索仍有索引构建阻塞 | [中间读取](assets/2026-11-20-desktop-performance-translation/read-path-after.json)、[搜索修复前](assets/2026-11-20-desktop-performance-translation/search-read-before.json) |
| 最终宿主专项回归 | 8 文件、177 项通过；命令总耗时 4.339 秒，60 秒硬上限 | [执行记录](assets/2026-11-20-desktop-performance-translation/targeted-final-tests.json)、[日志](assets/2026-11-20-desktop-performance-translation/targeted-final-tests.log) |
| 翻译共享逻辑与界面最终回归 | 2 文件、28 项通过；命令总耗时 0.729 秒，60 秒硬上限 | [执行记录](assets/2026-11-20-desktop-performance-translation/translation-ui-final-tests.json)、[日志](assets/2026-11-20-desktop-performance-translation/translation-ui-final-tests.log) |
| 整库最终验证 | 等价执行 npm run verify 内容，测试分四片；118 文件通过、1 文件跳过，1,493 项通过、1 项既有跳过，每个进程组硬上限 60 秒 | [执行记录](assets/2026-11-20-desktop-performance-translation/repository-final/verification.json)、[分片一](assets/2026-11-20-desktop-performance-translation/repository-final/repository-tests-1.txt)、[二](assets/2026-11-20-desktop-performance-translation/repository-final/repository-tests-2.txt)、[三](assets/2026-11-20-desktop-performance-translation/repository-final/repository-tests-3.txt)、[四](assets/2026-11-20-desktop-performance-translation/repository-final/repository-tests-4.txt) |
| 最终包 renderer 交互与响应 | 员工目录、知识首屏／搜索／详情通过；12 次只读查询触发 0 次完整快照刷新 | [包内交互记录](assets/2026-11-20-desktop-performance-translation/packaged-browser/checks.json)、[清理](assets/2026-11-20-desktop-performance-translation/packaged-browser/cleanup.json) |
| 实际 Electron 与 Swift | Workspace 权威等 12 项检查通过，隔离合成执行器；页面、控制台和 HTTP 异常为空 | [验收结果](assets/2026-11-20-desktop-performance-translation/packaged-electron/result.json)、[权威与调用](assets/2026-11-20-desktop-performance-translation/packaged-electron/workspace-authority.json)、[诊断](assets/2026-11-20-desktop-performance-translation/packaged-electron/renderer-diagnostics.json) |
| 构建及安装 | 4,054 个源码输入构建前后一致，严格签名通过；已安装并重新打开，数据保留全部通过 | [最终构建](assets/2026-11-20-desktop-performance-translation/package-final/build.json)、[安装](assets/2026-11-20-desktop-performance-translation/installation.json) |
| 正式应用启动观察 | 首次导航可用 1,651／1,669 毫秒；非受控对照，不作启动提速结论 | [旧安装版](assets/2026-11-20-desktop-performance-translation/installed-startup-before.json)、[安装后](assets/2026-11-20-desktop-performance-translation/installed-startup-after.json) |
| Muyu 翻译专项静态调查 | 工具命令、版本、选定资源指纹、事实、覆盖限制和清理均已归档 | [调查摘要](assets/2026-11-20-desktop-performance-translation/reference-analysis.json) |
| 历史工具使用记录 | 证明 11 月 19 日确实用过工具，并保留当时有限覆盖 | [旧报告](2026-11-19-muyu-muse-integration.md)、[旧工具摘要](assets/2026-11-19-muyu-muse-integration/tool-analysis-summary.json) |

宿主测试覆盖读取缓存独立副本、写入和删除失效、事务回滚、外部提交、知识一致性、查询排序与过滤，以及只读查询不刷新。最终日志仍含 `MaxListenersExceededWarning`，测试退出码为零；保留原始提示，不将其写成已修复。首轮同为 177 项通过的[执行记录](assets/2026-11-20-desktop-performance-translation/targeted-tests.json)和[日志](assets/2026-11-20-desktop-performance-translation/targeted-tests.log)也保留。

下面两张图来自最终包 renderer 的隔离验收，分别展示浅色员工目录和深色知识详情。另存有[深色员工目录](assets/2026-11-20-desktop-performance-translation/packaged-browser/employees-dark.png)与[浅色知识详情](assets/2026-11-20-desktop-performance-translation/packaged-browser/knowledge-light.png)；四张均为合成数据，不展示用户的日常账号内容。

![最终包浅色员工目录：八位隔离验收员工](assets/2026-11-20-desktop-performance-translation/packaged-browser/employees-light.png)

![最终包深色知识详情：三千条合成知识中搜索并打开指定记录](assets/2026-11-20-desktop-performance-translation/packaged-browser/knowledge-dark.png)

实际 Electron 验收另保存[浅色工作区](assets/2026-11-20-desktop-performance-translation/packaged-electron/workspace-authority-light.png)、[深色工作区](assets/2026-11-20-desktop-performance-translation/packaged-electron/workspace-authority-dark.png)与[待处理工作](assets/2026-11-20-desktop-performance-translation/packaged-electron/workspace-pending-work.png)，对应真实 Swift 系统进程和合成执行器。[输入指纹](assets/2026-11-20-desktop-performance-translation/packaged-electron/runner-inputs.json)固定验收程序及应用可执行文件，[退出记录](assets/2026-11-20-desktop-performance-translation/packaged-electron/fixture-cleanup.json)确认进程正常结束、隔离业务目录删除。

最终包的源码组合 SHA-256 为 `0d2e71c6fddf474d9e5eb248f2fcac4c04651c2b130a650178596f33bed4a3df`，[构建前](assets/2026-11-20-desktop-performance-translation/package-final/source-before-build.json)与[构建后](assets/2026-11-20-desktop-performance-translation/package-final/source-after-build.json)清单一致；[收尾只读复核](assets/2026-11-20-desktop-performance-translation/final-source.json)的当前 4,054 个输入也全部匹配。读取测量所记五个实现指纹均包含于该包，界面验收 renderer 指纹为 `c668a44d11dbbc9c34171a789d9310ed6ac38e3ef0cbd73f6b0ff26686611a34`。

已安装 `/Applications/Dravion.app` 为 0.1.0／`20261120175949`，ASAR 和原生宿主哈希均匹配最终包。安装记录确认原应用正常退出，新版主进程与原生宿主运行且无调试参数；消息数 314、任务数 136，以及消息、配置、知识与产物指纹保持，全部 preserved 检查为 true。安装器没有写入业务数据，数据权威仍为 Workspace。

首次整库验证因架构清单过期以及缺少 `apps/desktop-client/.build/native-build.json` 而失败，后者影响九项原生集成测试。更新清单并通过完整构建恢复原生元数据后，全组重新验证通过；没有改成跳过或放宽断言。[首次记录](assets/2026-11-20-desktop-performance-translation/repository-verification/verification.json)与[架构提示](assets/2026-11-20-desktop-performance-translation/repository-verification/check-architecture.txt)保留原失败。

首次打包的输出目录处于未忽略的输入扫描范围，生成的 943 个文件被算成输入变化，因此候选被拒绝。[拒绝记录](assets/2026-11-20-desktop-performance-translation/package/rejection.json)确认原有源码未变；将输出移入既有忽略目录后重打通过。早期界面脚本还曾将知识按钮匹配为两个元素，改用唯一记录定位后通过，原[选择器失败日志](assets/2026-11-20-desktop-performance-translation/browser-run.log)保留；这不是产品调用失败。

[最终清理](assets/2026-11-20-desktop-performance-translation/final-cleanup.json)确认包内 renderer 提取目录、失败构建副本、浏览器、隔离服务、Electron 进程、调试端口和业务夹具均已清理。新安装应用保留运行，安装多余副本已删除，旧应用仅移入废纸篓；未清空废纸篓，也未删除共享构建缓存。

### 用户要求再次打开与清理旧产物（18:21，上海时间）

再次确认已安装版本为 `20261120175949`，签名及应用归档、原生宿主指纹与验收包一致。通过系统辅助功能将正式 Dravion 窗口置前，打开员工管理，确认目录显示八位员工；没有提交模型任务或修改员工配置。

复用现有清理脚本的固定目标清单、受版本控制文件保护、路径身份和占用检查，确认没有进程使用这些构建目录后，将 31 项可重新生成的产物及本轮剩余发布日志移到废纸篓。31 项产物原占约 2.35 GB 分配空间；移到废纸篓仍占磁盘，本轮没有宣称释放空间，也没有清空废纸篓。

[清理预检](assets/2026-11-20-desktop-performance-translation/reopen-cleanup/artifact-preview.json)和[执行回执](assets/2026-11-20-desktop-performance-translation/reopen-cleanup/cleanup-result.json)记录全部路径与结果。正式应用及原生宿主继续运行，源码、未提交改动、依赖、运行 sidecar、业务数据和报告保留；旧版本此前已在废纸篓。后续开发测试如需原生构建记录，应按下文命令重新构建。

## 5. 自己复核

已有材料可在本机 Mac 用 Python 3、PlistBuddy 和 codesign 只读检查，无需打开参考应用、读取私人数据或调用模型。版本应为 0.1.0、构建应为 `20261120175949`，产物哈希应与 installation.json 一致。

```sh
cd /Users/dragonfly/codeproject/Dravion
/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' /Applications/Dravion.app/Contents/Info.plist
/usr/libexec/PlistBuddy -c 'Print :CFBundleVersion' /Applications/Dravion.app/Contents/Info.plist
codesign --verify --deep --strict /Applications/Dravion.app
shasum -a 256 /Applications/Dravion.app/Contents/Resources/app.asar \
  '/Applications/Dravion.app/Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost'
python3 -m json.tool docs/reports/assets/2026-11-20-desktop-performance-translation/installation.json
python3 -m json.tool docs/reports/assets/2026-11-20-desktop-performance-translation/packaged-browser/checks.json
python3 -m json.tool docs/reports/assets/2026-11-20-desktop-performance-translation/read-path-final.json
python3 -m json.tool docs/reports/assets/2026-11-20-desktop-performance-translation/targeted-final-tests.json
python3 -m json.tool docs/reports/assets/2026-11-20-desktop-performance-translation/translation-ui-final-tests.json
python3 -m json.tool docs/reports/assets/2026-11-20-desktop-performance-translation/reference-analysis.json
python3 -m json.tool docs/reports/assets/2026-11-20-desktop-performance-translation/final-cleanup.json
```

界面可先打开“员工管理”，关闭后重新进入，再打开知识库搜索并查看一条知识。上述页面操作无需调用模型；“预览发送译文”会占用所选员工额度，错误恢复应使用下列合成测试复核，无需为检查界面再次提交真实翻译。

重跑专项回归需要本仓 Node 依赖已安装。下面从永久记录读取原命令，按顺序运行两个测试组，每组进程及子进程硬上限 60 秒；不覆盖已有交付日志。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 - <<'PY'
import json, os, signal, subprocess
from pathlib import Path

evidence = Path('docs/reports/assets/2026-11-20-desktop-performance-translation')
for name in ['targeted-final-tests.json', 'translation-ui-final-tests.json']:
    record = json.loads((evidence / name).read_text())
    process = subprocess.Popen(record['command'], start_new_session=True)
    try:
        code = process.wait(timeout=60)
    except subprocess.TimeoutExpired:
        os.killpg(process.pid, signal.SIGKILL)
        process.wait()
        raise SystemExit(f'{name}: exceeded 60 seconds')
    if code:
        raise SystemExit(code)
PY
```

整库复核还需要 Xcode、Swift 集成环境及现有原生构建元数据。若元数据已被清理，先运行 `npm run build:native -w @dravion/desktop-client` 恢复，再按既有脚本分四片执行；新证据写入临时目录，每个进程组仍限时 60 秒。

```sh
cd /Users/dragonfly/codeproject/Dravion
performance_review_root=$(mktemp -d "${TMPDIR:-/tmp}/dravion-performance-review.XXXXXX")
python3 scripts/verify-dsh-desktop.py --suite repository --repository-shards 4 \
  --evidence-dir "$performance_review_root/repository"
```

## 6. 关联资料

本轮细化现有桌面响应、知识可用性、数据保留和唯一宿主要求，没有新建运行或搜索平台。[需求追踪](../requirements.md#desktop-performance-translation-requirements-20261120)、[U 阶段完成记录](../milestones/U-universal-desktop.md#desktop-performance-translation-20261120)与[源码复用登记](../source-provenance.md#desktop-performance-translation-reuse-20261120)同步记录交付状态。

主要实现见 [Workspace 数据读取](../../apps/desktop-client/host/workspace-data.ts)、[数据库读取版本](../../packages/workspace-core/src/database.ts)、[知识查询](../../apps/desktop-client/host/workspace-knowledge-query.ts)、[只读命令清单](../../apps/desktop-client/host/workspace-read-commands.ts)和[翻译界面](../../apps/desktop-client/renderer/translation.tsx)。Muyu 只作为行为参考，没有复制其私有源码或素材。
