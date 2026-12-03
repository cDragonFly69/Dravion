# 个人知识库 K0 / K1 验收报告

日期：2026-11-02
范围：`docs/milestones/K-knowledge-base.md` 的 K0（数据层）和 K1（界面与采集入口）
结论：代码和自动化验证做完了，界面没有在真实窗口里点过，所以现在只能说“实现完成”，不能说“验收完成”。

## 1. 一句话结论

知识库能用了：说一句“记下来”就会存成一张卡片，能搜到、能改、能删、删了不会自己活回来。但这一整套还没有人在真实窗口里点过一遍，原因是没有辅助功能权限，自动点击被系统拒绝。离屏截图只能证明界面长对了，不能替代点击。

## 2. 做完了什么

**存成能直接读的文件。** 每张卡片是一个 Markdown 文件，带 YAML 头，放在 `cards/<类型>/<年份>/` 下面，用 Obsidian 直接打开就能读。数据库只在旁边做索引，原始内容始终是文件，副本丢了可以从文件重建。

**中文不用分词。** 用 SQLite FTS5 的 trigram 索引，三个字以上直接查，一两个字的短词退回 LIKE 扫描。没有引入分词器和词典依赖，用的是系统自带的 libsqlite3。

**只有一个写者。** 用 `flock` 拿文件锁，第二个写者进来就排队。目录权限 0700，卡片文件 0600。索引事务提交成功才算入库，中途断电不会留下半张卡片。

**删了不会复活。** 每次删除留一条墓碑记录。文件被外部程序放回、或者同样的内容被重新采集，都会被墓碑拦住。用户主动重新记一次才会解除。

**说一句就入库。** 私聊、群聊、微信远程里说“记下来”会直接写卡片，不经过模型，所以不花 token。界面上另有三个入口：粘贴文字、拖入文件、贴网页链接。

**密钥被挡住。** 入库前过一遍遮罩，`.env`、私钥、数据库文件直接拒收。

要审代码的话，动的是这七个文件。

| 文件 | 作用 |
| --- | --- |
| `platforms/desktop/Sources/RelayCore/Knowledge/KnowledgeModels.swift` | 卡片、来源、修订的模型，YAML 头读写 |
| `platforms/desktop/Sources/RelayCore/Knowledge/KnowledgeIndex.swift` | SQLite 索引，FTS5 trigram 表与迁移 |
| `platforms/desktop/Sources/RelayCore/Knowledge/KnowledgeStore.swift` | 单写者、原子写、墓碑、撤销、导出 |
| `platforms/desktop/Sources/RelayCore/Knowledge/KnowledgeCapture.swift` | “记下来”识别、密钥遮罩、三个采集入口 |
| `platforms/desktop/Sources/Relay/Knowledge/RelayKnowledgeView.swift` | 知识库阅读工作台 |
| `platforms/desktop/Sources/Relay/Knowledge/RelayKnowledgeDetail.swift` | 卡片详情与修订页签 |
| `platforms/desktop/Tests/RelayCoreTests/KnowledgeTests.swift` | 17 + 1 + 1 项用例 |

## 3. 没做完什么

**真实窗口走查一步都没做。** 计划走的一条是：员工私聊说“记下来：测试知识一条”，然后在知识库里搜到它，删掉，重启应用确认它不再出现。这条路一次都没在界面上走过，因为 `osascript` 申请辅助功能权限返回 -10004，点击和输入都发不出去。“删除后重启不复活”目前只有单元测试证明，是索引层和墓碑逻辑的证明，不是界面层的证明。

要继续，需要在系统设置的隐私与安全性里，给执行会话用的那个终端打开辅助功能，然后保持屏幕解锁。这一步只能你做，程序没法自己给自己授权。

**五个已有页面没在真实窗口回归。** 工作台、群聊、员工、连接器、额度，这五个页面只有离屏截图，没有点击。截图能看出布局没塌、颜色没串，看不出按钮点了有没有反应。

**`Scripts/test.py` 原样跑不通。** 这个脚本内部调用 `swift build --build-tests`，在这台机器的执行环境里，编译 `Package.swift` 清单时被外层沙箱拦下，报 `sandbox-exec: sandbox_apply: Operation not permitted`，一秒就退出，测试根本没开始。第 4 节的 168 项是加 `--disable-sandbox` 跑出来的，脚本本身一行没改。需要你在自己的终端里原样跑一次，确认是不是同样报这个错。

**一个小问题。** 卡片类型的图标对应表写好了，但目前没有地方调用它。

**另一个小问题。** 微信远程要认“记下来”，得先在设置里重新安装一次技能。

## 4. 证据

### 单元测试

知识库相关的 19 项在 0.103 秒和 0.241 秒两批内全部通过，分别是 `KnowledgeTests` 17 项、`KnowledgeChatTests` 1 项、`KnowledgeNavTests` 1 项。全量是 168 项、14 个套件、零失败，21.482 秒，这个数字来自 K1 复核那一轮。

```sh
cd platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer \
  swift test --disable-sandbox --filter Knowledge
```

### 打包

签名校验 `codesign --verify --deep --strict` 通过，版本 1.1.0，构建号 `20261102100854`，可执行文件 SHA-256 是 `023bb88641e14cbc77bc221870f686887df7221aa1e2b2a0012c0d2684494f83`。

### 界面截图

下面五张是这次新增的知识库界面。全部是离屏渲染，用签名后的 `release/Dravion.app` 加 `--render-fixture` 拍出来的，夹具执行器全部指向 `/usr/bin/false`，不读真实知识库、不调模型。

阅读工作台是主界面，左边列表右边正文，知识库入口在侧栏里选中状态：

![知识库阅读工作台，浅色](assets/2026-11-02-k0-k1/light-kb-reading-workspace.png)

深色是浅字深底，没有蓝色主题色：

![知识库阅读工作台，深色](assets/2026-11-02-k0-k1/dark-kb-reading-workspace.png)

卡片详情分正文、来源与引用、修订三个页签：

![卡片详情，浅色](assets/2026-11-02-k0-k1/light-kb-card-detail.png)

入库记录能看到合并、入库、修改、撤销这几类动作：

![入库记录，浅色](assets/2026-11-02-k0-k1/light-kb-history.png)

采集浮层是粘贴文字的入口：

![采集知识浮层，浅色](assets/2026-11-02-k0-k1/light-kb-capture-paste.png)

### 回归截图

侧栏现在的顺序是工作台、群聊、员工、后台工作、自动化、收件箱、知识库、项目、设置：

![完整侧栏，浅色](assets/2026-11-02-k0-k1/light-sidebar.png)

工作台和群聊两个页面的离屏渲染，用来对比这次改动有没有碰到它们：

![工作台页面，浅色](assets/2026-11-02-k0-k1/light-page-dashboard.png)

![群聊页面，浅色](assets/2026-11-02-k0-k1/light-page-chat.png)

还有 16 张同类截图和逐张结论，在 `platforms/desktop/.build/k-verify-20261102/k1-shots/` 里，带 `manifest.tsv`。这个目录是构建产物，会被清理，要长期保留的图已经复制到本报告的 `assets/` 下。

## 5. 需要你决定的问题

**侧栏多了一个“自动化”入口。** 这个入口来自另一个已经确认的需求（F／R41），在 K0 开始之前就并进来了，K0 和 K1 两版截图里都有它，所以它不是知识库这次加的。但它和 K 的验收原文“只新增知识库入口”对不上，需要你定一条口径：把验收改成“原有入口的相对顺序不变，允许其他需求并行新增”，或者在验收时把它排除，或者让它挪位置。我倾向前一条，因为原有入口的顺序确实没动，多出来的那个背后有独立需求。

**`Scripts/test.py` 要不要加 `--disable-sandbox`。** 你在终端里原样跑一次就知道了。如果同样被沙箱拦下，把参数写进脚本能让所有人都跑得动；如果在你终端里正常，说明只是执行环境的限制，脚本不该改。我倾向先等你跑一次再决定。

## 6. 怎么自己复核

跑测试，注意这条命令带了 `--disable-sandbox`：

```sh
cd platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer \
  swift test --disable-sandbox --filter Knowledge
```

跑完整测试，原样跑有问题的话，先看报错是不是 `sandbox_apply`：

```sh
cd platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer python3 Scripts/test.py
```

看界面，直接打开打包好的应用，不要用离屏渲染：

```sh
open platforms/desktop/release/Dravion.app
```

## 7. 参考

- 阶段文档与完整完成记录：`docs/milestones/K-knowledge-base.md` 第 16 节
- 呈现规范：`docs/reporting.md`
- 需求编号：R31–R36，验收项 KAC01–KAC22
- 图标与源码来源：`docs/source-provenance.md`

---

本轮没有提交代码。改动全部留在 `desktop/scheduler-visuals` 分支的工作区里，包括这份报告和 `docs/reporting.md`。
