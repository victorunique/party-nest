# Party Nest - UI/UX 详细设计文档 (UI/UX Detailed Specification v4.0 GA)

- **关联基线文档**：[PRD.md](./PRD.md) (v4.0 GA) | [SYSTEM_ARCHITECTURE.md](./SYSTEM_ARCHITECTURE.md) (v4.0 GA)
- **文档版本**：v4.0 GA
- **文档日期**：2026 年 11 月 23 日
- **界面语言**：标准英式英语 (`en-GB`)
- **核心设计理念**：Guest 端 Mobile-First 纯粹私人邀请函体验 + Admin 端高效清晰的单屏掌控力 + WCAG 2.2 AA 无障碍高对比度

---

## 目录

1. [设计哲学与体验原则](#01-设计哲学与体验原则)
2. [双主题视觉系统与 Design Tokens (Boys & Girls)](#02-双主题视觉系统与-design-tokens-boys--girls)
3. [9 款原创 SVG 插图变体视觉规范](#03-9-款原创-svg-插图变体视觉规范)
4. [字体排印、间距与响应式网格系统](#04-字体排印间距与响应式网格系统)
5. [Guest 受邀端详细界面与交互设计 (`/invite/:publicToken`)](#05-guest-受邀端详细界面与交互设计-invitepublictoken)
6. [Admin 管理后台详细界面与交互设计 (`/admin/*`)](#06-admin-管理后台详细界面与交互设计-admin)
7. [印刷级二维码 (QR Code) 视觉与导出规范](#07-印刷级二维码-qr-code-视觉与导出规范)
8. [微交互、加载反馈、异常处理与无障碍设计](#08-微交互加载反馈异常处理与无障碍设计)
9. [全视口响应式验收检查表 (Pixel-Perfection Checklist)](#09-全视口响应式验收检查表-pixel-perfection-checklist)

---

## 01. 设计哲学与体验原则

1. **双面视觉人格 (Dual Visual Persona)**：
   - **Guest 受邀端 (`/invite/:publicToken` & `/i/:publicToken`)**：呈现如同一张精美的定制电子邀请卡。温暖、欢快、零工具感，仅在页脚保留一行精致低调的响应式署名（宽屏：**`Powered by Party Nest · Built by Victor`**；手机窄屏：**`Party Nest · Built by Victor`**）。
   - **Admin 管理端 (`/admin/*`)**：采用现代、清爽的高对比度 SaaS 工作台风格（Slate / Indigo 中性专业配色），突出数据可读性、一键审批效率与移动端/桌面端全字段快速编辑体验。
2. **3 秒首屏黄金法则 (3-Second Above-the-Fold Rule)**：
   - 受邀家长用手机扫纸质邀请卡二维码后，在 `375×667` 首屏内无需滚动即可一眼获取 4 个最核心信息：**谁的几岁生日**、**哪一天 (Party Date)**、**接送时间 (Drop-off & Collection Time)**、**在哪里 (Venue Name)**。
3. **零认知负担的一次提交流程**：
   - 表单默认收起非必要项，家长先点击大尺寸的 **`Yes, we'll be there!`** 或 **`Sorry, we can't make it`**，再平滑展开对应字段。
   - 动态添加多名受邀儿童（`+ Add another invited child`）与多名随行兄弟姐妹（`+ Add a sibling`）采用直观的标签行增删设计，单手大拇指即可轻松完成操作。
4. **色彩对比度与可读性绝对优先**：
   - 所有主题插图和彩色背景仅出现在页面顶部的 Hero 区域与外围衬底；所有承载文字与表单输入的卡片表面均采用高纯度亮色底（`#FFFFFF`），确保正文对比度 **≥ 7:1（远超 WCAG 2.2 AA 的 4.5:1 要求）**。

---

## 02. 双主题视觉系统与 Design Tokens (Boys & Girls)

系统通过根容器属性 `data-theme="boys" | "girls"` 动态映射 CSS Custom Properties，使同一套组件树无缝切换两套视觉风格。

### 2.1 Boys 主题预设 (`data-theme="boys"`) — 活力冒险蓝

| Token 名称 | CSS 变量名 | 色值 (Hex) | 用途与对比度说明 |
| :--- | :--- | :--- | :--- |
| **Primary Brand** | `--theme-primary` | `#175CD3` | 主按钮背景、核心图标、选中态边框（配纯白文字对比度 `5.8:1` AA 通过） |
| **Primary Hover** | `--theme-primary-hover` | `#1849A9` | 主按钮悬停/按压态（配纯白文字对比度 `8.1:1` AAA 通过） |
| **Primary Soft** | `--theme-primary-soft` | `#EFF8FF` | 时间高亮卡背景、受邀儿童姓名标签底色 |
| **Canvas Background**| `--theme-bg-canvas` | `#F0F7FF` | 页面整体外围衬底色（搭配微妙的云朵/几何渐变 `linear-gradient(180deg, #E0F2FE 0%, #F0F7FF 100%)`） |
| **Card Surface** | `--theme-surface` | `#FFFFFF` | 内容卡片与表单容器纯白背景，确保文字绝对清晰 |
| **Accent Highlight**| `--theme-accent` | `#FDB022` | 年龄徽章、星光点缀、重要提示图标底色（配深色文字 `#0F172A` 对比度 `10.4:1`） |
| **Accent Soft** | `--theme-accent-soft` | `#FFFAEB` | Drop-off / Collection 提示框或注意事项柔光底色 |
| **Text Primary** | `--theme-text-primary` | `#0F172A` | 主标题与正文颜色（在纯白卡片上对比度 `18.1:1`） |
| **Text Secondary** | `--theme-text-secondary`| `#475569` | 辅助说明与字段标签（在纯白卡片上对比度 `7.5:1`） |
| **Border Subtle** | `--theme-border` | `#BFDBFE` | 卡片外边框与分割线 |

### 2.2 Girls 主题预设 (`data-theme="girls"`) — 梦幻甜美粉紫

| Token 名称 | CSS 变量名 | 色值 (Hex) | 用途与对比度说明 |
| :--- | :--- | :--- | :--- |
| **Primary Brand** | `--theme-primary` | `#C83E7B` | 主按钮与可交互核心色（基于初稿 `#E86BA4` 深化按钮底色，配纯白文字对比度 `5.2:1` 达标 WCAG AA；`#E86BA4` 用于 Hero 装饰与渐变主色） |
| **Primary Decorative**| `--theme-primary-deco` | `#E86BA4` | Hero 丝带、插图主色调、高亮边框装饰 |
| **Primary Hover** | `--theme-primary-hover` | `#A62E63` | 主按钮悬停/按压态（配纯白文字对比度 `7.4:1`） |
| **Primary Soft** | `--theme-primary-soft` | `#FDF2F8` | 时间高亮卡背景、受邀儿童姓名标签底色 |
| **Canvas Background**| `--theme-bg-canvas` | `#FFF5F9` | 页面整体外围衬底色（搭配柔和渐变 `linear-gradient(180deg, #FCE7F3 0%, #FAF5FF 100%)`） |
| **Card Surface** | `--theme-surface` | `#FFFFFF` | 内容卡片与表单容器纯白背景 |
| **Accent Highlight**| `--theme-accent` | `#9333EA` | 柔和薰衣草紫点缀、Sibling 标签、年龄皇冠徽章 |
| **Accent Soft** | `--theme-accent-soft` | `#FAF5FF` | 紫色系柔光提示背景 |
| **Text Primary** | `--theme-text-primary` | `#1E1B4B` | 深梅紫灰主文字（在纯白卡片上对比度 `16.4:1`） |
| **Text Secondary** | `--theme-text-secondary`| `#57534E` | 辅助说明与字段标签（对比度 `7.6:1`） |
| **Border Subtle** | `--theme-border` | `#FBCFE8` | 卡片外边框与分割线 |

### 2.3 全局语义反馈色 (Semantic Status Tokens)
- **Success (Attending / Approved)**：文字 `#065F46`，背景 `#ECFDF5`，边框 `#6EE7B7`，图标 `#10B981`。
- **Warning (Pending Sibling / Important Update)**：文字 `#92400E`，背景 `#FFFBEB`，边框 `#FCD34D`，图标 `#F59E0B`。
- **Danger (Declined / Cancelled / Form Error)**：文字 `#991B1B`，背景 `#FEF2F2`，边框 `#FCA5A5`，图标 `#EF4444`。

---

## 03. 9 款绘本风插图变体与自定义图片上传规范

在 Admin 活动编辑页的 **Party Theme & Illustration Preset** 面板中，每个选项均以 **16:9 可视化缩略图卡片** 呈现：
- **第 1 个位置（Custom Image 上传卡片）**：支持 Host 上传自己的自定义派对封面图，支持 **PNG、JPG、WebP、SVG** 格式，卡片下方提供明确提示：`PNG, JPG, WebP, SVG · Recommended 1200×675px (16:9) · Max 5 MB`。上传后即时显示预览并自动在右侧手机仿真预览中生效，同时支持随时点击 `Replace` 替换。
- **其余位置（9 款绘本风原创矢量插画，`public/illustrations/*.svg`）**：采用柔和渐变、节日彩带/气球与丰富场景层次绘制，确保在纯白邀请卡顶部视觉饱满吸引人：

### 3.1 Boys 主题下的 5 款插图变体
1. **`dino` (Prehistoric Dino Party)**：戴着生日派对三角帽的友善绿色小霸王龙与蓝色剑龙，周围点缀火山气球与彩带。
2. **`racing` (Grand Prix Racing)**：流线型蓝黄涂装的复古卡丁赛车冲过黑白方格旗拱门，搭配奖杯与星星。
3. **`aviation` (Sky High Aviation)**：穿梭在云朵与彩色热气球之间的蓝色螺旋桨双翼小飞机，拉出庆祝横幅。
4. **`hero` (Super Hero Adventure)**：披着活力红黄斗篷、佩戴星星面具的原创漫画风小英雄飞跃城市剪影（零商业 IP 元素）。
5. **`blocks` (Creative Building Blocks)**：由蓝、黄、红、绿立体拼插积木搭建的生日城堡与数字气球（无任何商标字样）。

### 3.2 Girls 主题下的 5 款插图变体
1. **`dolls` (Fairytale Dolls & Toys)**：温馨茶话会场景，可爱的布偶娃娃、泰迪熊、木马玩具与旋转音乐盒。
2. **`animals` (Woodland Cute Animals)**：戴着花环的小兔子、小鹿与小狐狸围坐在森林生日蛋糕旁。
3. **`cartoon` (Dreamy Rainbow & Stars)**：微笑的柔和粉紫彩虹云朵、闪烁流星、魔法棒与飘浮的派对气球。
4. **`flowers` (Spring Blossom Garden)**：盛开的樱花、郁金香、雏菊花环与翩翩起舞的彩蝶，环绕寿星年龄徽章。
5. **`unicorn` (Magical Unicorn)**：金色独角、粉紫彩虹鬃毛与星光云朵环绕的梦幻小独角兽。

---

## 04. 字体排印、间距与响应式网格系统

### 4.1 字体栈与字号阶梯 (Typography Scale)
- **标题字体 (`--font-display`)**：`'Plus Jakarta Sans', 'Nunito', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`（圆润亲和且数字清晰）。
- **正文字体 (`--font-sans`)**：`'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`。
- **等宽数字 (`font-variant-numeric: tabular-nums`)**：所有时间（`14:00`）、日期、倒计时与后台统计数字强制启用等宽数字对齐。

| 层级 | 字号 (`font-size`) | 行高 (`line-height`) | 字重 (`font-weight`) | 应用场景 |
| :--- | :--- | :--- | :--- | :--- |
| **Hero Title** | `clamp(1.75rem, 4vw, 2.5rem)` (`28px - 40px`) | `1.2` | `800 (ExtraBold)` | 邀请页寿星标题 `{ChildName} is turning {Age}!` |
| **Section H2** | `1.25rem` (`20px`) | `1.35` | `700 (Bold)` | 卡片标题（如 `Can your child make it?`） |
| **Time Highlight**| `1.375rem` (`22px`) | `1.25` | `700 (Bold)` | `Drop-off Time` 与 `Collection Time` 时间数字 |
| **Body / Input** | `1rem` (`16px`) | `1.5` | `400 / 500` | 正文与**所有移动端表单输入框**（`16px` 严防 iOS Safari 聚焦时自动放大页面） |
| **Label / Badge** | `0.875rem` (`14px`) | `1.4` | `600 (SemiBold)` | 表单 Label、儿童姓名 Badge、状态胶囊 |
| **Caption / Footer**| `0.75rem` (`12px`) | `1.5` | `500 (Medium)` | 辅助提示与页脚 `Powered by Party Nest · Built by Victor`（窄屏 `Party Nest · Built by Victor`） |

### 4.2 响应式断点与容器规范

| 断点名称 | 视口范围 | Guest 邀请页布局策略 | Admin 管理后台布局策略 |
| :--- | :--- | :--- | :--- |
| **Mobile S/M/L** | `320px - 767px` | 单列流式卡片，左右外边距 `16px`，卡片圆角 `20px`，内边距 `20px`；Drop-off 与 Collection 并排双格展示（在 `320px` 超窄屏下自动优雅折行或紧凑排布，绝不溢出）。 | 顶部吸顶栏 + 2×2 统计小卡 + 纵向 RSVP 详情卡片列表；全屏抽屉式编辑弹窗。 |
| **Tablet** | `768px - 1023px` | 居中邀请函容器（最大宽度 `600px`），上下留白 `32px`，四周呈现主题插画氛围背景；时间与场地卡片内部采用双列网格。 | 顶部 4 列统计看板；活动表单采用双列分组；RSVP 名单支持卡片/表格切换。 |
| **Desktop** | `1024px - 1920px+`| 双栏杂志邀请函布局（最大宽度 `1040px` 居中）：<br>- **左栏 (55%, Sticky)**：Hero 插图 + 日期接送时间卡 + 场馆导航卡 + 注意事项<br>- **右栏 (45%)**：独立悬浮的 RSVP 交互表单卡 + WhatsApp 联系卡。 | 左侧/顶部导航 + `1280px` 宽屏工作台：活动编辑页采用 **“左侧表单 (60%) + 右侧 375px 实时手机仿真预览框 (40%)”** 同屏设计。 |

---

## 05. Guest 受邀端详细界面与交互设计 (`/invite/:publicToken`)

### 5.1 Guest 移动端单列线框布局图 (Mobile Wireframe)

```text
+-------------------------------------------------------+
| [!] IMPORTANT UPDATE (仅在有重大变更时置顶显示)        |
|     "Note: Drop-off time moved 15 mins earlier."      |
+-------------------------------------------------------+
|                   [ 主题 SVG 插图区 ]                 |
|                  (如：戴生日帽的小恐龙)                |
|                                                       |
|                   YOU'RE INVITED!                     |
|              Leo is turning 6!                        |
|          "Leo's Dino Adventure Birthday"              |
+-------------------------------------------------------+
|  📅 SATURDAY, 14 MARCH 2027                           |
|  Party Hours: 14:00 - 16:00 (Dublin Time)             |
|  +-----------------------+ +-----------------------+  |
|  | 🚗 DROP-OFF TIME      | | 🏠 COLLECTION TIME    |  |
|  |     13:50             | |     16:00             |  |
|  +-----------------------+ +-----------------------+  |
|  "Please arrive 10 mins early for grip socks."        |
|  [ 🗓️ Add to Calendar (.ics)                       ]  |
+-------------------------------------------------------+
|  📍 VENUE & DIRECTIONS                                |
|  Jump Zone Sandyford                                  |
|  78 Furze Rd, Sandyford Business Park, Dublin 18      |
|  [ 🗺️ Open in Maps ]   [ 📝 Complete Venue Waiver ]  |
+-------------------------------------------------------+
|  🍕 PARTY DETAILS & NOTES                             |
|  • Food & Drinks: Pizza, fruit platter & juice.       |
|    (If your child has any food allergies or special   |
|     dietary requirements, please contact the host.)   |
|  • Siblings: Subject to capacity & host confirmation. |
|  • Important: Grip socks are mandatory.               |
+-------------------------------------------------------+
|  💌 RSVP                                              |
|  Please RSVP by Friday, 13 March at 14:00             |
|                                                       |
|  Can your child make it?                              |
|  +-------------------------------------------------+  |
|  |  ✅  Yes, we'll be there!                       |  |
|  +-------------------------------------------------+  |
|  +-------------------------------------------------+  |
|  |  ❌  Sorry, we can't make it                    |  |
|  +-------------------------------------------------+  |
|                                                       |
|  --- (点击 Yes 后平滑展开以下动态表单) ---            |
|  Invited Child's First Name(s) *                      |
|  [ Emma                                   ]           |
|  [ Sophie                                 ] [Remove]  |
|  ( + Add another invited child )                      |
|                                                       |
|  Parent or Guardian's Name *                          |
|  [ Sarah O'Connor                         ]           |
|                                                       |
|  Accompanying Sibling(s) (Subject to host approval)   |
|  [ Jack                                   ] [Remove]  |
|  ( + Add a sibling )  (Up to 3 siblings)              |
|                                                       |
|  Mobile Number (optional)                             |
|  [ +353 86 987 6543                       ]           |
|                                                       |
|  Message to the Host (optional)            48 / 500   |
|  [ The twins are so excited!              ]           |
|                                                       |
|  [ Cloudflare Turnstile Invisible/Managed Widget ]    |
|  +-------------------------------------------------+  |
|  |         Send RSVP (3 Children)                  |  |
|  +-------------------------------------------------+  |
+-------------------------------------------------------+
|  💬 QUESTIONS OR CHANGES?                             |
|  Host Contact: +353 87 123 4567                       |
|  [ 💬 Contact Host on WhatsApp                     ]  |
+-------------------------------------------------------+
|               Party Nest · Built by Victor              |
+-------------------------------------------------------+
```

### 5.2 多受邀儿童与多随行 Siblings 动态姓名组件设计 (`DynamicNameListInput`)

为了满足您提出的“允许填写参加派对的受邀儿童名字（可多个），同时可以添加随行的 siblings 的名字（也可多个）”需求，该组件遵循以下交互细节：

1. **Invited Child's First Name(s) 区块**：
   - 初始默认渲染 **第 1 行输入框**（必填，占位符 `e.g. Emma`，不显示删除按钮，确保至少有 1 名受邀儿童）。
   - 输入框下方有一枚轻量级虚线胶囊按钮 **`+ Add another invited child`**。
   - 每次点击该按钮，在下方新增一行带序号提示的输入框（如 `Invited Child #2 First Name`），右侧配有 `✕ Remove` 图标按钮（点击即移除该行），并自动将输入焦点移入新行。
   - 最多支持添加 **5 名** 同家庭受邀儿童。
2. **Accompanying Sibling(s) 区块（仅在 `status === 'attending'` 时根据政策渲染）**：
   - **当政策为 `invited_only`**：不渲染任何输入框，仅显示柔和提示条：*"Please note this party is for invited children only."*
   - **当政策为 `siblings_welcome` 或 `siblings_approval`**：
     - 初始为 **0 行**（大多数家庭不带 Sibling 时无需额外操作），仅展示说明文案与 **`+ Add a sibling`** 按钮。
     - 当家长点击 `+ Add a sibling` 时，动态展开第 1 行 Sibling 姓名输入框（占位符 `Sibling's first name, e.g. Jack`），右侧配有 `✕ Remove` 按钮。
     - 若政策为 `siblings_approval`，区块标题旁固定显示黄色琥珀徽章 `Subject to host confirmation`。
     - 当已添加行数达到 `max_siblings_per_rsvp`（默认 3 人）时，`+ Add a sibling` 按钮置灰并提示 *"Maximum of {N} siblings per family"*。
3. **主提交按钮实时人数预览**：
   - 当家长填写了 2 名受邀儿童 + 1 名随行 Sibling 时，底部主提交按钮文案实时动态显示为：**`Send RSVP (2 Invited + 1 Sibling)`**，让家长在点击前对填报人数一目了然，极大降低误填率。

### 5.3 一次性提交成功视图 (Post-Submission Confirmation View)

由于不提供 Guest 端自助修改链接，提交成功后的卡片专注于**清晰确认、日历添加与联系 Host 指引**：

```text
+-------------------------------------------------------+
|                       🎉                              |
|        Yay! We've received your RSVP!                 |
|   We can't wait to celebrate with Emma & Sophie!      |
|                                                       |
|  +-------------------------------------------------+  |
|  | Summary of Your RSVP                            |  |
|  | • Status: Attending                             |  |
|  | • Invited Children (2): Emma, Sophie            |  |
|  | • Sibling Request (1): Jack (Pending Approval)  |  |
|  | • Parent / Guardian: Sarah O'Connor             |  |
|  +-------------------------------------------------+  |
|                                                       |
|  [ 🗓️ Add to Calendar (.ics)                         ]  |
|                                                       |
|  ℹ️ Need to make a change later?                      |
|  Online RSVPs cannot be edited directly once sent.    |
|  If your plans change, please message the host on     |
|  WhatsApp (+353 87 123 4567) and they will gladly     |
|  update your RSVP for you.                            |
|                                                       |
|  [ 💬 Contact Host on WhatsApp                     ]  |
+-------------------------------------------------------+
```

### 5.4 只读模式视图 (Read-Only Mode after Deadline / Closed / Full)
- 当 `rsvpState.isRsvpOpen === false` 时：
  - 页面上半部分的 **Hero 插图、Party Date、Drop-off / Collection Time、Add to Calendar 按钮、Venue 地址、Open in Maps、Waiver 按钮、餐食与注意事项 100% 保持原样展示**。
  - 原 RSVP 表单区域替换为一个简洁、温和的只读状态卡：
    - 图标：🔒（时间截止/手动关闭）或 🎈（名额已满）
    - 主文案：`**Online RSVPs are now closed.**`
    - 副文案：`You can still view all the party details, drop-off/collection times, and venue directions above. If your plans have changed, please contact the host directly via WhatsApp.`
    - 下方直接提供 `Contact Host on WhatsApp` 按钮。

---

## 06. Admin 管理后台详细界面与交互设计 (`/admin/*`)

### 6.1 单活动实时统计看板与名单管理 (`/admin/events/:id`)

这是 Host 日常使用频率最高的核心界面，包含 **4 组顶部实时指标卡**、**全部确认到场儿童姓名总览条**、**多维筛选搜索栏** 以及 **支持全字段编辑的 RSVP 列表**：

```text
+-----------------------------------------------------------------------------------+
| Party Nest Admin   >   Leo's 6th Birthday Party [Published] [RSVPs Open]          |
|                        [Preview Guest Page] [Download QR] [Copy Link] [Close RSVP]|
+-----------------------------------------------------------------------------------+
| [Tab 1: Overview & RSVPs (Active)]  [Tab 2: Edit Party & Theme]  [Tab 3: Settings]|
+-----------------------------------------------------------------------------------+
| 🔄 Auto-refreshing (Last updated: 5s ago)                           [Refresh Now] |
|                                                                                   |
| +-------------------+ +-------------------+ +-------------------+ +-------------+ |
| | TOTAL RESPONSES   | | CONFIRMED CHILDREN| | PENDING SIBLINGS  | | AWAITING    | |
| | 18 Families       | | 21 Children       | | 2 Requests  [!]   | | 7 Families  | |
| | 15 Yes · 3 No     | | 17 Invited + 4 Sib| | Needs your review | | (of 25 est.)| |
| +-------------------+ +-------------------+ +-------------------+ +-------------+ |
|                                                                                   |
| 👦👧 Confirmed Children Roll-Call (21):                                           |
| [Alphabetical Chips: Alex, Chloe, Daniel, Emma, Ethan, Grace, Jack (Sibling)...]  |
+-----------------------------------------------------------------------------------+
| [🔍 Search child or parent name...] [Filter: All (18) | Attending | Pending Sibs] |
|                                            [+ Add Manual RSVP]  [⬇️ Export CSV]   |
+-----------------------------------------------------------------------------------+
| RSVP LIST                                                                         |
| +-------------------------------------------------------------------------------+ |
| | ✅ ATTENDING · Sarah O'Connor (+353 86 987 6543)         2 mins ago · [Edit]  | |
| |    Invited Children (2):  [👦 Emma]  [👧 Sophie]                              | |
| |    Siblings (1):          [⏳ Jack (Pending Approval)]                        | |
| |                           -> Quick Action: [✓ Approve Jack] [✕ Decline Jack] | |
| |    Message: "The twins are so excited! See you on Saturday."                  | |
| +-------------------------------------------------------------------------------+ |
| | ✅ ATTENDING · David Walsh (+353 87 555 1234)           1 hour ago · [Edit]   | |
| |    Invited Children (1):  [👦 Lucas]                                          | |
| |    Siblings (0):          None                                                | |
| |    Message: "Thanks for the invite!"                        (Manual WhatsApp) | |
| +-------------------------------------------------------------------------------+ |
| | ❌ DECLINED · Claire Byrne                              3 hours ago · [Edit]  | |
| |    Invited Children (1):  [👧 Mia]                                            | |
| |    Message: "So sorry, we are away that weekend. Happy birthday Leo!"         | |
| +-------------------------------------------------------------------------------+ |
+-----------------------------------------------------------------------------------+
```

### 6.2 Admin 全字段编辑弹窗 (`AdminRsvpEditModal`)

当 Guest 通过 WhatsApp 联系 Host 请求修改（例如：“Sarah 发消息说双胞胎里的 Sophie 发烧去不了，但希望批准弟弟 Jack 一起去”），Host 在后台点击该条记录的 **`[Edit]`**（或在手机端点击卡片编辑按钮），弹出全功能编辑模态框：

1. **Attendance Status 切换**：`Attending` / `Declined` 单选切换。
2. **Invited Children Names 动态列表**：
   - 直接复用 `DynamicNameListInput` 组件，Host 可以修改任意受邀孩子的名字拼写、点击 `Remove` 移除某个孩子，或点击 `+ Add another invited child` 增加孩子。
3. **Accompanying Siblings Names 动态列表 + 审批状态选择器**：
   - Host 可随时为该家庭增删随行 Siblings 的名字。
   - 提供 `Sibling Approval Status` 下拉/分段选择器：`Approved`（计入确认总人数） / `Pending`（待定） / `Declined`（不计入人数）。
4. **Parent Name / Mobile Number / Message 编辑框**：支持 Host 修改家长电话或帮家长补充备注（如 `"Updated via WhatsApp on 12 Mar"`）。
5. **底部操作栏**：左侧提供红色危险按钮 `Delete RSVP`（需二次确认），右侧提供 `Cancel` 与 `Save & Recalculate Stats`。点击保存后，列表与顶部 4 大统计卡片在 100ms 内同步更新。

### 6.3 活动创建与主题实时预览工作台 (`/admin/events/new` & `Edit Party`)
- **桌面端同屏实时预览**：左侧为分组清晰的配置表单（Basic Info & Theme、Date & Drop-off/Collection Time、Venue & Links、Sibling Policy & RSVP Deadline），右侧固定一个 `375×740px` 的 iPhone 仿真预览窗口。
- **所见即所得**：当 Admin 在左侧点击切换 `Boys` / `Girls` 或点击 9 款插图缩略图卡片、修改 `Drop-off Time` 或选择 `RSVP Deadline Offset (No deadline / 3h / 1d / 3d / Custom)` 时，右侧手机预览框立即实时渲染出 Guest 扫码后看到的真实界面，同时表单下方实时用醒目文字显示计算出的精确截止日期与时刻。

---

## 07. 印刷级二维码 (QR Code) 视觉与导出规范

在 `/admin/events/:id/qr` 二维码中心页面：
1. **视觉规范**：
   - 码体颜色采用高对比度深石板色 `#0F172A`，背景强制为不透明纯白色 `#FFFFFF`。
   - 四周强制内嵌 `4 modules` 宽度的纯白静区（Quiet Zone），防止家长将其粘贴到深色 Canva 邀请卡背景上时因边缘融合导致扫码失败。
2. **导出选项**：
   - **`Download Vector SVG (Recommended for Canva & Print)`**：矢量无损格式，适合交给印刷店印制 A6 实体卡。
   - **`Download High-Res PNG (2048×2048 px, 300 DPI)`**：超清位图，适合直接插入手机相册或文档。
   - **`Download Standard PNG (1024×1024 px)`**：适合电子分享。
   - **`Copy Direct Invitation Link`**：一键复制形如 `https://<domain>/i/<publicToken>` 的简短公开链接。

---

## 08. 微交互、加载反馈、异常处理与无障碍设计

1. **防抖与乐观/真实状态反馈**：
   - 所有提交与保存按钮在请求发出瞬间显示旋转 Spinner 并置为 `disabled`（文案变为 `Sending RSVP...` 或 `Saving...`），严防二次点击。
   - 严格遵守“未获服务端 D1 成功响应前绝不展示成功视图”原则；若网络断开或返回 `409 CAPACITY_REACHED` / `403 RSVP_CLOSED`，在表单顶部展示带图标的醒目红色/琥珀色 Alert 横幅，并保留家长已输入的全部文字不丢失。
2. **无障碍 (WCAG 2.2 AA) 细节**：
   - 所有动态添加的姓名输入框均绑定唯一的 `<label htmlFor="invited-child-0">` 或 `aria-label="Invited child 1 first name"`，屏幕阅读器（VoiceOver / TalkBack）可清晰播报。
   - 动态移除某行孩子姓名时，焦点自动平滑移回上一行输入框或 `+ Add` 按钮，避免键盘焦点丢失。
   - 支持 `prefers-reduced-motion: reduce` 媒体查询，为对动画敏感的用户自动关闭展开过渡动画。

---

## 09. 全视口响应式验收检查表 (Pixel-Perfection Checklist)

在 Playwright E2E 自动化测试阶段，将对以下 7 个标准视口执行像素级断言与交互检查：

| 视口尺寸 (`width × height`) | 模拟设备代表 | 核心 UI/UX 验收检查项 |
| :--- | :--- | :--- |
| **`320 × 568`** | iPhone SE (1st Gen) / 超窄小屏手机 | `document.documentElement.scrollWidth <= 320`（零横向溢出）；Drop-off 与 Collection 时间卡片不截断；动态添加的孩子姓名输入框与 `Remove` 按钮不挤压变形。 |
| **`375 × 667`** | iPhone SE / 标准移动视口 | 首屏无需滚动即可看清寿星名字、年龄、日期与接送时间；Accept/Decline 按钮高度 `≥ 48px`。 |
| **`390 × 844`** | iPhone 14 / 15 / 16 标准屏 | 9 款主题 SVG 插图比例协调；底部 `Party Nest · Built by Victor` 署名居中优雅，与 WhatsApp 按钮间距充足。 |
| **`768 × 1024`** | iPad Mini / iPad 竖屏 | 邀请函卡片居中（宽度 `600px`），四周露出柔和主题渐变衬底；Admin 看板统计卡片呈 2×2 或 4 列整齐网格。 |
| **`1024 × 768`** | iPad 横屏 / 小尺寸笔记本 | Guest 页面平滑切换为左右双栏布局（左栏活动详情，右栏 RSVP 表单）；Admin 编辑器展示右侧实时手机预览框。 |
| **`1440 × 900`** | 标准 MacBook / 桌面显示器 | 双栏布局呼吸感充足，最大容器宽度锁定在 `1040px`（Guest）与 `1280px`（Admin），不出现过度拉伸的超长文本行。 |
| **`1920 × 1080`** | Full HD 桌面大屏 | 背景渐变全屏延展，主体内容居中对齐，表格、弹窗与二维码导出预览清晰锐利。 |
