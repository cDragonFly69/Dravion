# 自动化脚本收成一行，放在账号自动化页

日期：2026-11-12
范围：账户菜单 → 自动化（`activeView === "routines"`）；`Dravion 功能` 弹层里的“自动化”整页移除
结论：那一页回到本来的样子（筛选、列表／日历、新建、空状态都不动），顶部只多一行 34px 的“自动化脚本”，展开才见 8 个脚本；安装版已更新到构建 `20261112230140`

## 1. 一句话结论

先前的做法是在页顶铺一整块“内置模块”列表，把这一页的性子改掉了。现在收回成一行：`⚡ 自动化脚本  8 个 · 已装 7 个  ˅`。不点它，页面跟原来完全一样；点开才是脚本列表，装、启停、按参数跑、卸载、删除、新建都还在里面。弹层里的自动化页仍然不回来。

## 2. 做完了什么

**页面回到原样。** `TriggersPage.tsx` 现在只多两行：一行 import，一行 `<DravionAutomationModules />`，放在 `LimitWarnings` 之前。上一版为了不让空状态和模块列表打架而加的 `dravionModules` 计数与条件判断全部撤掉，列表和“你的机器人可以自己做事”的空状态恢复成上游原有的判断（只看 `all.length` 和 `state.hydrated`）。部门筛选、列表／日历切换、右上角新建都按原逻辑走，仍然只服务 routine。

**脚本收成一行。** `renderer/dravion-automation-modules.tsx` 的默认状态是一个 34px 高的整行按钮：闪电图标、“自动化脚本”、“8 个 · 已装 7 个”、右端箭头。点开才渲染脚本列表——每行是状态点、名称（再点展开细节）、一句说明、第三行的“上次运行 11/2 15:47 · 成功”或“手动运行，还没跑过”或“未安装”，右侧已装是开关（`automation.update`）、未装是“安装”（`automation.install`）。展开后的细节面板没有缩水：执行步骤、`会影响：…`、工作项目下拉＋参数输入、“运行一次”“卸载”，自建脚本多一个“删除脚本”，该脚本最近三次运行折叠在下面。

**新建改名“新建脚本”，挪到列表下方。** 展开后脚本卡片底部有一个“＋ 新建脚本”，点开就地长出表单：名称、运行位置、说明、若干步骤、是否必须先选项目；保存时 `automation.save` 写文件、`automation.install` 直接装上，列表原地刷新并展开新脚本。宿主命令一个没加，本轮没动 Swift。

**弹层里仍然没有自动化。** `DravionExtension.tsx` 的导航项去掉“自动化”，`pages` 只剩员工、知识库、模型与连接、调度设置、GitHub、额度与用量、桌面组件；`work.tsx` 里那一段自动化页面上轮已删，`styles.css` 的 `.dv-automation-*` 也已清掉。旧的工作流／回执深链照旧关掉弹层、`showRoutines` 落到这一页。

**已打进安装版。** 渲染层重建、资源重新签名、`electron-builder --mac dir --arm64` 打包后替换 `/Applications/Dravion.app`，上一版在 `release/previous/Dravion-20261112.app`，构建号 `20261112230140`。

## 3. 没做完什么 / 需要你知道的

现在这一页是“routine 的空状态 + 顶部一行脚本库”。routine 那边没有任何数据，所以空状态那句“你的机器人可以自己做事”会和旁边 8 个已装脚本并排出现——这是保留原页面的代价。如果你希望有脚本时就把空状态收掉，或者反过来让脚本库只在有 routine 时才出现，都是一句话的改动，说一声。

页头那排仍是上游的：`All departments`（语言包缺这条中文）、列表／日历、右上角“新建”（建的是 routine，宿主里没有 routine 数据，点了不会产出能跑的东西）。要不要一起收掉，等你定。

脚本列表按“已安装优先”排序，没有搜索和分组；参数只有字符串输入框（宿主 `Parameter` 也只有 key/label/default/required）；日历视图里看不到脚本——它们只有 manual 触发。

单测 26 文件 349 项、侧栏 44 项通过，`check-boundaries` ok；`test/server.test.ts` 之后那次未处理 `EPIPE` 是既有问题，本轮没碰。隔离预览（`DRAVION_FIXTURE=1`）按设计拒绝自动化命令，所以安装／新建／删除只在无 fixture 的安装版验证，验完把真实数据目录复原。

## 4. 证据

### 之前 / 之后

上图是上一轮：自动化在 `Dravion 功能` 弹层里。下图是现在：账户 → 自动化页，除了顶部一行“自动化脚本”，页面就是原来那张脸。

![之前 / 之后](assets/2026-11-12-account-automation/before-after.png)

### 账户菜单里的入口

![账户菜单](assets/2026-11-12-account-automation/account-menu.png)

### 折叠状态（34px 一行）

![折叠](assets/2026-11-12-account-automation/collapsed-light.png)

### 展开后

展开才是脚本列表，8 个、7 个已装开、1 个未装；“＋ 新建脚本”在卡片下方。

![展开](assets/2026-11-12-account-automation/expanded-light.png)

### 单个脚本的细节

执行步骤、`会影响`、工作项目与 `Dravion 桌面端源码目录` 参数、“运行一次 / 卸载”，下面是最近运行。

![细节](assets/2026-11-12-account-automation/script-open-light.png)

### 新建脚本

![新建脚本](assets/2026-11-12-account-automation/new-script-light.png)

### 深色

![深色折叠](assets/2026-11-12-account-automation/collapsed-dark.png)

![深色展开](assets/2026-11-12-account-automation/expanded-dark.png)

### 弹层导航里没有自动化

![Dravion 弹层](assets/2026-11-12-account-automation/dravion-panel.png)

### 机器可读的验证结果

`assets/2026-11-12-account-automation/validation.json`：构建号、测试数、折叠时行高与脚本数量、展开后数量、空状态是否可见、弹层导航项、新建并删除探针脚本的前后状态。

## 5. 怎么验的

- `npx tsc --noEmit -p tsconfig.json` 无输出；`npx vitest run --config vitest.config.ts` 26 文件 349 用例通过；`npx vitest run --config renderer/sidebar-workspace.vitest.config.ts` 44 用例通过；`node scripts/check-boundaries.mjs` ok。
- `test/account-automation-port.test.ts` 五条：弹层不再有 `AutomationPage`、`TriggersPage` 只挂一个入口且空状态判断回到上游原文（不含 `dravionModules`）、组件默认 `useState(false)` 折叠、仍只用宿主那六个 `automation.*` 命令、旧链接改走 `showRoutines`。
- 安装版（无 fixture、真实数据）用 CDP 探针打开账户菜单 → 自动化：折叠时读到 `自动化脚本 8 个 · 已装 7 个`、`aria-expanded=false`、行高 34px、脚本行 0 条、空状态可见；点开后 8 条；再展开 `dravion-bundle-restart` 看步骤与运行表单；切 `midnight` 复看折叠与展开，然后把 `omb-skin` 还原成原值。
- 新建 + 删除：展开 → “新建脚本” → 填“预览探针 / 打印一行 / `echo dravion-probe`” → “创建并安装” → 提示“已创建并安装「预览探针」”；点“删除脚本” → “已删除「预览探针」”，列表回到 8 条，`~/Library/Application Support/RelayNative/automations/scripts` 为空，`installed.json` 与操作前逐字节一致（7 条）。
