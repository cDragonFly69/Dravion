# 生图区统一来源与自由选模

生图区已合并为一个按账号和 API 分组的来源菜单，模型可独立选择或输入。账号、API 和批次记录继续复用现有服务，隐藏应用中的请求、保存与错误流程已通过。

## 做完了什么

页面移除了“账号生成／API 生成”两个模式按钮。点击来源按钮即可搜索账号和 API，菜单下方可以添加账号、添加 API 或编辑当前 API；账号管理进入原生设置，API 继续支持手填密钥和引用 CC Switch 配置。

模型选择复用聊天的搜索菜单与图标，合并内置目录、CC Switch 模型和已保存 API 的默认模型，也支持自定义模型 ID。切换来源保留明确选择的模型，点击默认项可以重新跟随来源。

账号调用把模型传给 Codex 的 thread/start 和 turn/start，API 调用使用所选模型发送 Images API。批次保存来源、修订和模型，同一提交不能换模型复用；生成过程中改选下一批来源不会改变正在运行的任务。

来源菜单使用 14px 文字、44–48px 选项高度，模型选项为 14px／44px，并检查深浅主题和 840px 窄窗口。旧账号失效后禁止提交，明确重选可以恢复；API 修订变化同样要求重选。删除 API 不删除已生成图片和历史。

![统一来源菜单，背景图片为合成验收图片](assets/2026-11-29-image-unified-source/packaged-unified-sources-dark.png)

## 验收边界

账号仍通过 Codex 原生图片工具执行，API 仍使用已接入的 OpenAI 兼容 Images API。自由选择模型不等于所有模型都支持生图；不支持、授权失败或结果未知均按真实返回显示，不静默更换模型或来源。

本轮使用合成账号、scripted CLI 和本机 HTTP 服务，真实外部模型请求为零。它证明界面、协议参数和持久化链路，不证明真实账号额度、Kernex 部署权限、画质或 macOS Keychain；测试密钥使用隔离 AES 存储。没有为了本次界面改动消耗用户生图额度。

整仓增量门禁未通过：默认基线没有共同祖先，使用 HEAD 后涉及 81,442 个迁移路径并报告多项已有问题，冗长关联测试已停止。任务相关的旧翻译键已删除；具体门禁输出保留在证据中，不能将迁移测试通过表述为整仓所有静态检查通过。

使用本任务修改前快照建立临时独立比较后，17 个产品文件触发 42 类检查，34 类通过，包含格式、lint、代码质量、类型和关联测试。其余 8 类仍涉及既有同步调用、轮询、编译器兼容和本地化；触及文件中的原有模式见[前后比对](assets/2026-11-29-image-unified-source/existing-findings.json)。没有放宽基线或改动真实 Git 索引。

## 证据

针对性测试覆盖图片持久化、同一提交的模型不变量、额度轮换、来源及文件校验。迁移回归另外覆盖完整桌面类型和导入边界，所有后端测试进程的硬超时为 60 秒。

| 验证 | 结果与证据 |
| --- | --- |
| 生图针对性测试 | 5 文件／23 项通过，[命令与结果](assets/2026-11-29-image-unified-source/verification/image-tests.txt) |
| 迁移回归 | 284 文件／1,550 项通过，[逐批记录](assets/2026-11-29-image-unified-source/migration-local/result.json) |
| 隐藏完整应用 | 统一菜单、添加入口、模型请求、失败、保存与重载通过，[应用回执](assets/2026-11-29-image-unified-source/app-result.json) |
| 独立包隐藏验收 | 包含执行中切换、修订过期、删除后保留历史，[包内回执](assets/2026-11-29-image-unified-source/packaged-app-result.json) |
| 构建与本机包 | Electron、Web 投影及隐藏 PTY 自检通过，[构建](assets/2026-11-29-image-unified-source/verification/build-design.txt)、[打包](assets/2026-11-29-image-unified-source/verification/package-design.txt) |
| 名称、图标、签名与资源 | Dravion、原图标、arm64、本机签名和构建字节一致，[包检查](assets/2026-11-29-image-unified-source/package-result.json) |
| 增量门禁限制 | [整仓输出](assets/2026-11-29-image-unified-source/verification/changed-gate-head.txt)、[本任务独立比较输出](assets/2026-11-29-image-unified-source/scoped-gate-output.txt) |

最终独立 App 位于 `.dravion/image-unified-source/package/mac-arm64/Dravion.app`，版本为 `1.4.214-local.20261129.image-unified-source`。产物随构建目录清理，永久证据保存在本报告资产目录；没有替换系统安装版，也没有提交或推送。

![模型菜单复用聊天选择器](assets/2026-11-29-image-unified-source/packaged-models-dark.png)

![浅色窄窗口](assets/2026-11-29-image-unified-source/packaged-narrow-api.png)

## 自行复核

在此 macOS ARM64 工作区、Node 24 和已安装依赖下，打开上述独立 App，从左侧进入生图区。选择来源后搜索或输入模型，再填写图片描述；菜单里的添加入口继续使用原账号与 API 设置。

隔离验收使用临时 HOME，不读取真实账号。以下命令需要允许本机回环监听和隐藏 Electron；脚本结束关闭测试进程并删除临时资料。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-29-image-unified-source/run-check.py \
  --name packaged-recheck --timeout 180 -- \
  node --import tsx docs/reports/assets/2026-11-29-image-unified-source/verify-app.ts \
  .dravion/image-unified-source/package/mac-arm64/Dravion.app
```

## 参考

需求见 [R97](../requirements.md#r97-image-unified-source-20261129)，实现原则见 [ADR-079](../decisions.md#adr-079)，完整记录见 [OT](../milestones/OT-desktop.md#image-unified-source-20261129)，组件复用见[来源登记](../source-provenance.md#image-unified-source-20261129)。

本轮源码变化独立保存在[差异](assets/2026-11-29-image-unified-source/task-changes.diff)与[文件指纹](assets/2026-11-29-image-unified-source/source-changes.json)中，便于与仓库正在进行的迁移区分。
