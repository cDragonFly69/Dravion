# 设置原地展开与滚动稳定

日期：2026-11-26。范围：R29、R53、R82、R96，统一桌面设置。

## 1. 当前结论

设置项展开、收起和切换开关已保持当前位置，分类切换和搜索仍正常定位。修复已安装到本机应用，安装版复测通过，可以直接使用。

## 2. 修复内容

回到顶部的原因是设置页将折叠状态也作为主动定位的触发条件。现在只有分类或深链接导航建立定位请求，目标内容展开后执行一次；普通点击和配置刷新不会重新定位。

真实窗口还发现浏览器滚动锚定造成的 45 像素位移。设置内容区已关闭自动锚定，让展开内容保持在被点击项下方。鼠标、Enter、空格保留焦点；收起后如总高度变短，仅允许浏览器将滚动位置限制在实际内容范围内。

代码集中在 `third_party/openmausbot-ui/src/components/SettingsModal.tsx` 和 `apps/desktop-client/renderer/DravionSettings.css`。原账号、权限、保存、草稿及分类入口继续共用已有实现。

## 3. 交付状态

签名构建 `20261126125500` 已安装到 `/Applications/Dravion.app` 并正常重开，候选包和安装版分别在 16.108 秒、12.620 秒完成同一套窗口验收。392 条消息、176 条分工，以及配置、知识和附件摘要一致。旧应用保留在废纸篓，本轮没有提交或推送。

本次滚动问题无未完成项。窗口测试使用隔离数据，不调用真实模型；验证范围为当前 macOS 安装版，未将 Windows 实机或其他需求计入结果。

## 4. 证据

组件回归先在原实现复现五个分类从 420 回到 0，以及深链接重复定位，共六项失败；修复后设置套件 18 个文件、191 项通过。全仓边界、许可、架构及类型检查通过，两组测试合计 2,055 项通过，1 项需要真实服务的既有测试跳过；每组保持 60 秒硬超时。

- [原实现失败记录](assets/2026-11-26-settings-scroll-stability/regression-before.txt)
- [设置组件测试](assets/2026-11-26-settings-scroll-stability/settings-ui.txt)
- [桌面类型与构建](assets/2026-11-26-settings-scroll-stability/build/verification.json)
- [全仓验证](assets/2026-11-26-settings-scroll-stability/repository/verification.json)

真实 Electron 窗口覆盖六个折叠项、鼠标与键盘、开关、分类和搜索。浅色 1160×820、深色 900×620、窄窗 390×740 共 57 次交互，实际滚动与允许范围之间的最大偏差为 0 像素，无渲染异常；所有临时窗口及数据已回收。

- [首次窗口发现的锚定位移](assets/2026-11-26-settings-scroll-stability/electron/failure-diagnostics.json)
- [修复后的窗口结果](assets/2026-11-26-settings-scroll-stability/electron-fixed/result.json)
- [每次点击前后测量](assets/2026-11-26-settings-scroll-stability/electron-fixed/settings-scroll.json)
- [进程与临时数据清理](assets/2026-11-26-settings-scroll-stability/electron-fixed/fixture-cleanup.json)

打包耗时 159.683 秒，4,368 个构建输入前后一致，严格签名校验通过。候选包和正式安装版均重复完成 57 次交互、滚动偏差 0 像素；安装版摘要与验收包一致，正常退出并删除临时数据。

- [签名构建与源码摘要](assets/2026-11-26-settings-scroll-stability/package/build.json)
- [候选包验收](assets/2026-11-26-settings-scroll-stability/packaged/bundle-verification.json)
- [保护安装与数据保全](assets/2026-11-26-settings-scroll-stability/installation.json)
- [安装版验收](assets/2026-11-26-settings-scroll-stability/installed/bundle-verification.json)
- [安装版交互测量](assets/2026-11-26-settings-scroll-stability/installed/settings-scroll.json)

以下截图来自修复后的隔离窗口，滚动是否稳定由上面的连续测量证明。

![浅色设置原地展开](assets/2026-11-26-settings-scroll-stability/installed/settings-scroll-light.png)

![深色矮窗口原地展开](assets/2026-11-26-settings-scroll-stability/installed/settings-scroll-dark-short.png)

## 5. 自己复核

在已安装依赖的仓库中运行组件测试。真实窗口命令需要 macOS 图形会话及已安装 Dravion，只启动隔离工作区，结束自动清理。

```sh
cd /Users/dragonfly/codeproject/Dravion
node node_modules/vitest/vitest.mjs run --config apps/desktop-client/renderer/DravionSettings.vitest.config.ts --maxWorkers=3
DRAVION_SMOKE_OUTPUT=/private/tmp/dravion-settings-scroll-check \
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion \
node apps/desktop-client/scripts/smoke-electron.mjs --settings-scroll
```

人工复核时打开“设置 → 通用”，滚到“显示与界面细节”后展开、收起，再切换其中开关；当前项应留在原处。账号与用量、连接与扩展、运行与权限、数据与维护中的折叠项采用同样规则。

## 6. 参考

需求与完成记录分别保存在[需求追踪](../requirements.md)和[统一桌面阶段](../milestones/U-universal-desktop.md#settings-scroll-20261126)。源码复用与补丁摘要见[来源登记](../source-provenance.md)和 `third_party/openmausbot-ui/patch-manifest.json`；可重复窗口脚本为 `apps/desktop-client/scripts/smoke-settings-scroll.mjs`。
