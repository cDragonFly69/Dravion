# 桌面端开源发布

## 一句话结论

Dravion 桌面端已经以“界面开源、核心二进制”的方式发布到公开仓库 `cDragonFly69/Dravion`，任何人不登录克隆后都能按 README 构建并启动；核心源码、服务端平台和内部文档没有进入这个仓库，但原仓库此前公开过的旧提交仍可能被按编号访问。

## 做完了什么

公开仓库现在只有一个全新历史的提交，内容是用户可以拿去构建和修改的部分。

- 开源部分采用 Apache-2.0：桌面应用的界面与外壳、连接平台的客户端 `DravionKit`、桌面小组件和打包脚本。
- 核心以二进制提供：`RelayCore.xcframework` 包含调度、派发、员工、自动化脚本、业务流程、知识库与客户端连接器，另有豆包与 WorkBuddy 的直连组件；许可说明允许免费使用和随应用再分发，禁止反向工程。
- 脱敏处理：去掉了核心框架里含本机路径的 `abi.json`，来源清单中的本机路径改成通用描述，提交作者使用 GitHub 匿名邮箱。
- 受限许可的 OpenBot 代码和 AGPL 的模型网关都没有带入。

为了防止以后误把完整源码推到公开仓库，主仓库 `origin` 的推送地址被设成了无效值，拉取不受影响。

## 没做完什么

有三件事没有完成，原因都不在代码层面。

- 旧提交的彻底清除：覆盖 `main`、删除 `m6/workbench` 之后，旧提交在一段时间内仍可能被按编号访问，已克隆或 Fork 的副本无法收回。要彻底清除需要用户联系 GitHub 支持。
- 二进制里的文字没有加密：提示词等字符串可以用 `strings` 读出，看不到的是源码与逻辑结构。需要的话可以再加字符串混淆。
- 开源版是 2026-11-02 11:20 的快照，主仓库之后的改动不会自动同步，更新时需要重新编译核心再推送。

## 证据

两次实际启动证明开源版可用，一次来自导出目录，一次来自匿名克隆。

- 导出目录 `~/codeproject/Dravion-oss` 构建打包后，用全新数据目录启动，显示首次使用的引导页，截图见 `docs/reports/assets/2026-11-02-open-source-release/oss-first-launch.png`；开源部分 12 项测试全部通过。
- 匿名克隆 `https://github.com/cDragonFly69/Dravion.git` 后，执行 README 中的四步：准备执行器、编译、打包签名、启动。应用正常运行并生成完整数据目录，命令行入口 `--run-automation` 能调用核心并返回“脚本未安装”的正确提示。这次窗口截图因截屏权限被系统拒绝，没有留下图片。
- 推送结果：远端只剩 `refs/heads/main`，指向提交 `6a8ad8c`。

截图证明的是界面能启动、核心能加载，不证明各连接器在别人机器上一定可用，那取决于对方本机安装和登录了哪些客户端。

## 用户怎么自己复核

需要 Apple Silicon 的 Mac、Xcode 26 和一个 Apple Development 签名证书，另外先装好 `xcodegen` 和 `zstd`。

```sh
git clone https://github.com/cDragonFly69/Dravion.git && cd Dravion
export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
./Scripts/prepare-sidecars.sh
swift build --product Relay
python3 Scripts/bundle.py --open
```

想不影响正在用的数据，可以在启动前设置 `RELAY_DATA_DIR` 指向一个临时目录。

## 参考

开源仓库的构成说明在它自己的 `README.md`、`NOTICE.md` 和 `Binaries/LICENSE-RelayCore.md`。本地导出目录是 `~/codeproject/Dravion-oss`，核心框架的编译方式是在一份临时副本里给 `RelayCore` 加动态库产品后用 `xcodebuild archive`（开启 `BUILD_LIBRARY_FOR_DISTRIBUTION`）归档，再手动装入公开接口文件。恢复主仓库推送地址的命令是 `git -C ~/codeproject/Dravion remote set-url --push origin <新的私有仓库地址>`。
