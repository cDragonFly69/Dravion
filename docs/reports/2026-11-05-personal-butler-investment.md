# P 私人管家规则确认与投资资料追加

日期：2026-11-05。范围：R50、R52，延续私人管家交付。

## 1. 一句话结论

管家的默认方式已按用户确认定为提醒和建议，最终由用户决定。投资项目按用户已有书面授权的明确声明完成私人知识库导入；文章中的七个项目现在都能检索其已采集内容。

## 2. 做完了什么

**确认管家方式。** 用户选择“提醒和建议：发现与目标、偏好或旧决定冲突时提醒，由我决定”。该选择已写入需求和ADR，已安装实现本来就采用同一规则，因此没有重复修改或重打应用。

**完成投资资料导入。** investing-for-beginners固定在70e26f38921769f94984ea58959764762eab95fc。已导入919篇正文、5份图中文字和1份许可文件，共925份文档、935个片段。6张图的原件全部核对Git blob和SHA256，JPG字幕已在正文中，五张SVG的文字另外保留。

七项目现在合计2185份文档、2999个不同卡片。每个回执cardID均已在本机知识库只读查询中找到，缺失0；加上原有2条，本机共有3001条知识。

**登记用途授权。** AUTH-20261105-INVESTMENT-PRIVATE依据用户“已有书面授权：允许导入本人本地私人知识库”的声明，范围为本人本地私人知识库及其RAG检索。保留原始专有许可，不扩展商业使用或再分发权利；未提供的授权文件、合同编号、期限和条款没有编造。

内容仍留在本机私有资料目录，通过正在运行的Dravion inbox及知识库单写者入库。没有执行上游代码，没有把正文放进产品仓库，也没有为此次验证向外部模型发送投资材料。

## 3. 没做完什么

本次完成的是资料导入和本机检索验证。项目引用的第三方外链、书籍、论文和视频未逐一读取，图形的全部视觉细节也未转换为知识；若继续学习，需要指定具体引用及可访问、允许使用的正文。

主交付报告中的Temporal完整测试超时和当前Codex连接403没有在本次重测。此次没有修改应用代码，不能据此宣称那些既有验证限制已解决。

## 4. 证据

入库验证使用实际应用回执，检索验证使用真实知识库的隔离备份；它们不证明投资观点准确，也不证明模型回答质量。

| 检查 | 结果 |
| --- | --- |
| 投资内容 | 925文档，739608字节，935卡片 |
| 全部回执核对 | 2999个不同cardID，缺失0 |
| 市盈率查询 | 命中投资项目，背景约974 tokens |
| 债券久期查询 | 命中投资项目，背景约882 tokens |
| 投资决策框架查询 | 命中图中文字，背景约942 tokens |

三个查询计时分别343、373、1211ms。每次包含管家上下文构建和额外一次recall，未调用模型，不当作模型响应速度。

- [授权范围记录](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-05-personal-butler-investment/authorization.json)、[导入与全量回执核对](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-05-personal-butler-investment/import-summary.json)。
- [六张图的来源与覆盖](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-05-personal-butler-investment/media-coverage.json)、[真实语料检索结果](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-05-personal-butler-investment/retrieval.json)。
- [七项目逐文档来源与哈希](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-05-personal-butler/source-ledger.json)、[七项目最新汇总](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-05-personal-butler/import-summary.json)。

## 5. 用户怎么自己复核

打开Dravion知识库，搜索“市盈率”或“投资决策框架”，可查看新资料及固定来源。私人管家聊天会按当前问题召回有关片段；相关片段会随请求发送给用户选择的模型，知识库本身仍在本机。

本机已有本次快照及Python时，下面的命令可以重新校验内容、来源、哈希和分块，不写入知识库。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 scripts/import-personal-knowledge.py \
  '/Users/dragonfly/Library/Application Support/RelayNative/knowledge-imports/2026-11-05-wechat-butler/investment-manifest.json' \
  --receipts /tmp/dravion-investment-audit.json
```

## 6. 参考

本次沿用已实现的导入器和单写者知识库，只追加资料与登记记录。原生测试、安装与界面证据继续使用主交付版本。

- [主交付报告](/Users/dragonfly/codeproject/Dravion/docs/reports/2026-11-05-personal-butler.md)、[P完成记录](/Users/dragonfly/codeproject/Dravion/docs/milestones/P-personal-butler.md)、[来源与授权登记](/Users/dragonfly/codeproject/Dravion/docs/source-provenance.md)。
- [现有导入器](/Users/dragonfly/codeproject/Dravion/scripts/import-personal-knowledge.py)、[管家提醒规则](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Knowledge/PersonalMemory.swift)。

没有提交、推送或改动其他项目。原始采集清单和授权前快照保留为历史，当前导入清单已指向获准使用的快照。
