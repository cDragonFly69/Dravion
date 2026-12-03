# 21st.dev 社区图标库（前端 UI 参考库）入库报告

日期：2026-11-02
范围：核实 `https://21st.dev/community/icons` 的页面内容、图标集与许可证；记录随后经知识库收件箱入库并搜索确认的过程。
结论：网页核实完成，页面可公开访问；已入库为技能卡 `kc_01M6DNB76KWZCMY5XA6PME6Z8D`，搜索“21st”可以搜到。

## 1. 一句话结论

21st.dev 的社区图标页可以打开，它是一个把多个开源图标集放在一起做语义搜索和复制的前端资源库，不登录也能浏览。页面列出的 11 个图标集大多能在官方仓库找到对应许可证，但 Remix Icon 的标注与官方许可证文件不一致，Hugeicons 的 MIT 只覆盖免费集，拷贝前必须逐个核对。卡片已经入库，搜索“21st”可以搜到。

## 2. 网页核实

### 2.1 访问结果

2026-11-02 用 `curl -sS -L` 直接请求 `https://21st.dev/community/icons`，返回 HTTP 200，最终地址没有跳转，内容类型是 `text/html; charset=utf-8`，响应大小 397,210 字节。页面标题为“17,579 open-source icons for React & Next.js | 21st”。

请求时未登录，页面正文由服务端直接渲染，没有出现登录墙或跳转登录页。随后用 headless Chrome 以 1440×2200 的窗口截了一张图，截图和页面正文摘录都放在证据目录。页面上的复制按钮没有实际点击，复制行为只按页面自述记录。

### 2.2 这是什么

21st.dev 是面向 React 和 Next.js 的社区 UI 资源站，`/community/icons` 是它的图标库页面。页面把 Lucide、Tabler、Phosphor、Hugeicons、Remix、Heroicons 和 line-md 等开源图标集放在同一个搜索里，主打“按意思找图标”，而不是按文件名找。页面写明共有 17,579 个图标，其中 2,111 个带悬停动画。

页面属于 21st Library。它写明完整图标随 Builder、Builder + AI 和 Team 方案提供，同时提供“Get 21st free”的免费入口。我没有登录，因此没有核实免费账户具体能复制多少图标，只能确认公开目录可以浏览。

### 2.3 图标集与许可证

页面按图标集列出 11 张卡片，数量分别是 Phosphor 9,072、Tabler 6,184、Hugeicons 5,065、Remix 3,188、Lucide 1,768、Heroicons 1,288、Material Line 1,218、AnimateIcons / Lucide 580、Lucide Animated 466、Heroicons Animated 316、AnimateIcons / Hugeicons 206。页面顶部和“Browse by family”的合计是 17,579，但把 11 张卡片的数字相加会得到 29,351，页面没有解释这两个口径的差别，所以不能把卡片数字直接当去重后的图标总数。

下表是页面标注与官方 LICENSE 文件的对照。所有官方链接都在 2026-11-02 返回 HTTP 200，文件首行和 SHA-256 记在 `license-checks.txt`。

| 图标集（页面署名） | 21st.dev 标注 | 官方文件核实 | 官方 LICENSE |
| --- | --- | --- | --- |
| Phosphor Icons（Phosphor Icons） | MIT | MIT | [phosphor-icons/core](https://github.com/phosphor-icons/core/blob/main/LICENSE) |
| Tabler Icons（Paweł Kuna） | MIT | MIT | [tabler/tabler-icons](https://github.com/tabler/tabler-icons/blob/main/LICENSE) |
| Hugeicons（Hugeicons Pro） | MIT | MIT，但只覆盖免费 Stroke Rounded 集 | [hugeicons-react](https://github.com/hugeicons/hugeicons-react/blob/main/LICENSE.md) |
| Remix Icon（Remix Design） | Apache-2.0 | Remix Icon License v1.0，自定义许可，不是 Apache-2.0 | [RemixIcon/License](https://github.com/Remix-Design/RemixIcon/blob/master/License) |
| Lucide（Lucide） | ISC | ISC | [lucide-icons/lucide](https://github.com/lucide-icons/lucide/blob/main/LICENSE) |
| Heroicons（Tailwind Labs） | MIT | MIT | [tailwindlabs/heroicons](https://github.com/tailwindlabs/heroicons/blob/master/LICENSE) |
| Material Line Icons（Vjacheslav Trushkin） | Animated MIT | MIT | [cyberalien/line-md](https://github.com/cyberalien/line-md/blob/main/license.txt) |
| AnimateIcons / Lucide（Avijit Dey） | Animated MIT | MIT，图标形状来自 Lucide（ISC） | [animateicons/LICENSE](https://github.com/Avijit07x/animateicons/blob/main/LICENSE) |
| Lucide Animated（dmytro） | Animated MIT | MIT | [pqoqubbw/icons](https://github.com/pqoqubbw/icons/blob/main/LICENSE) |
| Heroicons Animated（Aniket Pawar） | Animated MIT | MIT | [heroicons-animated](https://github.com/Aniket-508/heroicons-animated/blob/main/LICENSE) |
| AnimateIcons / Hugeicons（Hugeicons Pro） | Animated MIT | 动画代码 MIT；形状来自免费 Hugeicons 集（MIT） | [animateicons LICENSE](https://github.com/Avijit07x/animateicons/blob/main/LICENSE) 和 [Hugeicons LICENSE](https://github.com/hugeicons/hugeicons-react/blob/main/LICENSE.md) |

许可证有两处需要单独说明。Remix Icon 的页面标签是 Apache-2.0，npm 包 `remixicon@4.9.1` 的 `package.json` 也还写着 Apache-2.0，但同一版本仓库里的 `License` 文件已经是 2026 年 1 月的 Remix Icon License v1.0，GitHub 把它识别为 NOASSERTION。这份自定义许可允许商用和修改，但禁止单独售卖图标，也禁止拿它做竞争性图标库，所以不能按 Apache-2.0 直接拷贝。

Hugeicons 的问题是免费集与 Pro 集混在同一个署名下。[官方许可页](https://hugeicons.com/license-agreement)写明免费 Stroke Rounded 图标（6,000 多个，含 `@hugeicons/core-free-icons`）是 MIT，Pro 图标（60,000 多个，10 种风格）另有一份付费协议。AnimateIcons 的[第三方声明](https://github.com/Avijit07x/animateicons/blob/main/THIRD_PARTY_NOTICES.md)也说明它的 Hugeicons 形状来自免费 MIT 集。页面标注的 MIT 只能用在免费集上，Pro 图标不能按 MIT 处理。

### 2.4 怎么检索和使用

这个页面是“搜索后复制”，不是 npm 包安装页。页面给出的检索方式是按语义描述搜索，例如输入“my team”“user plus”，而不是输入 `user-plus.svg` 这样的文件名。搜索结果可以用“Browse by family”按图标集过滤，也可以用“Browse by category”按界面、箭头、设备、社交等分类过滤。

使用步骤是页面自己的说明：先选输出格式，页面提供 React、SVG、Vue、React Native 四个标签页；再点图标复制。页面原话是“Click to copy as a React component, plain SVG, Vue or React Native”。其中 React 这一项页面只写“React component”，没有进一步说明是 JSX 还是 TSX。页面没有给出 npm 包名或安装命令，也没有说明复制出来的代码采用什么组件封装，这部分需要在真正取用某一枚图标时再看。

页脚有“CLI & MCP”入口，但图标页正文没有说明它和图标库的关系，我没有核实，不把它当成可用的批量获取方式。需要批量引入时，优先回到各图标集的官方仓库和 npm 包，而不是依赖这个聚合页。

### 2.5 使用边界与坑

对 Dravion 来说，这个库只作为网页端和新界面的参考，不替换现有规则。桌面端继续按 `platforms/desktop/AGENTS.md` 只用 Phosphor，侧边栏默认 regular、选中项用 duotone，不因为这里收录了其他图标集就引入新的图标库。

真正取用图标时，坑主要在许可证和来源登记，不在页面能不能打开：

- 图标来自多个图标集，许可证各不相同；拷贝前逐个核对对应图标集的官方 LICENSE，并在 `docs/source-provenance.md` 登记来源、版本和许可。
- Remix Icon 不能按页面的 Apache-2.0 标签处理；Hugeicons 要区分免费 MIT 集和 Pro 付费集。
- 动画图标是在基础图标形状上二次加工的，除了动画项目的 MIT，还要保留基础图标集（Lucide 的 ISC、Hugeicons 免费集的 MIT）的版权声明。
- 21st.dev 的方案只决定你能不能方便地复制，不改变上游图标集本身的许可证。
- 页面顶部的 17,579 与各卡片数字不是同一个口径，做覆盖率统计时不要混用。

## 3. 入库与搜索验证

原任务的入库步骤没有完成。员工跑在只能写项目目录的沙箱里，往知识库收件箱写文件被系统拒绝，它没有找到别的入库办法，任务却被判成完成。原因和修复见 `docs/reports/2026-11-02-copy-button-and-employee-knowledge.md`。

修复后，2026-11-02 16:17 经收件箱的 `knowledge` 动作入库：卡片 `kc_01M6DNB76KWZCMY5XA6PME6Z8D`，类型 skill（技能／工具），标题“21st.dev 社区图标库（前端 UI 参考库）”，标签“前端、UI、图标、UI参考库”，小节为用途、用法、适用场景、坑，内容取自上面第 2 节的核实结果。在知识库索引里搜索“21st”得到两条：这张技能卡，以及同日 15:48 从网页链接采集的整页笔记 `kc_01M6DKQ33TWN42VNYE8ZKX25QX`。

## 4. 证据

页面截图是在 2026-11-02 用 headless Chrome 对公开页面做的整页视口截图，能证明当时页面显示了 11 个图标集、各自数量与许可标签，以及 React、SVG、Vue、React Native 四个复制格式标签。它不能证明复制按钮真的可用，也不能代替对每个图标集官方仓库的许可证核对。

![21st.dev 社区图标页](assets/2026-11-02-21st-dev-icons-knowledge/21st-icons-page.png)

`page-check.txt` 保存了请求的 HTTP 状态、最终地址、响应大小、页面标题和正文摘录；`license-checks.txt` 保存了 11 个图标集官方许可证文件的请求地址、HTTP 状态、首行和 SHA-256，以及 Remix 与 Hugeicons 两处差异的说明。

## 5. 怎么自己复核

先确认网络能访问 21st.dev，然后在仓库根目录执行下面的命令。截图需要本机安装 Google Chrome。

```sh
curl -sS -L -o /tmp/21st-icons.html \
  -w 'HTTP %{http_code} %{content_type} %{size_download}\n' \
  https://21st.dev/community/icons

grep -o '<title>[^<]*</title>' /tmp/21st-icons.html

"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless=new --no-sandbox --disable-gpu --hide-scrollbars \
  --user-data-dir=/tmp/chrome-21st --window-size=1440,2200 \
  --virtual-time-budget=12000 \
  --screenshot=/tmp/21st-icons-page.png \
  https://21st.dev/community/icons
```

许可证可以逐个打开报告表格里的官方链接，或者直接重跑 `license-checks.txt` 里记录的 raw 地址。重点核对 Remix 的 `License` 首行是不是 “Remix Icon License v1.0”，以及 Hugeicons 许可页对免费集和 Pro 集的区分。

## 6. 参考

- 被核实的页面：`https://21st.dev/community/icons`
- 呈现规范：`docs/reporting.md`
- 桌面端图标规则：`platforms/desktop/AGENTS.md` 的“界面规范”第 3 条
- 来源登记：`docs/source-provenance.md`
- 页面与许可证证据：`docs/reports/assets/2026-11-02-21st-dev-icons-knowledge/`

---

核实一轮只新增报告和证据文件；入库在修复后由收件箱完成。没有提交、切分支或推送。
