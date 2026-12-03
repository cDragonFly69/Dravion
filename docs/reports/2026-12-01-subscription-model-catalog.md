# 官方型号目录与调用渠道分离

新版已安装并打开，旧版程序包已删除。模型菜单自动读取官方公开目录；选择 Any、API 或订阅账号只改变调用渠道，供应商没有模型列表接口也不会挡住型号选择。

## 做完了什么

型号与渠道现在分别保存。浏览 GPT、Claude 等品牌不会换账号；同一客户端下切换渠道保留型号和思考等级，跨客户端继续使用原有的新会话流程。

目录通过官方公开接口读取，不发送账号凭据，也不调用 Any 等执行供应商的模型列表接口。成功结果缓存五分钟，重试会重新请求；网络或格式失败会明确显示，仍可输入型号 ID。目录表示官方公布的型号，不代表某个网关或订阅账号一定拥有调用权限。

聊天与 Code 继续共用模型菜单，保留此前还原的尺寸、品牌栏、过渡动画及思考控件。

已读取的默认目录包括 OpenAI、Claude、Gemini、DeepSeek、智谱、Kimi、MiniMax、Qwen。OpenAI、Claude、Gemini 使用各家官方仓库发布的目录或 SDK 声明，其余使用官方 API 文档；不要求用户先登录这些品牌。

安装版本为 `1.4.214-local.1796106356290.c276d0b22a8a`，位于 `/Applications/Tavro.app`，桌面快捷方式指向该版本。安装后观察到一个稳定可见窗口；按用户最新要求，删除了本次替换下来的旧包和上一轮保留的旧版备份。

## 没做完什么

xAI、Mistral 的官方来源在本机访问超时，本轮没有加入自动目录。仍可输入对应型号 ID 并选渠道调用，无需重配其他品牌；自动目录需要在官方来源可读取、格式得到验证后接入。

公开目录不是账号授权清单，也不是各品牌所有历史型号全集。Claude 会剔除 SDK 标记弃用的型号；Qwen 使用官方推荐型号。某个账号是否有权限、网关是否实现对应协议，仍由实际调用响应确定。

完整增量门禁没有全绿：42 项中 25 项通过，17 项失败，涉及已有更新器类型错误、Orca/Tavro 迁移基线、其他工具页的本地化与 React Compiler 等问题。本次格式、lint、定向测试和导入边界通过；完整失败输出已保留，无需用户为本次安装执行额外操作。

## 证据

最终安装包使用真实官方 HTTP 目录、隔离账号和合成聊天验证。网关的模型列表接口固定返回 404，验收期间对它的请求次数为零；聊天与 Code 都能选择 GPT-6-Astra，切换网关保留型号，浏览 Claude 不改当前路由。本轮没有发送真实生成消息，因此这些记录不证明推理权限。

- [安装包交互验收](assets/2026-12-01-subscription-model-catalog/packaged-ui-final/result.json)：真实主进程 IPC、官方目录和保存流程通过，隐藏窗口验证结束后清理了测试进程与临时账号。
- [构建回执](assets/2026-12-01-subscription-model-catalog/verification/release-build.result.json)与[签名及内容校验](assets/2026-12-01-subscription-model-catalog/package-result.json)：桌面、Web、移动端构建成功；2,220 个打包文件与冻结清单一致，22 个产品源码文件未在构建后变化。安装包使用本机开发证书签名，未公证。
- [安装回执](assets/2026-12-01-subscription-model-catalog/installation.json)与[旧包删除记录](assets/2026-12-01-subscription-model-catalog/old-app-cleanup.json)：新版已替换、打开并稳定显示，两个旧程序包已核对版本、摘要及占用情况后删除。
- [完整门禁结果](assets/2026-12-01-subscription-model-catalog/scoped-gate-result.json)及[失败输出](assets/2026-12-01-subscription-model-catalog/scoped-gate-output.txt)：保留未通过状态，真实 Git 索引未被验证脚本修改。

组件测试另行使用合成目录，覆盖故障和竞争条件。真实 HTTP 读取记录仅保存公开型号与来源摘要。

- [交互验证结果](assets/2026-12-01-subscription-model-catalog/official-routing-verification.json)：供应商目录请求为零，切换账号保留型号，品牌浏览不修改路由，失败后手工输入、刷新、慢响应隔离和窄屏检查通过。
- [可重现验证脚本](assets/2026-12-01-subscription-model-catalog/verify-official-routing.mjs)：运行后自动关闭本次浏览器和服务。
- [OpenAI 与 Claude 真实读取](assets/2026-12-01-subscription-model-catalog/public-http-probe.json)：公开官方来源 HTTP 200，分别解析 11 与 17 个型号。
- [其余六家真实读取](assets/2026-12-01-subscription-model-catalog/live-brand-catalogs.json)：全部 HTTP 200，Gemini 12、DeepSeek 2、智谱 25、Kimi 3、MiniMax 2、Qwen 3 个。这里只记录型号及来源摘要。

![安装包中的真实 OpenAI 官方目录](assets/2026-12-01-subscription-model-catalog/packaged-ui-final/installed-chat-picker.png)

![安装包中的真实 Claude 官方目录](assets/2026-12-01-subscription-model-catalog/packaged-ui-final/installed-claude-directory.png)

## 用户怎么自己复核

前置条件是仓库依赖已安装，使用 Node 24 与 pnpm 12.18.0，本机安装了 Google Chrome。下列检查使用临时页面及合成数据，不修改个人账号。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
TAVRO_BACKGROUND_LAUNCH=1 timeout 60 node docs/reports/assets/2026-12-01-subscription-model-catalog/verify-official-routing.mjs
```

桌面上的 Tavro 已是本次版本。打开模型菜单应自动显示官方型号；先选 GPT-6-Astra，再切换 API 渠道，型号应保持。Claude 品牌栏可独立浏览，不会因此切换执行账号。

## 参考

需求追溯到 [R97 补充](../requirements.md)，实施记录位于 [OT 桌面阶段](../milestones/OT-desktop.md)。产品读取入口为 `src/main/cc-switch/cc-switch-official-public-catalog.ts`，共享菜单入口为 `src/renderer/src/components/native-chat/session/options/controls/NativeChatSessionOptionPopover.tsx`。
