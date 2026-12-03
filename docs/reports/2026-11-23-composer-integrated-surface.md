# 输入框整体优化

日期：2026-11-23。对应 R29／R82／R96 的输入区视觉细化。

## 结论

输入框顶部工具栏已融入同一个表面，独立灰条与重叠边缘已移除。桌面浅深色、窄窗口和候选包内检查已完成；代码与证据已留存，正式安装按用户协调纳入统一交付。

## 做完了什么

“此计算机”、工作目录和“译”现在位于输入框内部顶部，与文字区共用底色、边框和圆角。顶部工具栏收紧为 28 像素，和输入文字间隔 8 像素；桌面单行整体高度为 134 像素。

输入区继续使用现有主题和控件。窄窗口将工具栏放进原有文字输入容器，目录、翻译、草稿和底部操作仍沿用原流程，弹层没有新增裁切。

## 交付状态

本轮界面改动已完成。用户在候选包验收期间要求由统一任务打包安装，已停止独立打包及安装；现有候选仅用于界面验证，不作为统一发布包。接续状态见[交付记录](assets/2026-11-23-composer-integrated-surface/handoff.json)，无需用户再次确认本轮修改。

## 证据

用户原截图显示顶部独立灰条；调整后截图来自隔离数据的真实 Electron 窗口。截图用于证明布局，未调用真实模型。

![调整前](assets/2026-11-23-composer-integrated-surface/before-user.png)

![调整后浅色](assets/2026-11-23-composer-integrated-surface/smoke-packaged/composer-integrated-light.png)

![调整后深色](assets/2026-11-23-composer-integrated-surface/smoke-packaged/composer-integrated-dark.png)

专项 327 项通过，覆盖目录绑定、翻译和网络既有行为，类型检查和构建通过。原始记录见[专项](assets/2026-11-23-composer-integrated-surface/targeted/verification.json)与[构建](assets/2026-11-23-composer-integrated-surface/build/verification.json)。

整库验证最终为 1,772 项通过、1 项既有跳过，边界、许可、架构库存及类型检查均通过，见[完整回执](assets/2026-11-23-composer-integrated-surface/repository-verified/verification.json)。前两轮因共享目录新增界面文件使架构库存过期；按现有脚本重新生成库存后整链通过，失败记录保留。

实际窗口检查包括工具栏与文字的包含关系、浅深色、翻译开关与键盘焦点、900×640 及 760×640 窄窗口、草稿和固定侧栏按钮。开发验收 [11 项通过](assets/2026-11-23-composer-integrated-surface/smoke-development-final/result.json)，[几何记录](assets/2026-11-23-composer-integrated-surface/smoke-development-final/right-panel-geometry.json)保留实际数值，[清理回执](assets/2026-11-23-composer-integrated-surface/smoke-development-final/fixture-cleanup.json)确认测试窗口与临时数据已退出清理。

初次窄窗口断言测量了外层装饰线的 1 像素越界，并在响应式切换尚未完成时读取尺寸。验收已改为等待实际手机容器就绪，再测量文字与工具栏所在表面；最终没有内容溢出。两次原始失败保存在 `smoke-development` 和 `smoke-development-2`，未覆盖。

两次候选包的完整输入一致性检查均因并行任务更新测试／验收脚本而拒绝，见[第一次](assets/2026-11-23-composer-integrated-surface/package/rejection.json)和[第二次差异](assets/2026-11-23-composer-integrated-surface/package-final/rejection.json)。第二次构建期间应用源码未变，但不能把它称作全量指纹通过的发布包。

现有候选 0.1.0／20261123194743 严格签名通过，包内 277 个构建文件与本机构建产物逐一一致，见[签名及身份](assets/2026-11-23-composer-integrated-surface/package-final/candidate-validation.json)和[文件比对](assets/2026-11-23-composer-integrated-surface/package-final/archive-dist-comparison.json)。使用该包完成[11 项窗口验收](assets/2026-11-23-composer-integrated-surface/smoke-packaged/result.json)，没有真实模型调用；截图展示该包实际效果，不证明其他并行任务已经发布。

所有本轮 Electron、调试端口、终端子进程及临时数据均已退出清理，见[最终清理](assets/2026-11-23-composer-integrated-surface/final-cleanup.json)。未提交、推送或替换日常安装版。

## 怎么自己复核

在本机已有依赖和原生宿主的仓库根目录，以下命令重建前端并启动隔离验收窗口。运行结束自动关闭测试进程，不读取真实会话。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run build -w @dravion/desktop-client
DRAVION_SMOKE_OUTPUT=.build/composer-integrated-review node apps/desktop-client/scripts/smoke-electron.mjs --right-panel
```

## 参考

需求见[输入区工具栏](../requirements.md#translation-network-composer-20261123)，来源见[原实现复用说明](../source-provenance.md#translation-network-composer-20261123)。[本轮差异](assets/2026-11-23-composer-integrated-surface/task-changes.diff)以修改前快照为基线，保留共享工作区其他改动；完整完成记录见 [U 阶段](../milestones/U-universal-desktop.md#composer-integrated-surface-20261123)。
