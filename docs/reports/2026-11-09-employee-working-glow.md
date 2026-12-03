# D／FE 员工工作头像光效报告

日期：2026-11-09。范围：R53，续接本机终端与视频学习聊天最后追加的头像反馈要求。

## 1. 一句话结论

员工实际工作时，头像现在会出现持续流动的绿色光环，结束后自动熄灭。浅深色原生窗口已验收，新版已安装并启动。

## 2. 做完了什么

**工作状态随调用更新。** 聊天列表、私聊页头、会话成员及员工头像共用一个真实调用集合。同一员工多个席位或多个会话仍只显示一个工作状态，最后一个调用结束才熄灭。排队、暂停、未确认及恢复出来的孤立记录不会误亮。

**动效保留原头像。** 外沿使用旋转的金属高光与轻呼吸光晕，不改变字母、员工颜色、点击区域或列表尺寸。周期为 2.4 秒，最多 30 帧／秒；离屏不持续刷新，窗口失活或减少动态效果时显示静态环，减少透明度时去掉光晕。

**素材可追溯。** 使用前序同日取得的 21st.dev Border 分类 77 个示例记录，选择该集合收藏第一的 Liquid Metal Button（3,519 收藏）。原始 TSX、MIT 许可和说明已保存，原生实现移植其流动金属边缘形式，许可随应用打包。此排序不代表全站排名。

## 3. 没做完什么

本次功能已交付，验证有明确边界。仓库完整验证两次触发 60 秒硬限，独立启动 Temporal 测试服务也未在 35 秒内完成；阻塞根因尚未确定，不能写成全量通过。无需用户修改配置；完整结论需要服务恢复后复跑。本轮没有重跑原生全量测试，也没有额外调用真实模型。

安装前后任务、消息正文摘要和关键设置一致，但完整连接对象摘要有差异。安装前只留了该对象整体摘要，无法定位其余字段的精确变化；不宣称全部连接字段相同，也没有为消除差异改写数据。

## 4. 证据

### 测试与构建

两项任务联合定向通过 97 项（界面 16 项、核心 81 项），用时 35.066 秒，涵盖头像状态、会话列表、工具事件、结果归并、跟随滚动和真实终端。新增头像用例覆盖活跃宿主与调用双重条件、排队／暂停／未确认排除，以及多个席位最后结束的行为。见 [结构化结果](assets/2026-11-09-employee-working-glow/targeted-result.json) 和 [逐项测试原文](assets/2026-11-09-employee-working-glow/targeted-results.txt)。

仓库边界、许可、类型检查通过。排除四个依赖 Temporal 测试服务的套件后，25 文件的 205 项测试通过，用时 2.161 秒；这不能替代完整验证。见 [完整验证输出](assets/2026-11-09-employee-working-glow/repository-output.txt)、[超时结果](assets/2026-11-09-employee-working-glow/repository-result.json) 和 [独立测试结果](assets/2026-11-09-employee-working-glow/repository-without-temporal.json)。

Release 打包用时 207.595 秒，版本 1.1.0／20261109231233，严格深度验签通过。构建存在既有编译和模拟器版本警告，不记为零警告。正式主程序 SHA-256 为 `bff6a45fe73f5135a38e42277d2c03b96e7ce8e7950cd25d2fa946bdc9d25eec`。见 [构建结果](assets/2026-11-09-employee-working-glow/bundle-result.json)。

### 原生窗口与动效

以下来自最终发行包派生的隔离原生应用，使用真实宿主生命周期与本地确定性执行器，不发送真实模型请求。QA 与发行包的 38 个文件内 Mach-O 节内容一致；重签名后的整个文件摘要不相同。浅色验证调用结束后留在当前页面，列表光环原地熄灭；深色验证已打开的私聊页面在发送后即时亮起。

![浅色会话列表工作头像](assets/2026-11-09-employee-working-glow/light-working-frame1.png)

![深色私聊运行中的头像与过程](assets/2026-11-09-employee-working-glow/dark-started-live.png)

深色 [第一帧](assets/2026-11-09-employee-working-glow/dark-started-live.png) 与 [后续帧](assets/2026-11-09-employee-working-glow/dark-started-live-next.png) 的同一头像高光从左上移到顶部，确认真实时序变化。浅色两张近邻截图没有可辨高光位移，不用它们证明动画。八张固定阶段图只证明浅深色、空闲、工作及辅助功能外观，不证明运行时序。

截图原始编码为 JPEG 的文件已按解码像素无损重存 PNG，清单见 [图像记录](assets/2026-11-09-employee-working-glow/image-manifest.json)。最后一份深色结束观察实际位于 Bot 页，已更正命名为 bot-postprivate，不拿它证明私聊同页结束。

### 安装与保留

正式应用空闲时正常退出，保留旧版回退包后安装并重开。29 项任务、43 项委派、155 条消息、7 位员工、6 个连接及已登记关键设置保持；任务和消息正文摘要一致。首次安装脚本在已成功启动后的完整连接对象比较处退出 1，差异和验证范围均保留在 [安装记录](assets/2026-11-09-employee-working-glow/installation.json) 与 [最终核对](assets/2026-11-09-employee-working-glow/delivery-verification.json)。QA 已退出，本轮没有遗留调试浏览器。

## 6. 怎么自己复核

在已安装的 Dravion 给员工发起正常工作，观察聊天列表与页头头像；结束后光环应消失，多个并行调用需等最后一个结束。开启系统减少动态效果时仍应保留静态工作标记。

开发复核需要本机 Xcode、SwiftPM 依赖和仓库 Node 依赖已安装。构建测试产物后执行定向验证，脚本保持 60 秒测试进程组硬限。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-09-employee-working-glow/reproduce.py build
python3 docs/reports/assets/2026-11-09-employee-working-glow/reproduce.py targeted
python3 docs/reports/assets/2026-11-09-employee-working-glow/reproduce.py repository
codesign --verify --deep --strict /Applications/Dravion.app
```

完整日志及回退包在本机临时目录，随系统清理；长期结论、用例、图片、源码差异和摘要已保存到报告证据目录。

## 7. 参考

需求见 [R53](../requirements.md)，来源见 [源码登记](../source-provenance.md) 与 [选择依据](assets/2026-11-09-employee-working-glow/selection.json)。完整完成记录见 [D](../milestones/D-desktop-client.md) 和 [FE](../milestones/E-frontend-integration.md) 的同日头像与工具过程条目。

核心实现为 `platforms/desktop/Sources/RelayCore/Workforce/WorkingEmployees.swift`、`platforms/desktop/Sources/Relay/RelayInteractionEffects.swift` 及共用 `RelayAvatar`。本轮 [源码差异](assets/2026-11-09-employee-working-glow/source-changes.patch) 与 [源码摘要](assets/2026-11-09-employee-working-glow/scoped-source-manifest.json) 已保存；共享文件包含同轮工具过程改动，差异文件仅供审阅。

工作保留在 desktop/scheduler-visuals，未提交、未推送；保留所有既有工作区改动。最初的终端与视频学习成果沿用此前交付，本报告只记录最后追加的头像要求。
