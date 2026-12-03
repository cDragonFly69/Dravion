# Claude Fast 模式交付报告

日期：2026-11-26。范围：R67、R88，requirements 第 26 节。

## 1. 一句话结论

闪电按钮已接入可保存的 Fast 开关，并随版本 `20261126141101` 安装。启用与关闭都会进入后续 Claude 调用，原模型、思考等级和滑条样式保持一致。当前安装包的完整点击流程已通过隔离验证；真实账号资格和实际提速未进行付费验证。

## 2. 做完了什么

**按钮与保存。** 原闪电只有装饰效果，现在可用鼠标或键盘切换，并明确显示已请求状态。默认关闭；保存失败会回滚并显示错误，重载后恢复已保存值，模型目录刷新不阻塞这个独立开关。24px 蓝色轨道和 28px 白色滑块保持原样。

**实际调用。** 复用既有模型保存链路，Mac 原生宿主、工作区宿主和 Windows 执行器都显式传递 `--settings` 中的 `fastMode`。关闭明确传 false，避免继承 Claude 的全局设置。正在执行的请求继续使用冻结配置，切换只影响后续调用，不撤销当前调用的工具权限。

**能力与计费提示。** 界面注明更高费率及订阅额外额度。当前接入明确的 Opus 5.5、Opus 5、Opus 4.8；模型、版本或环境不支持时明确说明原因。Opus 4.8 按官方公布日期在 2026-11-30 停用 Fast。额度不足、冷却等客户端通知写入原进度记录，不把“请求 Fast”解释成服务商已确认加速。

**配置兼容。** 旧数据缺失字段时视为关闭，原生编码在关闭时仍省略字段，避免改变所有旧配置指纹。群聊使用独立模型时不隐式继承员工的付费开关；独立翻译请求也不继承聊天 Fast。保留组织、认证和服务商检查。

## 3. 没做完什么

**真实服务测速。** 验证使用隔离数据库和合成 CLI，没有消耗真实模型额度，不能据此确认当前账号的额外余额、组织授权或实际延迟。Windows 执行器是在 macOS 上验证源码协议，没有 Windows 实机验收。

**窄窗背景。** 900px 窗口的既有聊天背景有 4px 横向溢出；Fast 开、关及菜单关闭时测量相同，开关、费用说明和滑条均在视口内。本轮没有改动并行 UI 任务的背景样式，原始诊断与失败截图保留。

## 4. 证据

测试证明开关的保存、冻结及调用协议；浏览器证据来自真实 React、HTTP、SQLite 和实际启动的离线 CLI，不代表真实模型测速。

| 验证 | 结果与证据 |
| --- | --- |
| 模型界面回归 | 5 文件、133 项通过；[日志](assets/2026-11-26-claude-fast-mode/ui/tests.log) |
| 宿主链路 | 广泛回归 373 项中，首次 1 项错误文案断言不匹配；修正断言后 Fast 8 项通过，其他 365 项此前通过；[原记录](assets/2026-11-26-claude-fast-mode/host/tests.log)、[复核](assets/2026-11-26-claude-fast-mode/host/fast-tests.log) |
| Swift 原生 | 4 套件、24 项通过，7.971 秒；[日志与说明](assets/2026-11-26-claude-fast-mode/native/verification.txt) |
| Windows 源码 | 25 项通过，1 项仅 Windows 执行的既有测试跳过；包含 Fast 开／关参数及旧 CLI 拦截，类型检查通过；[回执](assets/2026-11-26-claude-fast-mode/windows/verification-final.json) |
| 浏览器完整流程 | 5 组通过，2 次合成 CLI，真实调用、外网请求及页面异常均为零；[检查](assets/2026-11-26-claude-fast-mode/browser/checks.json)、[清理](assets/2026-11-26-claude-fast-mode/browser/cleanup.json) |
| CLI 夹具回归 | 原 8 项通过；[日志](assets/2026-11-26-claude-fast-mode/browser/fixture-regression.txt) |
| 最终整仓分组回归 | 2,073 项通过，1 项既有跳过；边界、许可、架构、清理及类型检查通过；[回执](assets/2026-11-26-claude-fast-mode/repository-final/verification.json) |
| 原 Fast 候选包 | `20261126140010`，4,380 个构建输入前后一致，严格签名通过；[构建回执](assets/2026-11-26-claude-fast-mode/package-verified/build.json) |
| 候选包内验证 | 包内前端 Fast 五组流程及真实签名窗口的模型布局检查通过；[Fast 流程](assets/2026-11-26-claude-fast-mode/packaged-browser/checks.json)、[签名窗口](assets/2026-11-26-claude-fast-mode/packaged-window/result.json) |
| 正式安装版 Fast | `20261126141101` 提取的前端再次通过五组流程，11.413 秒，严格签名与包摘要检查通过；[验证回执](assets/2026-11-26-claude-fast-mode/installed-browser/bundle-verification.json)、[逐项结果](assets/2026-11-26-claude-fast-mode/installed-browser/checks.json) |

最终整仓回归复用 `verify-dsh-desktop.py --suite repository --repository-shards 2`，两组分别通过 1,138 项和 935 项，耗时 26.035 秒与 43.609 秒，每个进程保持 60 秒硬上限。前端模型专项、原生及 Windows 验证的范围分别见表，不把不同套件的重叠用例累计成独立功能数量。

用户已明确授权退出并安装原候选。两次安装命令均因自动权限审核超时而未执行；复查时，并行会话标签任务已经完成更高版本 `20261126141101` 的保护安装。两个版本只相差两份标签页文件，全部 Fast 源码、Electron 宿主和预加载代码一致；保留新版并针对它完成上述 Fast 验证，没有再次退出正在处理任务的正式应用。

正式版本的 4,380 个源码输入与工作区一致，构建期间稳定；[构建记录](assets/2026-11-26-conversation-tab-actions/package-final/build.json)和[交付核对](assets/2026-11-26-claude-fast-mode/installation-resolution.json)保留完整哈希及版本关系。已安装 ASAR 摘要为 `934319cd7571b10a15fc89243b09ce89114d002a7601745cb341b5c5b9e42acc`。

[保护安装回执](assets/2026-11-26-conversation-tab-actions/installation.json)确认安装前后 392 条消息、176 项分工、配置、知识与附件摘要保持一致，旧版保留在废纸篓备份目录。主应用和原生宿主正常且无调试参数；本次复核时已有两个活跃或未确认记录，因此没有强行获取空闲快照或停止它们。安装版 Fast 验证只使用隔离数据，不能用它代替真实业务状态快照。

正式包验证使用从 ASAR 提取的前端、与构建清单一致的工作区宿主、SQLite 和离线 CLI；它证明当前前端的保存与调用链路，原生宿主另由 Swift 测试覆盖。[清理回执](assets/2026-11-26-claude-fast-mode/installed-browser/cleanup.json)确认测试浏览器、宿主和合成进程关闭；[交付清理](assets/2026-11-26-claude-fast-mode/delivery-cleanup.json)记录临时解包目录与过时候选已删除，正式应用和旧应用备份保留。

[最终证据复核](assets/2026-11-26-claude-fast-mode/delivery-review.json)记录安装包身份、源码清单、报告链接、工作区差异检查与测试清理结果。

原始失败均保留：首次架构清单过期；普通沙箱禁止清理测试读取进程；一次默认并发回归有 Codex 子进程事件等待超时，[单文件 28 项复核](assets/2026-11-26-claude-fast-mode/repository/codex-accounts-recheck.json)通过。另一次沙箱内测试受 EPERM 影响并触发硬超时，不作为产品结论。最终分组回归在获批环境运行，相关失败不再出现。

以下截图来自当前正式安装包提取的前端。浅色截图显示闪电开启、原思考滑条及费用说明；深色窄窗截图同时保留验收中主动触发的保存失败提示。

![浅色 Fast 开关](assets/2026-11-26-claude-fast-mode/installed-browser/fast-on-light.png)

![深色窄窗 Fast 开关](assets/2026-11-26-claude-fast-mode/installed-browser/fast-dark-small.png)

## 5. 怎么自己复核

前置条件是仓库依赖已经安装，Node.js 22 以上；浏览器脚本需要本机 Chrome。所有命令从仓库根执行。宿主和原生测试需继续采用仓库要求的 60 秒进程硬上限。

```sh
npm run typecheck -w @dravion/desktop-client
npm run build -w @dravion/desktop-client
node --import tsx apps/desktop-client/scripts/smoke-claude-fast-mode.ts
npm --prefix platforms/desktop-windows test
python3 platforms/desktop/Scripts/test.py --locked \
  --filter 'FastModeTests|ClaudeUsageTests|CallConfigurationTests|ReasoningEffortTests'
```

界面复核时打开明确使用受支持 Opus 模型的会话，点击模型设置左上闪电，再关闭并重新打开菜单；刷新页面后应保持已保存状态。点击恢复默认思考等级只重置等级，不改变 Fast。正式请求可能产生额外费用，因此无需为了检查按钮而发送真实请求。

## 6. 参考

需求、来源与原始验证记录分别保留，代码在当前工作区，未提交或推送。

- [需求第 26 节](../requirements.md#claude-fast-mode-20261126)
- [U 阶段完成记录](../milestones/U-universal-desktop.md#claude-fast-mode-20261126)
- [官方文档核对摘要](assets/2026-11-26-claude-fast-mode/official-reference.json)
- [源码来源登记](../source-provenance.md)
- [共用能力规则](../../packages/contracts/src/claude-fast-mode.ts)
- [模型菜单](../../apps/desktop-client/renderer/SourceModelMenu.tsx)
- [工作区执行器](../../apps/desktop-client/host/workspace-claude-agent.ts)
- [原生能力规则](../../platforms/desktop/Sources/RelayCore/FastMode.swift)

本轮沿用 `desktop/scheduler-visuals`，保留其他任务改动。设置排查与生图区的交付状态分别见[设置报告](2026-11-26-settings-audit.md)和[生图区报告](2026-11-26-image-studio-availability.md)；生图区当前 Plus 套餐是否放开仍等待用户决定。
