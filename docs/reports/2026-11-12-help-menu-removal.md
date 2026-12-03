# 侧栏帮助入口精简 报告

日期：2026-11-12。范围：桌面端侧栏头像菜单的“帮助与支持”分组。
结论：帮助中心和发送反馈两项已删除，菜单只剩键盘快捷键和关于；源码通过类型检查与组件测试，安装包未重建。

## 1. 一句话结论

侧栏头像菜单里点开“帮助与支持”，现在只有键盘快捷键和关于两项。原先打开上游文档站和 Discord 社群的入口连同对应代码一起移除了。要看到变化需要重新构建并启动桌面端界面，目前还没有重新打包安装。

## 2. 做完了什么

**菜单只剩两项。** 帮助中心与发送反馈从 `profileMenuItems` 的菜单数组里移除，保留键盘快捷键与关于，分隔线位置不变。改动落在 `third_party/openmausbot-ui/src/components/SidebarProfileMenu.tsx`。

**不再指向上游服务。** 两个菜单项原本依赖必填的 `onHelp`、`onFeedback` 回调，调用处分别打开 `HELP_CENTER_URL` 和 `FEEDBACK_URL`。这两个参数与其调用一并删除，`FEEDBACK_URL`、`HELP_CENTER_URL` 以及 `HelpCircle`、`DiscordIcon` 的导入也去掉了，没有留下失效引用。`openExternalLink` 和 `appVersion` 仍被更新提示使用，保持不变。

**测试与来源登记同步。** 组件测试里“帮助与支持”子菜单的期望值改为 `shortcuts`、`about`，两处构造菜单的辅助函数不再传已删除的回调；原先单独断言两个上游链接常量的测试块被移除。`patch-manifest.json` 记录了这两个文件的修改后摘要，`DRAVION-PATCHES.md` 增加了一段说明。各语言包里的 `sidebar.menu.help`、`sidebar.menu.feedback` 文案保留，避免影响键完整性检查。

## 3. 没做完什么

**安装包没有重建。** 现在看到的是开发态源码，日常使用的应用里仍然是旧菜单。要生效需要重新执行桌面端打包并替换安装的应用；这一步我没有做，因为重新打包会占用较长时间并替换你正在用的程序。

**架构清单检查是既有失败。** `npm run verify` 在架构清单那一步停下，提示 `docs/architecture/evidence/p0-source-inventory.json` 过期。该清单只覆盖 `packages/*`、`apps/*` 和 `platforms/*`，不扫描 `third_party/openmausbot-ui`，所以与本次改动无关；工作区里还有其它会话未提交的 `apps/api`、`apps/tool-gateway` 改动，清单跟着它们一起过期。我没有重跑清单快照，避免把别人未完成的改动写进证据。

## 4. 证据

### 测试

| 验证 | 结果 |
| --- | --- |
| 侧栏账户菜单组件测试 | 64 项中 62 项通过；2 项因 `renderToStaticMarkup` 不支持 portal 失败，与本次改动无关 |
| 根仓库 `npm run typecheck` | 通过 |
| 根仓库 `npm run check:boundaries`、`check:licenses` | 通过 |
| 根仓库 `npm test` | 586 / 587 通过；唯一失败是 `apps/desktop-client/test/server.test.ts` 的 EPIPE 未处理错误，单独重跑该文件 64 项全过 |

组件测试不在任何既有 vitest 配置的 include 里，这次用了一份临时配置（跑完已删除）指向该文件，环境为 happy-dom。原始结果见 [validation.txt](assets/2026-11-12-help-menu-removal/validation.txt)。

```sh
cd /Users/dragonfly/codeproject/Dravion && npm run typecheck
cd /Users/dragonfly/codeproject/Dravion && npx vitest run third_party/openmausbot-ui/src/components/SidebarProfileMenu.test.ts
```

### 截图

本次只删除两项，没有可对比的界面截图，因此不附图片。

## 5. 需要你决定的问题

**“帮助与支持”这个一级入口本身要不要留着。** 现在它下面只剩键盘快捷键和关于。留着的好处是“关于”有个自然的位置；删掉则可以把快捷键和关于直接提到账户菜单里，少一层点击。我倾向于先留着，因为它的名字仍然对得上里面剩的内容，而且再改动会牵涉菜单分组和两条测试。

## 6. 怎么自己复核

```sh
cd /Users/dragonfly/codeproject/Dravion
grep -rn "sidebar.menu.help\|sidebar.menu.feedback\|onHelp\|onFeedback" third_party/openmausbot-ui/src/components
```

这条命令应当没有任何输出；有输出就说明还有菜单项或回调没删干净。语言包里的两条文案在 `src/locales` 下，不在这个目录。界面上的复核需要先构建桌面端界面再打开头像菜单。

## 7. 参考

- 呈现规范：`docs/reporting.md`
- 上游改动登记：`third_party/openmausbot-ui/DRAVION-PATCHES.md`、`patch-manifest.json`
- 源码来源：`docs/source-provenance.md`

---

改动留在工作区，未提交。`third_party/openmausbot-ui` 目录当前在 Git 中整体处于未跟踪状态。
