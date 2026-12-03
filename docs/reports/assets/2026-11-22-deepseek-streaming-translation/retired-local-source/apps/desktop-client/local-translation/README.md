# Dravion 本地翻译运行时

本模块只负责把现成 MLX LM 引擎接入 Dravion 的翻译状态机。模型与 Python 虚拟环境安装在当前用户的 Application Support/Dravion/translation/qwen3-4b-2507；不会打入应用归档，也不访问 Muyu 或聊天账号。

固定模型为 mlx-community/Qwen3-4B-Instruct-2507-4bit，提交 50d427756c6b1b2fe0c0a10f67fbda1fc8e82c1b。上游原模型为 Qwen/Qwen3-4B-Instruct-2507，提交 cdbee75f17c01a7cc42f958dc650907174af0554，Apache-2.0 许可全文保留在 LICENSE-Qwen.txt。量化模型由 MLX Community 用 MLX LM 0.26.2 转换；Dravion 不修改权重。

运行依赖 MLX LM 0.26.3、MLX 0.32.4 和 Transformers 4.55.4，依赖版本固定在 requirements.txt。MLX LM 和 MLX 的 MIT 许可分别保留在 LICENSE-mlx_lm.txt 与 LICENSE-mlx.txt；其余包的原始许可由 pip 随分发包安装。当前已验证目标为 Apple silicon、macOS 26 及以上、Python 3.12；没有声明 Windows 或 Intel Mac 支持。

在仓库根目录运行 scripts/install-local-translation.py，并指定永久证据目录，可重复安装。脚本固定来源、校验全部模型文件 SHA-256，并在完整安装之后写入 ready.json。下载只需要公网连接，不需要账号或 token。下载代理是安装参数，推理进程不继承它。

worker.py 每次只处理一条标准输入请求。它启用离线模式、禁止 Python socket 连接与监听，只加载本地模型文件；没有 HTTP 服务端口、工具、聊天历史或员工队列。宿主串行启动进程，通过标准输出接收部分译文与完成事件；正常完成、失败和取消都等待进程退出。只有明确完成且保护标记校验通过的译文才持久化并用于发送。

首次模型加载需要等待，后续仍按需启动进程；磁盘文件可由操作系统缓存。模型文件不随应用退出删除，推理进程和模型占用的进程内存会释放。模型翻译能力有局限，真实样例记录在本轮交付报告中。
