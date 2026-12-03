# 生图区底部输入框续作交付

日期：2026-11-21。范围：U 阶段，R29／R69／R82／R93／R96。

## 当前结果

生图区改版已完成并安装。输入框常驻底部，画幅直接写在描述中即可，小窗口仍能使用账号菜单和发送按钮。

## 做完了什么

作品和生成进度在上方展示，描述在底部输入框编辑。长描述在框内滚动，切换聊天再回来保留草稿；横幅、竖幅和比例通过描述传给模型。复用旧任务时，原画幅会追加到可编辑描述中。

账号与张数收进输入框工具栏。默认一张，可明确选择 1–12 张；账号按所选顺序使用，只有官方确认额度耗尽才换号。预览、下载、停止和结果待确认保护继续沿用原流程。

本次沿用原聊天已完成的产品代码，补齐最终 App 验收、安装和交付记录。验收脚本增加等待主题及菜单动画结束，防止截图抓到过渡画面。

## 验证边界

本轮使用隔离工作区、合成账号和协议夹具，没有消耗真实生图次数。实际免费额度、账号资格和图片质量尚无本轮真实账号证据；实际使用需要本人完成官方账号授权，再选择已绑定员工的账号。

本次实机验收范围为 macOS arm64。Windows／Linux 未执行实机检查，继续验收需要对应平台的机器。

## 证据

专项和整仓检查都通过，测试进程保持 60 秒硬上限。签名 App 的检查使用真实 Electron 窗口和隔离数据，证明界面及窗口行为，不代替真实模型生成。

| 检查 | 结果与证据 |
| --- | --- |
| 账号、生图、回归及菜单 | [239 项通过，桌面类型检查通过](assets/2026-11-21-image-studio-completion/tests/verification.json)；包括 204 项宿主测试和 35 项界面测试 |
| 整仓 npm run verify | [1,571 项通过、1 项既有跳过](assets/2026-11-21-image-studio-completion/repository/verification.json)，26.242 秒，含边界、许可、架构及类型检查 |
| 最终 App 界面 | [五组检查通过](assets/2026-11-21-image-studio-completion/packaged-final/result.json)，含草稿、浅深色、900×640 窗口的 100%／125% 缩放和菜单焦点 |
| 构建一致性 | [复用记录](assets/2026-11-21-image-studio-completion/package-reuse.json)确认当前全部 4,083 个输入与已签名构建完全一致 |
| 安装与运行 | [安装回执](assets/2026-11-21-image-studio-completion/installation.json)及[独立复核](assets/2026-11-21-image-studio-completion/installed-verification.json)通过 |

安装位置为 `/Applications/Dravion.app`，版本 0.1.0，构建 `20261120230532`。安装前后 320 条消息、139 条分工记录以及配置、知识库和附件摘要一致，数据库检查为 `ok`。主进程与原生宿主各一份，无调试参数。

两轮隔离 App 均正常退出，临时工作区已删除，四个调试端口均无监听。已移除未采用的旧打包目录和最终候选副本，原安装版保留在废纸篓，未清空废纸篓。见[清理回执](assets/2026-11-21-image-studio-completion/cleanup.json)。

以下截图来自最终签名包的隔离工作区。浅色图展示底部输入框，深色图展示完整页面，最后一张展示 125% 缩放下的账号菜单。

![浅色生图区](assets/2026-11-21-image-studio-completion/packaged-final/workspace-light.png)

![深色生图区](assets/2026-11-21-image-studio-completion/packaged-final/workspace-dark.png)

![125% 缩放下的账号菜单](assets/2026-11-21-image-studio-completion/packaged-final/workspace-menu-1.25.png)

## 自行复核

需要 macOS、已安装的 Dravion、Node 与完整仓库依赖。从仓库根目录执行以下命令，证据目录应使用尚不存在的路径；App 脚本会创建并清理隔离工作区，不调用真实模型。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 scripts/verify-dsh-desktop.py --suite image-studio --evidence-dir apps/desktop-client/.build/composer-recheck-tests
node docs/reports/assets/2026-11-20-image-studio-composer/verify-packaged-composer.mjs /Applications/Dravion.app apps/desktop-client/.build/composer-recheck-app
```

在实际应用中，打开侧栏“生图区”，写入画面及横竖比例，选择账号和张数，再生成。Cmd／Ctrl + Enter 提交，普通 Enter 换行。

## 参考

本项沿用已有聊天输入框、菜单和生成管线，没有导入新依赖。需求及原始验证记录可从[底部输入框需求](../requirements.md#image-studio-composer-requirements-20261120)、[U 阶段完成记录](../milestones/U-universal-desktop.md#image-studio-completion-20261121)、[原实现报告](2026-11-20-image-studio-composer.md)和[来源登记](../source-provenance.md)追溯。

界面实现位于[生图区页面](../../apps/desktop-client/renderer/image-studio.tsx)、[输入框](../../apps/desktop-client/renderer/image-studio-composer.tsx)及[样式](../../apps/desktop-client/renderer/image-studio.css)；画幅与生成规则位于[契约](../../apps/desktop-client/shared/image-studio.ts)和[宿主](../../apps/desktop-client/host/workspace-image-studio.ts)。本次验收前后的产品输入完全一致，记录见[输入摘要](assets/2026-11-21-image-studio-completion/source-after-verification.json)。原分支和已有工作区改动保留，未提交或推送。
