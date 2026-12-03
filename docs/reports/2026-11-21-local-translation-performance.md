# 本地翻译速度与内存实测

2026-11-22 状态更新：用户已撤销本地方案，权重和专用环境已删除，原代码转存为带许可的退役证据。本报告保留当时实测，当前实现见 [DeepSeek 流式翻译](2026-11-22-deepseek-streaming-translation.md)，原代码清单见 [退役源码](assets/2026-11-22-deepseek-streaming-translation/retired-local-source/manifest.json)。

日期：2026-11-21。范围：U 阶段，关联 R29／R78／R82／R96。

## 1. 一句话结论

本地模型确实已经安装，也会真实使用内存。短句的主要等待来自每次启动 Python、导入运行库和重新加载模型；翻译结束后进程退出，所以空闲时不常驻，单看应用主进程也容易漏掉这段内存变化。性能核查已完成。

## 2. 做完了什么

**查清等待发生在哪。** 在这台 M4 Max、36 GiB 内存的 Mac 上，直接运行安装版 worker，27 字中文用了 2.518 秒，67 字英文用了 1.324 秒，674 字英文回复用了 2.381 秒。这些是完整翻译并退出进程的耗时，首段分别在 2.315、1.152、1.278 秒出现；没有包含正常聊天模型的响应时间。

同一组文本的分阶段测量显示，运行库导入约 0.663–0.687 秒，模型加载约 0.354–0.383 秒。短句仅生成 13–19 个 token，生成速度约 132–141 token／秒。因此每次约一秒的重复初始化，比短句生成本身更费时；输入和回复分别翻译时，两边都会承担这项开销。

**测出速度与常驻内存的取舍。** 受控对照仅在诊断进程内保留同一模型，保持原 worker 的提示、采样和校验。七次对照的完整译文均与安装版一致，技术术语、代码、路径及链接保护通过核对。

| 合成文本 | 安装版完整耗时 | 模型已保留后的请求耗时 | 模型已保留后的首段 |
| --- | ---: | ---: | ---: |
| 中文短句，27 字符 | 2.518 秒 | 0.231 秒 | 0.086 秒 |
| 英文短句，67 字符 | 1.324 秒 | 0.187 秒 | 0.087 秒 |
| 英文回复，674 字符 | 2.381 秒 | 1.237 秒 | 0.194 秒 |

保留模型能省掉重复初始化，但空闲期间仍持有约 2.265 GB 的模型分配，此外还有缓存和 Python 开销。对照进程已退出；此次只完成调查和诊断程序，没有把常驻方式接入正式应用。

**解释内存为何不明显变化。** 安装版翻译进程按 100 毫秒采样，RSS 峰值约 2.320–2.631 GB；分阶段诊断的系统 RSS 峰值约 2.642–2.662 GB，MLX 分配峰值约 2.527–2.810 GB。RSS 与 MLX 是不同口径，不能相加，GB 在这里按十亿字节计算。

模型运行在独立 Python 进程中，结束后退出。点击“译”只保存开关，不预加载；同语言跳过、成功缓存命中也不推理。因此开关刚开启、只看 Dravion 主进程，或者翻译已经完成时，可能看不到模型占用。磁盘权重约 2.263 GB，与运行内存不是同一项。

## 3. 没做完什么

本轮请求的安装、运行、速度和内存核查均已完成，无需提供账号或重新安装模型。Muyu 的精确速度差值和后台提速方式没有实测：现有证据只确认它请求自己的云端接口，不能确认其服务端模型、硬件或缓存部署，也不能把本地对照结果当成 Muyu 的性能。

本次小样本没有重现几十秒的本地短句延迟。工作区只读摘要中有四条新的本地翻译完成记录，但没有完整结束耗时字段；八条旧员工路径记录另行保留，不能混入本地 worker 的性能统计。长文本、同时多个请求的排队和真实聊天耗时不由这三段样例推定。

## 4. 证据

本次证据都在仓库内，样例是合成文本，没有复制用户聊天、凭据或数据库。脚本直接运行安装版 worker，再执行分阶段和保留模型对照；所有调用都有 50 秒进程上限，模型推理保持离线。

[安装与硬件身份](assets/2026-11-21-local-translation-performance/measurement-1/metadata.json)记录模型版本、权重摘要、worker 与主入口摘要。安装版 worker 与源码逐字节一致，权重 SHA-256 与原安装清单一致；[完整实测结果](assets/2026-11-21-local-translation-performance/measurement-1/results.json)记录十次翻译、七次译文一致性对照及进程退出。

[工作区摘要](assets/2026-11-21-local-translation-performance/workspace-metadata.json)只含状态、数量与长度，不含正文和身份。[诊断程序检查](assets/2026-11-21-local-translation-performance/harness-checks-2.json)确认单独类型检查、Python 语法及缺模型时明确失败；首次类型命令因 TypeScript 7 要求 --ignoreConfig 被拒，[原失败回执](assets/2026-11-21-local-translation-performance/harness-checks.json)保留，没有放宽类型校验。

[最终源码检查](assets/2026-11-21-local-translation-performance/final-source-checks.json)再次确认诊断脚本的类型、语法和摘要；[真实进程识别检查](assets/2026-11-21-local-translation-performance/process-scan-check.json)验证含空格的 Python 安装路径及 macOS Framework 启动器能被识别，非 Python 命令被排除，测试进程退出。首次路径前缀识别失败的[回执](assets/2026-11-21-local-translation-performance/process-scan-check-1.json)保留，最终改按系统进程名与完整参数共同核对；此项只启动标准库探针，没有加载模型，不改变按 PID 采样的耗时或 RSS 数据。

[翻译回归](assets/2026-11-21-local-translation-performance/translation-regression/verification.json)通过 159 项宿主、38 项界面／草稿测试及桌面类型检查，分别用时 3.916、0.674、1.992 秒。测试覆盖缓存、完整结果门控、取消、串行和缺模型错误，不代表 Muyu 服务端已经验证。

整库首次执行 npm run verify 有一项既有 DSH 插件子进程回收用例失败，1,601 项通过、1 项跳过，详见[首轮回执](assets/2026-11-21-local-translation-performance/repository/verification.json)。该用例[单独复核](assets/2026-11-21-local-translation-performance/dsh-plugins-recheck.json)的两项测试通过；首次运行遗留的本轮测试子进程已按 PID、出生时间和精确脚本核对后[清理](assets/2026-11-21-local-translation-performance/plugin-test-cleanup.json)。这不是插件竞态修复，原失败证据保留。

随后按既有四分片方式完整重跑 verify 链，边界、许可、架构、集成设置、清理和类型检查均通过，1,602 项测试通过、1 项既有跳过。四片分别用时 14.314、4.709、21.288、9.993 秒，全部保持每进程组 60 秒硬上限，见[最终整库回执](assets/2026-11-21-local-translation-performance/repository-sharded/verification.json)。

此次新增的是开发诊断脚本，正式应用及推理源码未改，无需重新打包或做界面截图。内存指标依据 [MLX 官方内存说明](https://ml-explore.github.io/mlx/build/html/python/_autosummary/mlx.core.get_active_memory.html)和已安装的同版本 API；保留模型的对照方式参考 [MLX LM 官方 benchmark](https://github.com/ml-explore/mlx-lm/blob/main/mlx_lm/benchmark.py)，没有复制其源码。

## 6. 怎么自己复核

本节保留当时的复核方法；本地模型和运行入口已于 2026-11-22 撤销，当前按新 DeepSeek 报告复核。以下历史命令不应在现有版本中执行。

```sh
cd /Users/dragonfly/codeproject/Dravion
node --import tsx apps/desktop-client/scripts/profile-local-translation.ts --evidence-dir docs/reports/assets/local-translation-recheck
```

当时的本地版在执行翻译时出现短暂 Python 进程，完成后退出。当前 DeepSeek 版本已没有这条推理路径。

## 7. 参考

阶段完成记录见 [U 阶段](../milestones/U-universal-desktop.md#local-translation-performance-20261121)，需求与许可见 [独立本地翻译](../requirements.md#local-translation-service-20261121)和[来源登记](../source-provenance.md#local-translation-service-20261121)。前次实际 REA／Craft 的 Muyu 云端路径证据见[后端核查报告](2026-11-21-muyu-translation-platform-study.md)。

历史诊断源码见 [profile-local-translation.ts](assets/2026-11-22-deepseek-streaming-translation/retired-local-source/apps/desktop-client/scripts/profile-local-translation.ts) 与 [profile-translation-worker.py](assets/2026-11-22-deepseek-streaming-translation/retired-local-source/apps/desktop-client/scripts/profile-translation-worker.py)，当时沿用 [shared/translation.ts](../../apps/desktop-client/shared/translation.ts)、[host/local-translation.ts](assets/2026-11-22-deepseek-streaming-translation/retired-local-source/apps/desktop-client/host/local-translation.ts) 和 [local-translation/worker.py](assets/2026-11-22-deepseek-streaming-translation/retired-local-source/apps/desktop-client/local-translation/worker.py) 的规则。改动保留在 desktop/scheduler-visuals，未提交或推送；已有工作区改动保留。
