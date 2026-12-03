# DSH 本机迁移、真实模型验收与新版应用安装

日期：2026-11-20。需求范围：R29／R47／R77／R78／R92／R94／R95／R96。本报告记录本次 Mac 交付；DSH0–DSH5 的整体状态仍以阶段退出条件为准。

## 1. 一句话结论

这台 Mac 已完成日常数据迁移、真实模型样例验收、新版应用安装和旧产物清理，可以继续使用。完整 DSH 迁移发布仍未全部完成：个人服务器还有实现缺口，Windows／Linux 尚未实机验收，也未完成公开公证发行。

## 2. 做完了什么

### 日常数据已切换，新应用已安装

Dravion 0.1.0、构建 20261120153038 已安装到 `/Applications/Dravion.app`，并以新工作区权威重新打开。Swift 宿主使用系统适配模式，旧业务写入者被阻止。原有员工、模型连接、聊天历史和知识继续保留，安装后实际窗口已核对。

迁移逐条核对了 58,630 条记录，内容与修订均无差异；该数字包含索引等内部记录。业务数据保留 314 条原始消息、136 项旧分工和 3,014 条知识，其中普通知识 3,011 条、私人记忆 3 条。安装及清理前后的配置、消息、知识与附件指纹一致。

迁移前完整备份和正式迁移回滚备份均保留在 `~/Library/Application Support/Dravion Backups/`。副本打开及回滚已演练通过；正式日常数据保持新工作区状态，没有为验证而回滚日常目录。

### 知识、记忆和待处理工作可继续使用

知识页已支持全库标题、正文、标签和项目搜索、类型筛选及每页 60 条分页。后台新增或修改知识会刷新列表；切换筛选、翻页及过期请求不会覆盖未保存的编辑。知识来源、修订、合并撤销、外部文件核对和删除保护复用同一工作区权威。

员工调用在领取模型执行名额前准备授权记忆，同一员工串行读取，提交时再次检查任务版本和授权。取消、改派、撤权及重启不提交旧准备；读取失败明确显示。修复了暂停后恢复、准备完成后重启重复追加记忆的问题。

私人 Bot、员工记忆和项目记忆保持各自范围。一次性会话标记及用户要求不保存的信息不进入长期记忆；严格 JSON／代码输出不再附加记忆块，最终真实模型验收已覆盖此前 Pi 输出格式冲突。

值班审批、预算和未知执行保护复用原队列，入口在「工作流→待处理」。候补与模型时段恢复只使用冻结的原允许名单，不扩大账号授权。插件安装启停、工具图片、长程分批、恢复和文件回执均取得本次最终包的隔离界面证据。

员工默认头像使用官方图标；迁移保留已有自选头像。聊天输入区在小窗口、长错误、多行草稿及窗口缩放下完成包内验收。

### 新包和清理结果已有可核对记录

新版通过严格签名校验，应用内容与实际验收包一致。4 个已识别的旧 App 已删除，最终候选包副本也已移除；33 项构建产物清理前约占 6.53 GB。源码、依赖、运行 sidecar、报告、日常数据和迁移备份保留。

最后一次审计重新生成的 Python 缓存也已清掉，最终审计关闭字节码缓存写入。全部最终检查通过；日常 App 保持打开，验证用宿主、临时数据和调试会话均已结束。

## 3. 没做完什么

个人服务器仍有实现缺口。固定版本部署、同一工作区远程单写者接入、设备配对与撤销、云桌面租约、升级及恢复尚未组成完整交付链。既有服务代码和本地备份工具只是基础，不能把缺口全部归因于没有服务器。连接信息按用户要求稍后提供；补实现仍是开发工作，不需要用户重新授权。

Windows／Linux 尚未实机验收，现有 PortableRuntime 与 Mac 能力不完全等价。用户稍后提供机器信息后才能进行对应安装、任务执行、重连和恢复验证；Mac 的结果不替代这些证据。

本次完成的是本机安装交付。应用使用 Apple Development 签名，尚未完成 notarization、公网发布或跨平台正式发行。没有执行 commit、push 或创建 GitHub Release，不能把本机安装写成公开发行完成。

真实质量结论限于同一 deepseek-flash 的本次有界修复项目。Pi 有 1 次调用用量未知；Codex／Claude 只做了只读登录状态检查，没有参加同模型质量对照。长期异步协作、全部插件／模型组合、真实 GitHub 批准后外部写入、多模态完整组合仍未验收，具体范围保留在十五域矩阵。

知识查询采用可重建 trigram 索引，不宣称与旧 FTS5／bm25 排名完全等价。全库搜索与分页已完成，来源历史、合并撤销等全部维护按钮和完整向量／同步能力未在本轮交付。

## 4. 证据

以下证据分别说明其输入和范围，各测试集合有重叠，不相加。全部结果和截图保存在报告证据目录；历史失败保留，后续通过只覆盖明确重跑的场景。

### 本地测试与检查

工作区综合验证通过，覆盖迁移、业务契约及原生流适配。单元和集成测试按进程组硬限 60 秒，综合验证最慢一组为 29.622 秒。

| 范围 | 结果与永久证据 |
| --- | --- |
| 工作区综合 | [workspace-final](assets/2026-11-20-dsh-completion/workspace-final/verification.json)：681 项 Vitest 通过、1 项跳过，8 项 Python 迁移测试和 7 项 Swift 原生流测试通过 |
| 调用前记忆准备 | [22 项边界回归](assets/2026-11-20-dsh-completion/knowledge/memory-preclaim-restart-project-v2.txt)：包含暂停、重启及项目记忆范围 |
| 记忆输出协议 | [57 项回归](assets/2026-11-20-dsh-completion/knowledge/memory-output-format-regression.txt)：2 个实际测试文件；命令中的额外 admission 模式未匹配测试文件，不另计 |
| 知识页 | [21 项 UI 测试](assets/2026-11-20-dsh-completion/knowledge/knowledge-external-refresh-final.txt)：全库查询、分页、外部刷新及编辑保留，采用合成数据 |
| 架构与类型 | [架构清单](assets/2026-11-20-dsh-completion/knowledge/architecture-frozen.json)、[仓库类型](assets/2026-11-20-dsh-completion/knowledge/repository-types-frozen.json)、[桌面类型](assets/2026-11-20-dsh-completion/knowledge/desktop-types-final.json)均通过 |
| 全仓保留契约 | [repository-current](assets/2026-11-20-dsh-completion/repository-current/verification.json)：8 分片共 1,404 项通过、1 项跳过；该历史清单的架构检查失败保留，过期清单已刷新并由上行复验覆盖 |

综合验证后的产品改动为记忆提示规则，另执行了 57 项回归，再重建并完整运行最终包 GUI 和四条真实模型路径。未把不同时间的分项记录合并成一次最终全仓测试。

### 四条真实模型路径

[comparison-final-v2](assets/2026-11-20-dsh-completion/model-quality/comparison-final-v2/summary.json)使用最终包内 sidecar 与同一 deepseek-flash，四条入口全部通过。每条 7 轮、26 项检查，包含实际改文件、运行测试、341 项独立行为检查、失败返工、原 session 重启续聊、MCP 发现与真实子进程取消。

| 入口 | 进程耗时 | 已报告 token，含缓存 | 用量已知／未知调用 |
| --- | ---: | ---: | ---: |
| DSH 直连 | 69.582 秒 | 207,761 | 7／0 |
| DSH 原生 | 87.589 秒 | 274,957 | 7／0 |
| Pi | 54.239 秒 | 198,262 | 6／1 |
| OpenCode | 67.404 秒 | 230,688 | 7／0 |

整组耗时 280.089 秒；已报告合计 911,668 token，27 次已知、1 次未知。未知调用不补零。耗时包括本地工具和测试，不能据单次项目认定通用质量、速度或价格优胜。

模型验收使用隔离合成项目，未把日常文件作为模型输入。四组宿主均关闭、临时目录均删除；前后源码指纹一致，二进制没有变化。comparison-v4 的 DSH 续聊失败，以及第一候选 comparison-final 的 Pi 记忆块冲突均保留；修复后完整重跑的 v2 覆盖这些失败。

### 最终包界面

[gui-packaged-v2](assets/2026-11-20-dsh-completion/gui-packaged-v2/summary.json)的工作区、长程任务、插件、工具图片、知识、头像和输入区共 7 组全部通过。使用隔离合成执行器，实际检查窗口、文件、shell 与插件操作，不代替真实模型质量验收。

全库正文搜索和编辑保留有最终包截图；另一张截图展示深色 900×640 窗口的完整输入区。

![知识全库搜索及未保存编辑](assets/2026-11-20-dsh-completion/gui-packaged-v2/knowledge/knowledge-full-library-search-and-edit.png)

![小窗口完整输入区](assets/2026-11-20-dsh-completion/gui-packaged-v2/chat-layout/chat-bottom-dark-900x640.png)

待处理入口另见[最终包截图](assets/2026-11-20-dsh-completion/gui-packaged-v2/workspace/workspace-pending-work.png)。真实日常窗口的[只读观察记录](assets/2026-11-20-dsh-completion/package-final-v2/installed-runtime.json)确认知识库显示 3,011 条并可分页；未导出私人窗口内容，也未发送模型消息。

### 迁移、安装与清理

这组证据针对本机真实日常数据。内容比对在本地完成，永久材料只保留计数、指纹和结果。

| 步骤 | 回执与证明范围 |
| --- | --- |
| 迁移前备份 | [daily-backup-final](assets/2026-11-20-dsh-completion/migration/daily-backup-final.json)：18,871 个文件，备份审计匹配 |
| 正式迁移 | [daily-migration-final](assets/2026-11-20-dsh-completion/migration/daily-migration-final.json)：权威切为 workspace，无自动重放；[逐条核对](assets/2026-11-20-dsh-completion/migration/daily-import-verification.json)58,630 条、0 差异 |
| 副本演练 | [open-v7](assets/2026-11-20-dsh-completion/migration/open-v7/result.json)、[rollback-v2](assets/2026-11-20-dsh-completion/migration/rollback-v2.json)通过；[打包宿主打开](assets/2026-11-20-dsh-completion/migration/open-packaged-final/result.json)再次确认旧写入者拒绝、0 外部调用 |
| 构建 | [build.json](assets/2026-11-20-dsh-completion/package-final-v2/build.json)：构建 20261120153038，耗时 133.541 秒，4,036 个输入在构建前后保持一致 |
| 安装与启动 | [install.json](assets/2026-11-20-dsh-completion/package-final-v2/install.json)：上海时间 2026-11-20 15:41 安装；包内容相符，签名、启动和业务指纹保留全部通过 |
| 旧 App 删除 | [目标清单](assets/2026-11-20-dsh-completion/cleanup/old-apps-final-preview.json)、[首轮回执](assets/2026-11-20-dsh-completion/cleanup/old-apps-removed.json)、[后续回执](assets/2026-11-20-dsh-completion/cleanup/old-apps-removed-v2.json)：4 个目标均已删除，没有清空整个废纸篓 |
| 产物清理 | [33 项产物](assets/2026-11-20-dsh-completion/cleanup/build-artifacts-removed.json)、[重新生成缓存](assets/2026-11-20-dsh-completion/cleanup/build-artifacts-removed-v2.json)、[临时私人副本](assets/2026-11-20-dsh-completion/cleanup/private-fixture-removed.json)均已清理 |
| 最终状态 | [final-state-v2](assets/2026-11-20-dsh-completion/cleanup/final-state-v2.json)：签名、源码、数据、备份、旧包缺失、构建目录清理及验证进程退出全部通过 |

应用归档 SHA-256 为 `5ce47877ba05ba014cf2562e598983ac9a535595ce483a00b8a9d5de3a4ff8e6`，原生宿主为 `954e97027011e2f5e37e378029c5a5bcc11cce1717de35c74bfe3f665537bf27`。源码输入指纹为 `e18f2c9dcf7fe1c06ff240487304370808b60d0428a5fca0506d4acf9de62fe1`；构建、模型验收和清理后保持相同。

旧 App 首轮清理遇到 LaunchServices 的「已无登记」返回值后停止；后续明确核对注册表无该目标才继续删除。第一份 final-state 因审计再生缓存失败，缓存已清理，第二份全部通过。原失败回执未被改成成功。

## 5. 用户怎么自己复核

当前无需新增选择或授权；机器连接信息按用户要求以后提供。可先打开上述 JSON 和截图确认本次结论，不需要重跑付费模型。

在这台 Mac 的终端执行以下只读命令，可以查看构建号、校验签名并核对业务计数和指纹。数据审计要求没有正在执行或结果未知的任务；有活动任务会明确报错，应等任务结束后再核对，不要为了审计强制停止任务。

```sh
/usr/libexec/PlistBuddy -c 'Print :CFBundleVersion' /Applications/Dravion.app/Contents/Info.plist
codesign --verify --deep --strict /Applications/Dravion.app
cd /Users/dragonfly/codeproject/Dravion
python3 -B scripts/desktop-state-audit.py --root "/Users/dragonfly/Library/Application Support/RelayNative"
```

本次构建号应为 20261120153038。只读审计输出计数和哈希，不输出聊天或知识内容；如果之后已经正常使用并产生新数据，当前数据哈希变化是正常的，不能再要求与本次静态快照相同。

需要复核完整清理状态时，可使用证据目录内的 `cleanup/verify-final-state.py`，传入一个尚不存在的输出 JSON 路径。它复用现有源码指纹和数据审计，不修改业务数据，也不重建缓存。旧备份继续保留，恢复需要先退出 App 并走仓库既有迁移回滚流程。

## 6. 参考

各阶段的退出条件和未完成范围继续保留，避免把本机交付误写成十五个功能域全部完成。

- [DSH 完成记录](../milestones/DSH-local-first.md#dsh-completion-20261120)、[十五域状态和个人服务器缺口](../architecture/DSH_SELF_HOSTED_PRODUCT_PLAN.md)。
- [本轮源码复用](../source-provenance.md#dsh-completion-reuse-20261120)、[需求](../requirements.md)、[ADR](../decisions.md)、[报告规范](../reporting.md)。
- [Host 调用前准备](../../apps/runtime-host/src/workspace-host.ts)、[记忆适配](../../apps/desktop-client/host/workspace-memory.ts)、[知识查询](../../apps/desktop-client/renderer/use-knowledge-query.ts)。
