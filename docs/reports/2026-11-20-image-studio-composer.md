# 生图区底部输入框

日期：2026-11-20，2026-11-21 补齐最终验收与安装。范围：U 阶段，R29／R69／R82／R93／R96 的交互细化。

## 当前结果

生图区已改为上方看作品、底部写描述。画幅交给提示词，账号与张数收进输入框工具栏，长描述不会挤出发送按钮。界面与宿主检查已通过，最终签名 App 已于 2026-11-21 验收、安装并重开。

## 可以怎样使用

输入框常驻底部，可以直接写“16:9 横幅，清晨湖面，电影感”等要求。新任务不会再被宿主默认指定为正方形；旧任务仍可读取，复用时把原画幅写进可编辑描述，不隐藏继承参数。

![底部输入框](assets/2026-11-20-image-studio-composer/browser/studio-empty.png)

默认生成一张，张数菜单可选 1–12 张。张数决定实际调用边界，因此保留明确选择，不从描述中的数字猜测批量次数。账号菜单支持多选、顺序与额度耗尽换号；账号失效后可取消选择，不会困在不可操作的状态。

页面切换保留当前窗口的草稿、张数与账号，离页关闭菜单并暂停轮询。预览、下载、复用描述、停止和未知调用恢复保持原有行为；Cmd/Ctrl + Enter 提交，普通 Enter 换行。

![小窗口长描述](assets/2026-11-20-image-studio-composer/browser/studio-narrow.png)

## 验证边界

本轮验证使用隔离工作区和离线 Codex 协议夹具，测试图片为固定白色像素，不是模型作品。没有登录真实账号或消耗生图次数，不能据此判断账号的实际免费额度、图像比例遵循率或画质；这些仍需真实账号的官方结果。Windows／Linux 实机验收仍等待之前约定的机器信息。

## 证据

后端相关 204 项和最终界面／菜单 35 项测试通过，每组有 60 秒硬超时。覆盖自动画幅、三类旧画幅、显式账号、失效账号移除、超长旧描述、重复提交标识、下载失败、菜单键盘和焦点等；桌面类型检查通过。见[后端与类型结果](assets/2026-11-20-image-studio-composer/tests-final/verification.json)及[最终界面日志](assets/2026-11-20-image-studio-composer/ui-tests-final.log)。

整仓 `npm run verify` 对应检查通过，1,571 项测试通过、1 项既有跳过，见[整仓结果](assets/2026-11-20-image-studio-composer/repository-final/verification.json)。首次发现新增文件导致架构清单过期，已通过原 `architecture:snapshot` 更新再验证；初次并行账号修改期间的失败保存在 `tests/` 中，最终复验通过。

[浏览器六组检查](assets/2026-11-20-image-studio-composer/browser/checks.json)验证主页面、切页草稿、无固定画幅控件、真实宿主换号状态、图片解码和下载、停止、深浅主题、800×600 长描述与菜单边界。账号由宿主命令准备，真实认证不在此次浏览器检查范围。

2026-11-21 续作核对全部 4,083 个当前输入与共享签名包一致，复用构建 `20261120230532`。最终 App 的浅深色、长描述、账号菜单与原生 100%／125% 缩放检查通过，正式应用已安装并重开，消息、配置、知识库及附件摘要保持。完整证据见[续作报告](2026-11-21-image-studio-completion.md)。

## 自行复核

在已安装项目依赖的仓库根目录，运行以下命令可重做专项验证。证据目录必须不存在；浏览器检查需要本机 Chrome，会自动关闭隔离浏览器和清理临时工作区。

```sh
python3 scripts/verify-dsh-desktop.py --suite image-studio --evidence-dir apps/desktop-client/.build/composer-recheck
npm run build:ui -w @dravion/desktop-client
DRAVION_SMOKE_OUTPUT=apps/desktop-client/.build/composer-browser-recheck node --import tsx apps/desktop-client/scripts/smoke-image-studio.ts
```

## 实现与来源

直接复用仓内 `MentionTextarea` 自动增高、`SidebarPopoverMenu` 定位和键盘行为，以及现有聊天框样式；菜单新增独立多选角色，原单选行为保持。未引入新的生成模型、执行器、外部依赖或字体。详情见[来源登记](../source-provenance.md)。

界面位于 `apps/desktop-client/renderer/image-studio.tsx`、`image-studio-composer.tsx` 与 `image-studio.css`；自动画幅契约和提示词位于 `shared/image-studio.ts`、`host/workspace-image-studio.ts`。本轮修改的[源码差异](assets/2026-11-20-image-studio-composer/source-changes.diff)与[摘要](assets/2026-11-20-image-studio-composer/current-sources.json)记录 11 个文件；保留同工作区其他任务的账号／翻译改动，未提交或推送。

需求见[底部输入框细化](../requirements.md#image-studio-composer-requirements-20261120)，完整完成记录见[U 阶段](../milestones/U-universal-desktop.md#image-studio-composer-20261120)。
