# 应用更新与 Bot 会话入口报告

日期：2026-11-24。范围：U 阶段，细化 R29／R66／R82／R89／R96。

## 1. 一句话结论

应用更新与聊天头部的会话入口已完成源码接入、自动化验证和隔离桌面窗口验收。更新源尚未配置，界面会如实说明，检查按钮不可用；当前功能不包含自动下载安装。

## 2. 做完了什么

总助手和普通员工的聊天头部固定显示“新建会话”“历史会话”。历史列表沿用原有搜索、排序、当前项、双栏正文与焦点返回；新建继续走原线程创建流程。原入口因位于会话 Provider 外而不显示，这次移动挂载位置并删除右栏死挂载，没有增加第二份会话状态。

设置的“数据与维护”首组显示应用更新，帮助与关于可跳转到该位置。版本来自主进程的真实安装版本，Mac 构建号来自现有打包资源；缺失或不一致明确报错，Windows 未提供构建号时不伪造。未检查、检查中、最新、有更新、不可用与失败分别显示。

更新检查复用现有网络策略，并合并并发检查。显式 HTTPS 清单校验应用身份、正式版本、平台、架构和同站发布页；响应限制 256 KiB、15 秒超时，不自动检查或下载。渲染器只能请求打开主进程已验证的发布页，不能传入任意更新链接。

## 3. 没做完什么

真实发布检查尚未验收，因为没有已确认的 Dravion 更新清单地址。当前没有默认地址，也不会根据 Git remote 猜测；提供可信清单后才能检查真实版本，清单契约见研究记录。

后续统一验收已运行共享构建及隔离桌面窗口检查；安装状态以[续接报告](2026-11-24-desktop-continuation.md)为准。首次设置窗口检查发现草稿前多出一个空格，增加分阶段断言后复验两次通过，但首次原因尚未确定；失败记录没有覆盖。

## 4. 证据

生产合并后共 92 项自动化测试通过。服务与 Workspace 会话回归为 20 项，耗时 3.524 秒；更新 UI、会话控件与统一设置回归为 72 项，耗时 3.355 秒。类型检查 2.154 秒通过，每个命令设置 60 秒超时。

[验证记录](assets/2026-11-24-app-update-bot-sessions/validation.json)、[服务测试输出](assets/2026-11-24-app-update-bot-sessions/service-tests.txt)、[界面组件测试输出](assets/2026-11-24-app-update-bot-sessions/renderer-tests.txt)与[类型检查输出](assets/2026-11-24-app-update-bot-sessions/typecheck.txt)已进入仓库。测试使用受控响应和隔离数据，不证明真实发布源、安装升级或窗口几何已经验收。

后续隔离 Electron 窗口确认总助手与员工的新建、历史会话、跨会话草稿和浅深色布局，见[会话窗口结果](assets/2026-11-24-context-compaction/employee-conversations-final/result.json)。更新入口、缺源状态、翻译及网络设置在[设置窗口复验](assets/2026-11-24-context-compaction/settings-consolidation-repeat/result.json)中通过；[首次空格异常](assets/2026-11-24-context-compaction/settings-consolidation-final.log)和[首次复验](assets/2026-11-24-context-compaction/settings-consolidation-diagnosis/result.json)也保留在仓库中。这些窗口使用合成数据，不代表真实更新源可用。

[最小补丁](assets/2026-11-24-app-update-bot-sessions/settings-sessions.apply_patch)、[原始输入摘要](assets/2026-11-24-app-update-bot-sessions/inputs.json)和[合并文件摘要](assets/2026-11-24-app-update-bot-sessions/change-manifest.json)记录了 22 个源码与验证文件。ChatView 只合并导入及头部挂载，保留并行消息气泡改动；摘要明确区分隔离副本与合并后内容。三份 JavaScript 语法检查和 diff 空白检查通过。

## 5. 怎么自己复核

前置条件是仓库依赖已经安装。在仓库根目录运行下列命令；前两项使用既有测试配置，等价于本次单独缓存配置的用例集合。

```sh
python3 - <<'PY'
import subprocess
subprocess.run(['../../node_modules/.bin/vitest', 'run', '--config', 'vitest.config.ts',
                'test/app-update.test.ts', 'test/workspace-conversations.test.ts'],
               cwd='apps/desktop-client', check=True, timeout=60)
subprocess.run(['node_modules/.bin/vitest', 'run', '--config', 'apps/desktop-client/renderer/DravionSettings.vitest.config.ts',
                'apps/desktop-client/renderer/app-update.test.tsx', 'apps/desktop-client/renderer/employee-conversations.test.tsx',
                'third_party/openmausbot-ui/src/components/SettingsModal.simple.test.ts',
                'third_party/openmausbot-ui/src/components/SettingsModal.groups.test.ts',
                'third_party/openmausbot-ui/src/components/SettingsSimplePages.member.test.ts',
                'apps/desktop-client/renderer/DravionSettingsPages.test.tsx'], check=True, timeout=60)
subprocess.run(['node_modules/.bin/tsc', '--noEmit', '-p', 'apps/desktop-client/tsconfig.json'], check=True, timeout=60)
PY
```

## 6. 参考

需求记录见 [目标与需求](../requirements.md#app-update-bot-sessions-20261124)，完整完成记录见 [U 阶段](../milestones/U-universal-desktop.md#app-update-bot-sessions-20261124)。[设计和发布源调查](../research/2026-11-23-bot-session-update-design.md)记录根因与限制，[来源登记](../source-provenance.md#app-update-bot-sessions-reuse-20261124)说明复用范围。

本次未提交或推送。更新服务只承载桌面壳版本与检查，不接管 Workspace 业务或其他客户端的更新服务。
