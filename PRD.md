# Party Nest - 产品需求文档 (PRD v4.0 GA Edition)

- **产品名称**：Party Nest（管理后台名称；受邀端呈现纯粹私人邀请函体验）
- **文档版本**：v4.0（General Availability / GA 正式版）
- **文档日期**：2026 年 11 月 23 日
- **文档语言**：简体中文 | **产品 UI 语言**：英式英语 (`en-GB`)
- **技术架构**：React 19 + Vite + TypeScript + Tailwind CSS v4 / **Cloudflare Workers (with Static Assets)** / Cloudflare D1 / Cloudflare Turnstile
- **文档状态**：GA 正式版需求定稿（已合入全部产品决策）

---

## 目录

1. [产品综述与核心定位](#01-产品综述与核心定位)
2. [技术架构决策与核心设计原则](#02-技术架构决策与核心设计原则)
3. [用户角色与核心业务流程](#03-用户角色与核心业务流程)
4. [系统路由架构与标识符规则](#04-系统路由架构与标识符规则)
5. [功能需求详述：Admin 管理端](#05-功能需求详述admin-管理端)
6. [功能需求详述：Birthday Event 与主题系统](#06-功能需求详述birthday-event-与主题系统)
7. [功能需求详述：Guest 邀请页与 RSVP 引擎](#07-功能需求详述guest-邀请页与-rsvp-引擎)
8. [RSVP 截止控制与只读模式](#08-rsvp-截止控制与只读模式)
9. [响应式 UI/UX 与无障碍规范](#09-响应式-uiux-与无障碍规范)
10. [后台实时统计看板与名单管理](#10-后台实时统计看板与名单管理)
11. [数据模型设计与 API 契约](#11-数据模型设计与-api-契约)
12. [安全、儿童隐私保护与高可用设计](#12-安全儿童隐私保护与高可用设计)
13. [Cloudflare 部署架构、成本边界与工程质量标准](#13-cloudflare-部署架构成本边界与工程质量标准)
14. [核心业务规则、验收标准与测试矩阵](#14-核心业务规则验收标准与测试矩阵)
15. [GA 交付阶段规划](#15-ga-交付阶段规划)
16. [附录 A：标准英式英语 (en-GB) UI 文案规范](#附录-a标准英式英语-en-gb-ui-文案规范)

---

## 01. 产品综述与核心定位

### 1.1 产品背景与定位
**Party Nest** 是一款专为家庭自用打造、可跨年度长期使用的儿童生日派对邀请与 RSVP 管理 Web 应用（GA 正式版）。它聚焦于解决家长每年为孩子举办生日派对时的核心痛点：
- 传统纸质邀请卡派发后，家长需要通过 WhatsApp/短信逐一收集回复、反复核对参加的受邀儿童名单与随行兄弟姐妹（Siblings）名单，管理成本高且容易遗漏。
- 受邀家长容易遗忘派对具体日期、接送时间（Drop-off / Collection Time）、场馆地址或免责声明（Waiver）链接。

通过 **Party Nest**，管理员（Host 家长）只需通过安全 Passcode 登录后台，即可为每次生日派对创建独立的活动（Event），生成固定且不可预测的二维码（QR Code）印制在实体邀请卡上。受邀家长手机扫码即可免注册查看活动详情、添加手机日历、一次性提交包含具体儿童姓名的 RSVP 并留言；系统按活动实时聚合统计，并在截止时间后自动切换为只读保护模式。

### 1.2 核心业务目标
1. **极简一次提交体验**：受邀家长无需注册账号或安装 App，扫码即看、一次提交即完成 RSVP；如需变更，直接通过页面上的 WhatsApp/电话联系 Host 由后台统一修改，彻底省去复杂的宾客凭证管理。
2. **精准到人名的名单收集**：支持受邀家庭在表单中添加 **1 名或多名为受邀儿童的具体名字（Invited Children Names）**，并根据活动政策添加 **1 名或多名为随行兄弟姐妹的具体名字（Siblings Names）**，让 Host 不仅知道精确人数，还能掌握到场每一个孩子的名字。
3. **关键信息随时可查 & 一键入日历**：清晰呈现 Party Date、Drop-off / Collection Time、场地地址、地图导航、餐食说明与安全/免责条款，支持一键导出 `.ics` 添加到手机日历；即便在 RSVP 截止后依然保持信息只读可查。
4. **单后台多年复用**：一套系统支持创建和管理历年、多孩的多个独立生日活动，无需每年修改代码或重新部署。
5. **零成本/极低成本运行**：基于 Cloudflare Workers (with Static Assets) + D1 架构，在 Cloudflare 免费套餐（Free Plan）资源边界内稳定运行，确保高安全性、零维护负担与高可靠性。

### 1.3 明确排除项 (Out of Scope)
- **不做多租户 SaaS**：不提供公开 Host 注册、多租户隔离、订阅计费或在线支付。
- **不做 Guest 自助修改凭证**：不生成复杂的 Guest 修改链接或 Edit Token；Guest 端一次提交即完成，任何后续修改均通过 WhatsApp 联系 Host 由 Admin 在后台直接编辑。
- **不发送邮件通知与自动 WhatsApp 消息**：本 GA 版本不包含邮件发送（Email Notification）或 WhatsApp 自动机器人推送，Host 直接在 Admin 后台实时查看全部 RSVP 统计与明细。
- **不做往年活动一键克隆**：活动创建保持简洁直接的表单新建流程。
- **不做平面设计编辑器与敏感医疗库**：不内置 Canva 类邀请卡排版工具（仅输出高清 PNG/SVG 二维码及公开邀请链接）；不在表单内收集结构化的儿童食物过敏原等高敏医疗健康数据。

---

## 02. 技术架构决策与核心设计原则

基于产品定位与已确认的技术决策，本 GA 版本确立以下核心设计原则：

### 2.1 Cloudflare Workers with Static Assets 统一架构
- 采用 Cloudflare 官方主推的 **Cloudflare Workers with Static Assets** 架构：通过单一 `wrangler.jsonc` 同时托管 Vite 编译后的 React 静态前端资源、`/api/*` 后端接口路由、Cloudflare D1 数据库绑定以及原生 Cron Triggers（用于过期个人数据自动清理）。
- 静态资源（HTML/CSS/JS 及 Boys/Girls 主题 SVG/WebP 插图）由 Cloudflare 边缘直接免费分发，不消耗 Worker 请求计算配额；仅 `/api/*` 动态接口触发 Worker 执行。

### 2.2 纯粹私人邀请体验与署名规范
- **管理端 (`/admin/*`)**：使用 **Party Nest** 作为管理后台品牌名称。
- **受邀端 (`/invite/:publicToken` 及 `/i/:publicToken`)**：保持纯粹、温馨的私人邀请函视觉，在页面底部页脚以精致低调的响应式英文署名（宽屏展示完整版，手机窄屏展示精简版）：
  > - 宽屏 (`>= 640px`)：**`Powered by Party Nest · Built by Victor`**
  > - 手机窄屏 (`< 640px`)：**`Party Nest · Built by Victor`**

### 2.3 简化提交流程与多儿童姓名动态录入
- **一次提交闭环**：受邀家长选择 `Accept` 或 `Decline` 并提交后，直接看到确认页与日历添加入口。页面明确提示：*"Need to make a change after submitting? Please contact the host via WhatsApp."*
- **多受邀儿童与多随行 Siblings 姓名数组**：
  - **Invited Children**：默认提供 1 个必填姓名输入框，同时提供 `+ Add another invited child` 按钮（满足双胞胎或同家庭多名孩子同时受邀的场景），保存为姓名数组 `invited_children: string[]`。
  - **Siblings**：当活动允许或需审批随行兄弟姐妹时，家长可点击 `+ Add a sibling` 动态添加随行兄弟姐妹的名字，保存为姓名数组 `siblings: string[]`，人数由数组长度自动精确得出。

---

## 03. 用户角色与核心业务流程

### 3.1 角色定义

| 角色 | 身份说明 | 权限与核心诉求 |
| :--- | :--- | :--- |
| **Admin / Host** | 派对组织者（唯一管理员） | 通过 Passcode 登录；创建、编辑、发布、关闭、取消、归档历年派对活动；下载印刷级二维码；实时查看统计看板、查看每位受邀儿童与随行 Sibling 的名字、审批 Siblings、代录或修改 Guest 的 RSVP 内容、导出 CSV 名单。 |
| **Guest Parent / Guardian** | 受邀儿童的家长或监护人 | 免注册登录；通过扫描纸质邀请卡二维码或点击专属链接访问单个活动；查看派对时间地点与注意事项；一键添加日历；在截止前提交 RSVP（填写参加的受邀儿童姓名、随行 Siblings 姓名、家长姓名、联系方式与留言）；如需修改则点击 WhatsApp 联系 Host。 |
| **System** | Cloudflare Worker + D1 服务端 | 服务端鉴权、Turnstile 防刷校验、活动状态与截止时间原子校验、D1 事务一致性保障、实时统计聚合、过期个人数据清理。 |

### 3.2 核心业务流程图

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Admin (Host 家长)
    participant System as Party Nest (Cloudflare Worker + D1)
    actor Guest as Guest (受邀家长)

    Admin->>System: 1. 输入 Passcode 登录后台 (/admin/login)
    System-->>Admin: 2. 签发 HttpOnly 安全 Session Cookie
    Admin->>System: 3. 创建新活动 (填写时间/场地/主题/Sibling政策/RSVP截止偏移)
    System-->>Admin: 4. 生成内部 Event ID 与 128-bit 随机 Public Token (Draft 状态)
    Admin->>System: 5. 预览移动端效果并点击 Publish Party
    System-->>Admin: 6. 状态变更为 Published，生成高清 SVG/PNG QR Code
    Note over Admin,Guest: Admin 将 QR Code 印制到实体邀请卡并派发给受邀家庭
    Guest->>System: 7. 手机扫码打开 /invite/:publicToken (或 /i/:publicToken)
    System-->>Guest: 8. 校验 Published 状态，返回脱敏公开活动详情与主题样式
    Guest->>System: 9. 选择 Yes/No，填写受邀儿童姓名(可多个)、随行 Siblings 姓名(可多个)、家长姓名与留言
    System->>System: 10. 校验 Turnstile + 截止时间 + 容量上限，原子写入 D1
    System-->>Guest: 11. 返回提交成功确认页（提供一键添加到手机日历 & WhatsApp 联系修改提示）
    Admin->>System: 12. 在 Admin 页面实时查看最新 RSVP 统计、儿童姓名清单、审批 Siblings 或手动修改记录
    Note over System,Guest: 到达 Effective Deadline (或 Admin 手动关闭 RSVP)
    Guest->>System: 13. 再次扫码访问邀请页
    System-->>Guest: 14. 展示 Read-only 只读模式（隐藏表单，保留时间/地点/地图/日历/WhatsApp联系）
```

---

## 04. 系统路由架构与标识符规则

### 4.1 页面路由清单 (Frontend Routes)

| 路由路径 | 页面名称与用途 | 访问权限要求 | 备注 |
| :--- | :--- | :--- | :--- |
| `/` | 根路径默认页 | 公开 | 不暴露任何活动列表；展示简洁的提示“Please scan your party invitation QR code to view details”，底部提供低调的 Admin 登录入口。 |
| `/admin/login` | 管理员登录页 | 公开（严格限速） | 输入 Passcode 解锁管理后台。 |
| `/admin` | 活动列表与全局概览 Dashboard | Admin Session | 按年份/状态展示所有 Birthday Events 及核心统计摘要。 |
| `/admin/events/new` | 创建新派对活动页 | Admin Session | 分组表单创建 Event，支持实时手机预览。 |
| `/admin/events/:id` | 单个活动管理详情页 | Admin Session | 包含 Tab：Overview & RSVPs（实时统计、名单查看与修改）、Edit Party（编辑活动）、Theme & Preview（主题配置）、Settings（状态与截止控制）。 |
| `/admin/events/:id/qr` | 二维码与分享中心 | Admin Session | 下载 PNG (1024x1024 / 2048x2048)、SVG 矢量二维码、复制邀请链接、重置 Public Token。 |
| `/invite/:publicToken` | 公开邀请函与 RSVP 页面 | 持有有效 Public Token | 核心 Guest 页面（同时支持短路径别名 `/i/:publicToken`）。 |

### 4.2 标识符安全规则 (Identifier Rules)
1. **内部 Event ID (`id`)**：采用 UUID v4，仅用于 `/admin/*` 后台路由及数据库外键关联，绝不作为公开访问凭据。
2. **公开访问令牌 (`public_token`)**：
   - 每个 Event 创建时由服务端 CSPRNG（加密安全伪随机数生成器）生成至少 **128-bit 随机熵**，采用 URL-safe 编码（22+ 字符）。
   - **禁止枚举**：任何情况下不得使用递增序号、年份或孩子姓名作为公开 URL，彻底杜绝遍历历年儿童活动的风险。
   - **持久稳定性**：Admin 修改活动标题、日期、地址、接送时间或切换 Boys/Girls 主题时，**不得改变 `public_token`**，确保已印刷派发的纸质二维码始终有效。
   - **显式轮换 (`Regenerate Link`)**：仅当 Admin 在后台点击“Regenerate Invitation Link”并通过二次弹窗确认（警告“已印制的旧纸质二维码将立即全部失效”）后，才生成新 Token 并使旧 Token 立即返回 404。
3. **二维码编码规范**：二维码仅编码公开邀请 URL（如 `https://<domain>/i/<publicToken>`），绝不在二维码 Payload 中直接编码儿童姓名、电话或家庭隐私数据。

### 4.3 活动生命周期状态机 (Event Lifecycle vs RSVP State)

系统严格实行 **“活动可见性状态 (`event.status`)”** 与 **“回复开放状态 (`rsvp_open`)”** 双轨解耦设计：

| 活动状态 (`event.status`) | 公开页面 (`/invite/:publicToken`) 行为 | RSVP 提交权限 | 状态流转说明 |
| :--- | :--- | :--- | :--- |
| `draft` | **不可公开访问**（返回 404）；仅 Admin 在登录态下可预览。 | 禁止提交 | 新建活动的默认初始状态。 |
| `published` | **公开可见**，完整展示派对日期、接送时间、场地地图与注意事项。 | 由 **截止优先级规则** 决定（Open 或 Read-only Closed） | 正式发布状态，纸质二维码扫码即达。 |
| `cancelled` | **公开可见取消横幅**，醒目提示“This party has been cancelled”，隐藏表单，保留 Host 联系方式。 | 禁止提交 | 派对因故取消时使用。 |
| `completed` | **公开可见结束状态**，提示“This party has taken place. Thank you for celebrating with us!”。 | 禁止提交 | 派对圆满结束后的过渡状态。 |
| `archived` | **停止公开访问**（显示活动已关闭），后台保留脱敏统计与活动历史记录。 | 禁止提交 | 活动结束并完成个人敏感数据清理后的长期归档状态。 |

---

## 05. 功能需求详述：Admin 管理端

### FR-01 | Passcode 登录与安全会话管理
- **单管理员无账号体系**：系统仅服务于家庭 Host，不设公开注册、忘记密码邮件流程。
- **凭证存储与校验**：
  - 部署者在 Cloudflare Secrets 中配置强密码或密码短语（支持 `ADMIN_PASSCODE_HASH` 使用 PBKDF2 / SHA-256 带盐哈希或服务端恒定时间比对 `crypto.subtle.timingSafeEqual`）。
  - 严禁将任何明文 Passcode 或哈希值打包进 React 前端静态代码中。
- **Session 生命周期**：
  - 登录验证成功后，服务端生成 256-bit 随机 Session Token，将其 SHA-256 哈希存入 D1 `admin_sessions` 表，并通过 `Set-Cookie` 下发客户端。
  - Cookie 属性强制为：`HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=43200`（默认 12 小时有效期）。
  - 支持主动点击 `Sign Out` 销毁服务端 Session 记录并清除 Cookie；当管理员更换 Passcode 时，旧 Session 立即失效。
- **安全防护与防缓存**：
  - 登录接口 `/api/admin/login` 实施基于 IP 的速率限制（如每 15 分钟最多允许 5 次失败尝试，超限返回 `429 Too Many Requests`）。
  - 所有 `/api/admin/*` 接口均强制携带 `Cache-Control: no-store, no-cache, must-revalidate` 响应头，严禁 CDN 缓存任何个人数据。

### FR-02 | 活动列表 Dashboard (`/admin`)
- **全局卡片/列表视图**：
  - 按活动日期倒序及状态分组（Active / Upcoming、Drafts、Past & Archived）列出所有 Birthday Events。
  - 每张活动卡片展示：活动标题（如 *Leo's 6th Birthday Party*）、寿星名字与年龄、派对日期与时间、所选主题标签（Boys / Girls 及插图变体）、当前活动状态徽章（Draft / Published / Cancelled / Completed / Archived）及 RSVP 开放状态（Open / Closed）。
- **核心指标速览**：
  - 在列表卡片上直接展示该活动的 4 个核心数字：**Attending Families（已接受家庭数）**、**Declined Families（已拒绝家庭数）**、**Confirmed Children（确认到场儿童总数，含全部受邀儿童与已批准 Siblings）**、**Pending Siblings（待审批兄弟姐妹人数）**。
- **快捷操作栏**：
  - 支持 `Create a Birthday Party`、`Edit & View RSVPs`、`Preview Guest Page`、`Copy Invitation Link`、`Download QR Code`、`Archive`。
  - 支持按活动名称、年份或状态快速搜索与筛选。

### FR-03 | 活动编辑、发布与重大变更管控
- **显式保存机制**：所有表单编辑均采用显式点击 `Save Changes` 触发一次 `PATCH` 请求写入 D1，禁止按字符输入高频触发数据库写入。
- **重大变更二次确认 (Important Update Guard)**：
  - 当活动已处于 `Published` 状态且已有 RSVP 记录时，若 Admin 修改了 **Party Date**、**Party Start/End Time**、**Drop-off/Collection Time** 或 **Venue Name/Address**，点击保存时必须弹出二次确认框。
  - Admin 可选择开启 **“Mark as Important Update”** 开关并填写简短变更说明（如 *"Note: Drop-off time moved 15 mins earlier"*），开启后 Guest 邀请页顶部将醒目展示变更提醒横幅。
- **手动 RSVP 开关 (`rsvp_manual_closed`)**：
  - Admin 可随时一键切换 `Manually Close RSVPs` / `Re-open RSVPs`。手动关闭的优先级高于任何自动时间截止偏移（即使 `rsvp_offset_minutes = 0` 也会立即关闭提交）。
- **防误删保护**：所有破坏性操作（取消派对、归档派对、清理受邀人数据、删除 RSVP 记录、轮换 Public Token）均需二次弹窗确认。

---

## 06. 功能需求详述：Birthday Event 与主题系统

### FR-04 | Birthday Event 字段规范

| 分组 | 字段名称 | 数据库列名 | 必填/可选 | 类型与业务校验规则 |
| :--- | :--- | :--- | :--- | :--- |
| **身份与外观** | Event Title | `title` | 必填 | 字符串，1-100 字符，如 `Oliver's 7th Birthday Bash` |
| | Child First Name | `child_name` | 必填 | 字符串，1-50 字符，寿星名字（First Name） |
| | Turning Age | `turning_age` | 必填 | 正整数，1-18，如 `7` |
| | Theme Preset | `theme_id` | 必填 | 枚举：`boys` \| `girls` |
| | Illustration Variant | `theme_variant` | 必填 | 枚举（对应主题下的预设插图风格，见 FR-05） |
| | Custom Accent Config | `theme_config_json` | 可选 | JSON，用于控制背景纹理开关、徽章样式等轻量装饰 |
| **时间与时区** | Event Timezone | `timezone` | 必填 | IANA 时区字符串，默认 `Europe/Dublin`，可选 `Europe/London` |
| | Party Date & Start | `party_start_at` | 必填 | UTC ISO-8601 时间戳（前端按所选时区与 `en-GB` 格式输入和展示） |
| | Party End | `party_end_at` | 必填 | UTC 时间戳，必须晚于 `party_start_at` |
| | Drop-off Time | `dropoff_at` | 必填 | UTC 时间戳（独立存储，允许与 Party Start 相同或微调提前量） |
| | Collection Time | `collection_at` | 必填 | UTC 时间戳（独立存储，必须晚于 `dropoff_at`） |
| | Schedule Note | `schedule_note` | 可选 | 字符串，0-300 字符，如 *"Please arrive 10 mins early for grip socks"* |
| **地点与外部链接** | Venue Name | `venue_name` | 必填 | 字符串，1-120 字符，如 `Jump Zone Sandyford` |
| | Venue Address | `venue_address` | 必填 | 多行文本，1-300 字符，含 Postcode / Eircode |
| | Google/Apple Map Link | `map_url` | 可选 | 合法 `https://` URL，移动端一键唤起地图导航 |
| | Venue Waiver Link | `waiver_url` | 可选 | 合法 `https://` URL（蹦床馆/室内游乐场常需家长提前签署电子免责协议） |
| **活动政策与容量** | Sibling Policy | `sibling_policy` | 必填 | 枚举：`invited_only` \| `siblings_welcome` \| `siblings_approval` |
| | Max Siblings Per Family| `max_siblings_per_rsvp`| 可选 | 整数，默认 `3`（当允许或需审批 Siblings 时限制单家庭可添加的随行兄弟姐妹上限） |
| | RSVP Deadline Offset | `rsvp_offset_minutes` | 必填 | 非负整数（单位：分钟），`0` 代表无自动时间截止 |
| | Manual RSVP Closed | `rsvp_manual_closed` | 必填 | 布尔值 (`0` 或 `1`)，默认 `0` |
| | Maximum Children | `max_children` | 可选 | 正整数（null 表示不设硬性上限；设置后按 Confirmed Children 控制容量） |
| | Expected Invites | `expected_invites` | 可选 | 正整数（选填，用于计算 Awaiting Replies；未填则显示 Unknown） |
| | Food & Drinks Info | `food_info` | 可选 | 文本，0-500 字符，说明餐饮安排及过敏私下沟通提示 |
| | Important Information | `important_info` | 可选 | 文本，0-800 字符，着装要求、停车说明、是否需要家长留场等 |
| **联系方式** | Host Mobile / WhatsApp | `whatsapp_number` | 可选 | E.164 格式电话号码（用于邀请页展示联系电话及 `wa.me` 快捷按钮，方便 Guest 修改回复或沟通过敏事项） |
| | Show WhatsApp Publicly | `show_whatsapp` | 必填 | 布尔值，默认 `1` |
| **系统元数据** | Event ID / Token / Status | `id`, `public_token`, `status` | 系统生成 | 含 `important_update_note`, `version`, `created_at`, `updated_at` |

> **时区与夏令时 (DST) 铁律**：所有时间字段在 D1 中统一存储为 UTC 时间戳（ISO-8601 字符串），同时保存 `timezone`（`Europe/Dublin` 或 `Europe/London`）。前端与服务端计算展示均使用 `Intl.DateTimeFormat('en-GB', { timeZone: event.timezone, ... })`，确保横跨英国/爱尔兰夏令时（BST/IST 与 GMT 切换）时不会出现 1 小时偏差。

### FR-05 | Boys / Girls 双套主题与插图变体系统
- **设计定位**：`Boys` 与 `Girls` 是两套高颜值、开箱即用的视觉色彩与插图预设（Visual Presets），Admin 可为任何活动自由选择，不做性别强制绑定。
- **同构组件架构**：两套主题 100% 复用相同的 React 页面布局、表单组件与 API，仅通过 CSS Design Tokens（CSS Variables）与 SVG/WebP 静态插图配置切换视觉表现。

| 主题预设 | 核心色彩 Token | 预设插图变体 (`theme_variant`) | 视觉氛围 |
| :--- | :--- | :--- | :--- |
| **Boys Preset** | 主色：活力宝蓝 `#175CD3`<br>背景色：云朵浅蓝 `#F0F7FF`<br>点缀色：暖阳黄 `#FDB022`<br>文字色：深海石板 `#0F172A` | 1. `dino` (恐龙探险)<br>2. `racing` (疾速赛车)<br>3. `aviation` (蓝天飞机)<br>4. `hero` (原创超级英雄冒险)<br>5. `blocks` (创意拼插积木) | 明快、充满活力、清晰的卡片几何边界 |
| **Girls Preset** | 主色：甜美玫瑰粉 `#E86BA4`<br>背景色：樱花浅粉 `#FFF5F9`<br>点缀色：柔和薰衣草紫 `#A855F7`<br>文字色：深梅紫灰 `#1E1B4B` | 1. `dolls` (童话娃娃与玩具)<br>2. `animals` (森林萌宠小动物)<br>3. `cartoon` (梦幻可爱卡通与彩虹)<br>4. `flowers` (春日花园与花朵)<br>5. `unicorn` (梦幻独角兽) | 温暖、柔和、圆润的卡片与星光/花瓣点缀 |

- **静态资源、自定义图片上传与知识产权合规**：
  - 9 款预设插图均采用高精致度绘本矢量插画（`public/illustrations/*.svg`），在 Admin 主题选择器中以 16:9 缩略图直观预览，随 Cloudflare Workers Static Assets 边缘 CDN 零成本分发。
  - **支持自定义图片上传 (Custom Image Upload)**：在 Illustration Preset 选择器的**第一个位置**提供自定义图片上传卡片，支持 **PNG、JPG、WebP、SVG** 格式，前端明确提示推荐尺寸（`1200×675px`，16:9 横图）及最大文件大小限制（**不超过 5 MB**）；上传时前端自动安全缩放压缩（SVG 实施防 `<script>` 注入校验），保存至活动 `theme_config_json` 中并在 Guest 邀请页无缝展示。
  - **版权红线**：所有预设插画均为原创绘本风，严禁使用未经授权的商业 IP。
  - **可读性保障**：插图与纹理仅作页眉 Hero 与卡片边缘装饰，正文与表单区域必须保持纯色或极高不透明度底色，确保文字对比度符合 **WCAG 2.2 AA 标准（正文对比度 ≥ 4.5:1）**。

### FR-06 | 二维码生成与印刷级导出
- **纯前端确定性生成**：活动保存后即可预览二维码，处于 `Published` 状态时开放正式下载。
- **双格式输出**：
  - **SVG 矢量格式**：供导入 Canva、Adobe Illustrator 或直接交付印刷厂（如 Print Express），无限放大不失真。
  - **高清 PNG 格式**：提供 `1024×1024 px` 与 `2048×2048 px`（300 DPI 印刷级）两种尺寸一键下载。
- **扫码可靠性规范**：
  - 采用高容错级别（Error Correction Level `Q` 或 `H`）。
  - 强制深色前景（如 `#0F172A`）搭配纯白底色 `#FFFFFF`，四周强制保留至少 **4 modules 宽度的静区（Quiet Zone）**，确保在 A6 实体邀请卡各种光线条件下 1 秒内精准识别。

---

## 07. 功能需求详述：Guest 邀请页与 RSVP 引擎

### FR-07 | 公开邀请页面 (`/invite/:publicToken` & `/i/:publicToken`)
- **严格的数据最小化隔离**：公开接口 `GET /api/public/events/:token` 仅返回当前 `Published` 活动的展示字段与当前剩余名额/截止状态（`is_full`、`remaining_capacity`、`rsvp_open`），**绝不返回其他宾客的 RSVP 名单、留言、管理员邮箱或其他活动信息**。
- **页面信息层级（自上而下，严格 Mobile-first）**：
  1. **Important Update 横幅**（若 Admin 标记了重大变更，置顶醒目展示）。
  2. **Hero 视觉区**：主题插图、`You're Invited!`、寿星名字 `Child First Name` + `is turning [Age]!`、活动主标题。
  3. **核心时间与接送高亮卡 (Time & Drop-off / Collection Card)**：
     - 醒目展示 `Party Date`（如 `Saturday, 14 March 2027`）。
     - **高亮双栏对比展示 `Drop-off Time` 与 `Collection Time`**（配独立图标与色彩标签，让家长一眼看清何时送来、何时接走），下方辅以 `Party Start / End Time` 及 `Schedule Note`。
     - 提供 **`Add to Calendar (.ics)`** 快捷按钮，一键写入 iOS / Android 手机日历。
  4. **场地与导航卡 (Venue & Waiver Card)**：
     - 展示 `Venue Name` 与完整 `Venue Address`。
     - 一键点击 `Open in Maps` 唤起手机地图导航。
     - 若配置了 `Waiver Link`，提供醒目的提示按钮 `Complete Venue Waiver Form`。
  5. **活动详情卡 (Party Details Card)**：
     - **Food & Drinks**：餐食说明 + 标准合规提示语 *"If your child has any food allergies or dietary requirements, please contact the host directly."*
     - **Sibling Policy**：清晰展示当前活动的兄弟姐妹政策文案。
     - **Important Information**：停车、防滑袜/着装等注意事项。
  6. **RSVP 交互区**：显示真实截止时间说明（或只读关闭提示）及 RSVP 表单。
  7. **Host 联系区**：若 `show_whatsapp = true` 且配置了号码，展示 Host 联系电话与 `Contact Host on WhatsApp` 按钮（预填礼貌问候语，如 `Hi! Regarding [Child]'s birthday party...`）。
  8. **署名页脚 (Footer)**：页面最底部展示简洁优雅的响应式署名（宽屏：**`Powered by Party Nest · Built by Victor`**；手机窄屏：**`Party Nest · Built by Victor`**）。
- **搜索引擎屏蔽**：公开邀请页响应头与 HTML `<meta name="robots" content="noindex, nofollow, noarchive" />` 双重配置，且不列入 `sitemap.xml`。

### FR-08 | Guest RSVP 表单与一次提交规则

#### 1. 表单字段矩阵（支持多受邀儿童姓名与多随行 Siblings 姓名）

| 交互分支 | 字段名 | 必填/可选 | UI 控件与校验规则 |
| :--- | :--- | :--- | :--- |
| **首屏意向选择** | Attendance Choice | 必填 | 两个大尺寸高对比度按钮：<br>- `Yes, we'll be there!` (`attending`)<br>- `Sorry, we can't make it` (`declined`) |
| **当选择 `Yes` (Accept)** | **Invited Child's First Name(s)** | 必填（可多个） | 动态姓名输入列表 `invited_children_names: string[]`：<br>- 默认展示 1 个输入框（必填，1-50 字符）<br>- 下方提供 `+ Add another invited child` 按钮（最多可添加 5 名同家庭受邀儿童，每行可删除），确保每个受邀孩子都有明确名字，受邀儿童人数 `invited_child_count = 数组长度`。 |
| | **Parent / Guardian's Name** | 必填 | 文本输入，1-80 字符。 |
| | **Accompanying Sibling(s) Name(s)** | 条件显示（可多个） | 动态姓名输入列表 `sibling_names: string[]`，取决于 `Sibling Policy`：<br>- `invited_only`：不显示输入框，提示 *"Please note this party is for invited children only."*<br>- `siblings_welcome`：提供 `+ Add a sibling` 按钮，每添加一行输入 1 名随行兄弟姐妹的 First Name（上限受 `max_siblings_per_rsvp` 控制），直接计入确认人数。<br>- `siblings_approval`：提供 `+ Add a sibling (subject to approval)` 按钮，输入随行兄弟姐妹 First Name，标注 *"Subject to host approval"*，计入待审批队列。<br>- 随行兄弟姐妹人数 `sibling_count = 数组长度`。 |
| | **Mobile Number (Optional)** | 可选 | `type="tel"`，`inputmode="tel"`，0-30 字符，方便 Host 在紧急情况或审批 Sibling 时联系。 |
| | **Message to the Host (Optional)** | 可选 | 多行文本，0-500 字符（如祝福语、接送备注等）。 |
| **当选择 `No` (Decline)**| **Invited Child's First Name(s)** | 必填（可多个） | 默认展示 1 个受邀儿童姓名输入框（同样支持 `+ Add another invited child`），不展示 Siblings 字段。 |
| | **Parent / Guardian's Name** | 必填 | 文本输入，1-80 字符。 |
| | **Message to the Host (Optional)** | 可选 | 多行文本，0-500 字符。 |

#### 2. 一次提交确认与修改指引（无 Guest 自助编辑凭证）
- **真实提交反馈**：前端按钮点击后立即进入 `Submitting...` 禁用防抖状态；必须等待服务端 D1 写入成功返回 HTTP 201 后，才切换至成功确认视图。
- **提交成功确认页内容**：
  1. 展示温暖的确认文案及刚刚提交的受邀儿童姓名、随行 Siblings 姓名摘要。
  2. 当回复为 `Attending` 时，醒目提供 **`Add to Calendar (.ics)`** 按钮。
  3. **修改指引**：不生成任何 Guest 自助修改链接或 Edit Token；确认页清晰提示：
     > *"Need to update your RSVP later? Please contact the host via WhatsApp or phone, and they will gladly update it for you."*（若启用了 WhatsApp，下方直接附带 `Contact Host on WhatsApp` 按钮）。
- **防重复点击与幂等控制**：
  - 前端表单挂载时生成唯一 UUID 作为 `idempotency_key`，防止弱网环境下家长连续点击提交按钮导致同一条回复被重复入库。

---

## 08. RSVP 截止控制与只读模式

### FR-09 | 相对时间截止偏移 (`rsvp_offset_minutes`)
Admin 为每个 Event 配置相对于 **Party Start Time (`party_start_at`)** 的提前截止偏移量，数据库中统一以 **非负整数分钟 (`rsvp_offset_minutes`)** 存储：

| Admin 界面预设选项 | 数据库存储值 (`rsvp_offset_minutes`) | 业务行为说明 |
| :--- | :--- | :--- |
| **No deadline** | `0` | **无自动时间截止**：只要活动保持 `Published` 且 Admin 未手动关闭，任何时间（包括派对开始后）均可提交 RSVP。 |
| **3 hours before** | `180` | 派对正式开始前 3 小时自动截止。 |
| **1 day before** | `1440` | 派对正式开始前 24 小时自动截止。 |
| **3 days before** | `4320` | 派对正式开始前 72 小时自动截止。 |
| **Custom offset** | 自定义非负整数（由小时/天换算为分钟） | 按自定义分钟数提前截止。 |

- **有效截止时间计算公式**：
  $$\text{effectiveDeadlineUTC} = \text{partyStartAtUTC} - (\text{rsvpOffsetMinutes} \times 60\text{ seconds})$$
- **界面透明化展示**：
  - 因为 `1 day before` 代表精确的 24 小时前（而非前一天午夜），Admin 在配置偏移或修改 `Party Start Time` 时，界面必须实时计算并预览真实的截止日期与时刻（例如：*"RSVPs will automatically close on Friday, 13 March 2027 at 14:00 (Dublin Time)"*）。
  - Guest 邀请页在开放期同样显示该精确截止时间：*"Please RSVP by Friday, 13 Mar at 14:00"*。

### FR-10 | 截止判定优先级与只读模式 (Read-Only Mode)

#### 1. 服务端截止判定严格优先级
每次读取活动状态或执行 `POST` RSVP 写操作时，服务端按以下顺序执行原子判定：
1. **检查活动状态**：若 `event.status !== 'published'`（如 `draft`, `cancelled`, `completed`, `archived`） -> **拒绝 RSVP**。
2. **检查手动开关**：若 `event.rsvp_manual_closed === true` -> **拒绝 RSVP**（返回 `RSVP_CLOSED_MANUAL`）。
3. **检查时间偏移**：若 `event.rsvp_offset_minutes > 0` 且 `currentServerTimeUTC >= effectiveDeadlineUTC` -> **拒绝 RSVP**（返回 `RSVP_DEADLINE_PASSED`）。
4. **检查容量上限**（仅针对 `attending`）：若设置了 `max_children`，且 `当前已确认儿童总数 + 本次提交需立即确认的儿童数 > max_children` -> **拒绝提交**（返回 `CAPACITY_REACHED`）。
5. **其余情况（含 `rsvp_offset_minutes === 0` 且未手动关闭）** -> **允许提交**。

#### 2. 只读模式 (Read-Only Mode) 体验规范
- **信息永久可查**：当 RSVP 因截止时间到达、手动关闭或名额已满而关闭后，受邀家长在派对当天扫描邀请卡二维码，**依然可以正常打开邀请页**，完整查看 Party Date、Drop-off / Collection Time、Venue 地址、地图导航、Waiver 链接、注意事项并下载 `.ics` 日历。
- **表单锁定提示**：隐藏 Accept/Decline 按钮与输入表单，展示温和清晰的英式英语提示框：
  > *"Online RSVPs are now closed. You can still view all the party details above. If your plans have changed, please contact the host directly on WhatsApp."*
- **竞态拦截保护**：若 Guest 在截止前打开了网页，但在截止时间过后才点击提交按钮，后端 API 必须拦截并返回明确错误码 `RSVP_CLOSED`，前端捕获后平滑刷新为只读提示并引导通过 WhatsApp 联系 Host。

---

## 09. 响应式 UI/UX 与无障碍规范

### FR-11 | 三端响应式布局与 Guest Mobile-First 规范

| 设备层级 | 参考视口宽度 | Guest 邀请页 (`/invite/:publicToken`) | Admin 管理后台 (`/admin/*`) |
| :--- | :--- | :--- | :--- |
| **Mobile (核心基准)** | `320px - 767px` | **严格 Mobile-first 单列流式布局**；Hero 插图紧凑展示；Drop-off/Collection 并排醒目卡片；Accept/Decline 按钮高度 `≥ 48px` 全宽易点；动态添加儿童/Sibling 姓名行清晰易操作；输入框 `font-size: 16px` 防止 iOS 自动缩放。 | 顶部紧凑导航栏 + 2×2 网格统计指标卡 + 活动/RSVP 卡片式列表（支持直接在手机端点击编辑 Guest 回复或审批 Sibling）；底部固定保存栏。 |
| **Tablet** | `768px - 1023px` | 居中卡片容器（最大宽度 `640px`），周围展示柔和主题背景装饰；时间与场地信息适度双列排布，完美兼容 iPad 横竖屏。 | 四列统计卡；活动编辑器与手机实时预览支持切换或分栏；RSVP 列表采用自适应卡片或紧凑表格。 |
| **Desktop** | `≥ 1024px` | 居中精致邀请函布局（容器宽度 `960px - 1120px`）：左侧为 Sticky 主题主视觉与时间地点详情，右侧为独立悬浮的 RSVP 响应卡片。 | 左侧/顶部清晰导航 + 顶部数据看板 + 完整多功能数据表格；活动编辑页采用“左侧表单 + 右侧 375px 手机实时仿真预览框”双栏同屏布局。 |

### Guest 移动端极致体验要求
1. **3 秒首屏法则**：扫码打开后首屏无需滚动即可看清“谁的几岁生日”、“哪一天”、“在哪里”以及“Drop-off / Collection 时间”。
2. **弱网与资源降级**：所有 CSS 与主题 SVG 内联或极速缓存；若在地下场馆或弱网环境下背景资源未加载完成，底层 CSS 主题渐变色必须立即托底，保证文字 100% 清晰可读。
3. **键盘与触控友好**：所有可点击热区最小尺寸 `44×44 px`；电话输入框自动弹出数字拨号键盘；错误提示直接锚定到对应字段下方并带有 `aria-live="polite"`。
4. **无障碍标准 (Accessibility)**：遵循 **WCAG 2.2 AA** 标准，支持完整键盘 `Tab` 焦点环（Focus Ring）、语义化 Landmark 标签及屏幕阅读器支持。
5. **标准测试视口清单**：Playwright 自动化 E2E 测试必须覆盖 `320px`、`375px`、`390px`、`768px`、`1024px`、`1440px` 和 `1920px`，确保零横向滚动条溢出（No horizontal overflow）。

---

## 10. 后台实时统计看板与名单管理

### FR-12 | Admin RSVP 实时统计看板与全权编辑管理 (`/admin/events/:id`)

由于本版本不启用邮件通知且不设 Guest 自助修改，**Admin 后台的实时 RSVP 看板与编辑能力是 Host 掌控全局的核心中枢**。

#### 1. 核心统计指标口径（严格区分“家庭回复数”与“实际儿童人数”）

| 指标分类 | 指标名称 | 精确计算口径 |
| :--- | :--- | :--- |
| **家庭回复状态** | **Total Responses** | 该活动下所有有效 RSVP 记录总数（`attending` + `declined`）。 |
| | **Attending Families** | `status = 'attending'` 的家庭回复记录数。 |
| | **Declined Families** | `status = 'declined'` 的家庭回复记录数。 |
| **实际儿童人数** | **Invited Children** | 所有 `status = 'attending'` 记录中 `invited_children_json` 数组的儿童总人数（即 `SUM(invited_child_count)`）。 |
| | **Approved Siblings** | 当政策为 `siblings_welcome` 时，等于 Attending 记录的 `sibling_count` 之和；当政策为 `siblings_approval` 时，仅统计 `sibling_status = 'approved'` 的 `sibling_count` 之和。 |
| | **Total Confirmed Children** | **`Invited Children + Approved Siblings`**（此数字为预订场馆餐饮与对比 `max_children` 容量上限的唯一权威人数）。 |
| **待办与留言** | **Pending Sibling Requests** | `status = 'attending'` 且 `sibling_count > 0` 且 `sibling_status = 'pending'` 的待审批兄弟姐妹总人数（高亮提醒 Admin 一键 Approve / Decline）。 |
| | **Recent Messages** | 附带非空 `message` 的 RSVP 留言流，按提交时间倒序展示。 |
| **邀请缺口** | **Awaiting Replies** | 若 Admin 未配置“预计邀请家庭总数 (`expected_invites`)”，默认显示 `Unknown`（绝不虚构未回复数）；若选填了预计邀请数，则显示 `max(0, expected_invites - Total Responses)`。 |

#### 2. 名单展示、Admin 全字段修改与线下补录功能
- **清晰的儿童姓名标签展示**：
  - 在 RSVP 列表的每一行/卡片中，以直观的 Badge 标签分别展示 **Invited Children Names**（如 `[Leo]`, `[Mia]`）与 **Sibling Names**（如 `[ Noah (Approved) ]` 或 `[ Sam (Pending Approval) ]`），同时支持一键展开“All Confirmed Children Name List（全部确认到场儿童姓名总表）”方便派对当天签到点名。
- **Admin 全字段编辑能力 (Host Edit on Behalf of Guest)**：
  - 当 Guest 通过 WhatsApp 联系 Host 请求修改回复（如临时去不了、增减随行 Sibling、改名字或补充备注）时，Admin 点击该条 RSVP 的 `Edit` 按钮即可在弹窗中修改全部字段：
    - 切换 `Attending` / `Declined` 状态
    - 增删或修改 **Invited Children 姓名列表**
    - 增删或修改 **Siblings 姓名列表** 及审批状态（`Approved` / `Pending` / `Declined`）
    - 修改家长姓名、联系电话与留言
  - 保存后看板全部统计指标立即实时重算。
- **手动录入 (Add Manual RSVP)**：
  - Admin 点击 `Add Manual RSVP` 可直接代录通过 WhatsApp 口头回复的家庭（`source` 标记为 `'admin_manual'`，区别于线上扫码 `'web_public'`）。
- **多维检索与筛选**：支持按任意受邀儿童姓名、Sibling 姓名或家长姓名实时搜索；按状态（All / Attending / Declined / Pending Siblings / Has Message）筛选；支持删除误填或重复提交的记录。
- **自动实时刷新机制**：Admin 处于看板页面时，页面在初次加载、浏览器标签页重新获得焦点（`visibilitychange` / `focus`）时立即刷新，并在前台保持每 **15-20 秒** 轻量轮询一次，同时提供 `Refresh Now` 手动刷新按钮与“Last updated: just now”时间戳。
- **合规 CSV 导出**：支持一键导出当前活动的 RSVP 名单（含所有受邀儿童姓名、Sibling 姓名、状态、家长姓名、电话、留言）为 UTF-8 CSV 文件，导出时提示仅用于派对组织并在活动结束后妥善删除。

---

## 11. 数据模型设计与 API 契约

### 11.1 Cloudflare D1 (SQLite) 数据库表结构设计

整个应用仅使用 **单个 D1 数据库**，包含 **3 张核心表**（去掉了无需使用的邮件 Outbox 表与 Guest Edit Token 表，架构极简纯粹），通过 `event_id` 严格隔离历年不同生日派对的数据。

```sql
-- 1. 生日派对活动主表
CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,                          -- UUID v4 内部主键
    public_token TEXT NOT NULL UNIQUE,            -- >=128-bit URL-safe 随机公开访问 Token
    title TEXT NOT NULL,                          -- 活动标题
    child_name TEXT NOT NULL,                     -- 寿星 First Name
    turning_age INTEGER NOT NULL,                 -- 满几岁 (1-18)
    theme_id TEXT NOT NULL CHECK (theme_id IN ('boys', 'girls')),
    theme_variant TEXT NOT NULL,                  -- 插图变体标识 (dino, racing, dolls, etc.)
    theme_config_json TEXT NOT NULL DEFAULT '{}', -- 额外视觉装饰 JSON 配置
    timezone TEXT NOT NULL DEFAULT 'Europe/Dublin',
    party_start_at TEXT NOT NULL,                 -- UTC ISO-8601
    party_end_at TEXT NOT NULL,                   -- UTC ISO-8601
    dropoff_at TEXT NOT NULL,                     -- UTC ISO-8601 (独立存储)
    collection_at TEXT NOT NULL,                  -- UTC ISO-8601 (独立存储)
    schedule_note TEXT,
    venue_name TEXT NOT NULL,
    venue_address TEXT NOT NULL,
    map_url TEXT,
    waiver_url TEXT,
    sibling_policy TEXT NOT NULL DEFAULT 'invited_only'
        CHECK (sibling_policy IN ('invited_only', 'siblings_welcome', 'siblings_approval')),
    max_siblings_per_rsvp INTEGER NOT NULL DEFAULT 3 CHECK (max_siblings_per_rsvp >= 0),
    rsvp_offset_minutes INTEGER NOT NULL DEFAULT 0 CHECK (rsvp_offset_minutes >= 0),
    rsvp_manual_closed INTEGER NOT NULL DEFAULT 0 CHECK (rsvp_manual_closed IN (0, 1)),
    max_children INTEGER CHECK (max_children IS NULL OR max_children > 0),
    expected_invites INTEGER CHECK (expected_invites IS NULL OR expected_invites > 0),
    food_info TEXT,
    important_info TEXT,
    whatsapp_number TEXT,
    show_whatsapp INTEGER NOT NULL DEFAULT 1 CHECK (show_whatsapp IN (0, 1)),
    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'published', 'cancelled', 'completed', 'archived')),
    important_update_note TEXT,                   -- 重大变更提示文案
    version INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_events_public_token ON events(public_token);
CREATE INDEX IF NOT EXISTS idx_events_status_date ON events(status, party_start_at DESC);

-- 2. 宾客 RSVP 回复表（支持多受邀儿童姓名与多随行 Siblings 姓名）
CREATE TABLE IF NOT EXISTS rsvps (
    id TEXT PRIMARY KEY,                          -- UUID v4
    event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    invited_children_json TEXT NOT NULL,          -- JSON 字符串数组，如 '["Leo", "Max"]' (至少 1 人)
    invited_child_count INTEGER NOT NULL CHECK (invited_child_count >= 1),
    parent_name TEXT NOT NULL,                    -- 家长/监护人姓名
    status TEXT NOT NULL CHECK (status IN ('attending', 'declined')),
    siblings_json TEXT NOT NULL DEFAULT '[]',     -- JSON 字符串数组，如 '["Lily", "Sam"]'
    sibling_count INTEGER NOT NULL DEFAULT 0 CHECK (sibling_count >= 0),
    sibling_status TEXT NOT NULL DEFAULT 'none'
        CHECK (sibling_status IN ('none', 'approved', 'pending', 'declined')),
    contact TEXT,                                 -- 可选联系电话
    message TEXT,                                 -- 可选留言 (<=500 chars)
    source TEXT NOT NULL DEFAULT 'web_public'
        CHECK (source IN ('web_public', 'admin_manual')),
    idempotency_key TEXT,                         -- 前端防重复提交幂等键
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE(event_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_rsvps_event_id ON rsvps(event_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_rsvps_event_status ON rsvps(event_id, status);

-- 3. 管理员安全会话表
CREATE TABLE IF NOT EXISTS admin_sessions (
    id TEXT PRIMARY KEY,
    token_hash TEXT NOT NULL UNIQUE,              -- SHA-256(rawSessionToken)
    ip_hash TEXT,                                 -- 脱敏 IP 摘要用于审计与限速
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    revoked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_hash ON admin_sessions(token_hash);
```

### 11.2 RESTful API 契约概览

#### A. Admin 管理端 API（统一要求有效 Session Cookie，响应 `Cache-Control: no-store`）

| HTTP 方法与路径 | 功能说明 | 核心请求参数 / 响应说明 |
| :--- | :--- | :--- |
| `POST /api/admin/login` | 验证 Passcode 并创建会话 | Body: `{ passcode, turnstileToken? }` -> 下发 `HttpOnly` Cookie，返回 `{ ok: true, expiresAt }` |
| `POST /api/admin/logout` | 注销并吊销当前 Session | 清除 Cookie 并在 D1 设置 `revoked_at` |
| `GET /api/admin/session` | 检查当前登录状态 | 返回 `{ authenticated: boolean }` |
| `GET /api/admin/events` | 获取所有活动列表及统计摘要 | 支持 `?status=` 筛选，返回每个活动的聚合统计数字 |
| `POST /api/admin/events` | 创建新生日活动 | Body: Event 表单字段 -> 自动生成 `public_token`，初始为 `draft` |
| `GET /api/admin/events/:id` | 获取单个活动完整配置 | 返回活动全部字段及计算出的 `effective_deadline_utc` |
| `PATCH /api/admin/events/:id` | 更新活动配置、主题或手动开关 | Body: 变更字段 + `markImportantUpdate?` |
| `POST /api/admin/events/:id/status` | 变更活动生命周期状态 | Body: `{ status: 'published' \| 'cancelled' \| 'completed' \| 'archived' }` |
| `POST /api/admin/events/:id/rotate-token` | 轮换公开邀请 Token | Body: `{ confirmInvalidatePrintedQr: true }` -> 生成新 `public_token` |
| `POST /api/admin/events/:id/purge-pii` | 匿名化/清理已结束活动的个人数据 | 将该活动下 `rsvps` 中的儿童姓名、家长姓名、联系方式与留言脱敏，仅保留人数统计 |
| `GET /api/admin/events/:id/stats` | 获取单个活动实时聚合统计 | 返回 `FR-12` 定义的完整统计指标组 |
| `GET /api/admin/events/:id/rsvps` | 获取该活动下 RSVP 名单与留言 | 支持 `?search=&status=&siblingStatus=` 过滤，严格限定 `WHERE event_id = :id` |
| `POST /api/admin/events/:id/rsvps` | Admin 手动新增/补录回复 | Body: `{ invitedChildren: string[], parentName, status, siblings: string[], siblingStatus, contact?, message? }` |
| `PATCH /api/admin/rsvps/:rsvpId` | Admin 修改 Guest 回复或审批 Siblings | Body: 支持修改 `invitedChildren`、`siblings`、`siblingStatus`、`status`、`parentName`、`contact`、`message` |
| `DELETE /api/admin/rsvps/:rsvpId` | 删除错误或重复的 RSVP 记录 | 物理删除对应记录并实时重算统计 |

#### B. Public 宾客端 API（严格的字段白名单过滤与速率限制）

| HTTP 方法与路径 | 功能说明 | 安全校验与响应说明 |
| :--- | :--- | :--- |
| `GET /api/public/events/:token` | 读取公开邀请页所需数据 | 仅当 `status IN ('published', 'cancelled', 'completed')` 时返回安全公开字段、计算好的 `rsvp_open` 状态与 `effective_deadline_utc`；`draft` 或 `archived` 返回 `404 EVENT_NOT_FOUND`。 |
| `POST /api/public/events/:token/rsvps` | 一次性提交新 RSVP 回复 | Body: `{ status, invitedChildren: string[], parentName, siblings?: string[], contact?, message?, idempotencyKey, turnstileToken }`。<br>校验 Turnstile + 活动状态 + 截止时间 + 容量原子检查。成功后返回 `201 Created` 与提交摘要。 |
| `GET /api/public/events/:token/calendar.ics`| 下载该活动的标准 iCalendar 文件 | 返回 `Content-Type: text/calendar; charset=utf-8`，包含标题、UTC 起止时间、场馆地址与 Drop-off/Collection 说明。 |

#### C. 统一标准错误码规范
所有 API 错误均返回结构化 JSON：`{ "error": { "code": "ERROR_CODE", "message": "Human-readable en-GB message" } }`。
核心错误码包括：
- `UNAUTHORIZED` (401)：未登录或 Session 已过期。
- `RATE_LIMITED` (429)：请求过于频繁或密码尝试超限。
- `EVENT_NOT_FOUND` (404)：Token 无效、活动尚处于 Draft 或已归档。
- `RSVP_CLOSED` (403)：已超过截止时间或已被 Host 手动关闭。
- `CAPACITY_REACHED` (409)：活动确认儿童人数已达上限（或剩余名额不足以容纳本次提交的人数）。
- `TURNSTILE_FAILED` (400)：人机安全验证未通过。
- `INVALID_INPUT` (422)：字段校验失败（如未填受邀儿童姓名、超出单家庭 Sibling 上限等，附带字段级错误明细）。

---

## 12. 安全、儿童隐私保护与高可用设计

### 12.1 核心安全控制
1. **零前端机密泄露**：Passcode 哈希与 Turnstile Secret Key 全部存放在 Cloudflare Encrypted Secrets 中，仅在服务端 Worker 运行时读取。
2. **Cloudflare Turnstile 服务端强制校验**：公开 RSVP 提交表单集成 Cloudflare Turnstile（推荐使用无感 Managed / Invisible 模式以保障家长扫码流畅度），后端必须调用 `https://challenges.cloudflare.com/turnstile/v0/siteverify` 验证 Token 有效性。
3. **XSS 与注入防御**：
   - 所有 D1 数据库查询 100% 使用参数化预编译语句（Prepared Statements `?` 绑定），彻底杜绝 SQL 注入。
   - 所有输入的儿童姓名、Sibling 姓名、家长姓名、留言、活动说明均按纯文本处理并严格校验长度（单个人名 `<= 50` 字符，留言 `<= 500` 字符），React 渲染自动转义，严禁使用 `dangerouslySetInnerHTML`。
4. **CSRF 与 Origin 校验**：所有写操作（`POST / PATCH / DELETE`）均校验 `Origin` / `Referer` 标头与站点域名一致，并要求 `Content-Type: application/json`。

### 12.2 儿童与家庭隐私保护 (Privacy by Design & GDPR Household Consideration)
- **数据最小化原则**：
  - 仅收集活动组织所必需的儿童 First Name（不强制收集姓氏、出生年月日或照片）与 Parent/Guardian Name。
  - **不收集高敏医疗健康数据**：不在系统数据库中存储儿童食物过敏或医疗状况，页面统一引导家长通过 WhatsApp 私下直接与 Host 沟通。
- **防跨户窥探**：公开邀请链接不含宾客墙（Guest Wall），也不提供任何通过公开接口查询已提交记录的端点，任何家长均无法看到其他受邀家庭的名单、电话或留言。
- **数据生命周期与自动清理策略**：
  - **Events 配置**：保留活动时间、场地、主题配置供历史参考。
  - **RSVPs 个人数据**：默认在派对结束 **30 天后** 执行清理或匿名化（将 `invited_children_json` 和 `siblings_json` 中的名字脱敏、`parent_name` 替换为 `"Parent"`、清空 `contact` 和 `message`，仅保留 `status`、`invited_child_count` 与 `sibling_count` 供历史统计参考）。支持 Admin 在后台一键手动触发“Purge Personal Data”，同时支持由 Worker Cron Trigger 自动定期执行。
  - **Admin Sessions**：过期后自动清理。

### 12.3 并发一致性与幂等防重
- **并发抢名额保护**：当活动设置了 `max_children` 时，新增 `attending` 回复在服务端校验 `当前已确认儿童总数 + 本次提交需立即确认的儿童数 <= max_children`，防止超额。
- **前端幂等防抖**：每次打开表单生成唯一 UUID 作为 `idempotency_key`，结合数据库 `UNIQUE(event_id, idempotency_key)` 约束，确保网络抖动时的重试点击绝不会产生两条双倍计数的 RSVP。

---

## 13. Cloudflare 部署架构、成本边界与工程质量标准

### 13.1 技术栈清单

| 层级 | 选用技术 | 选型理由 |
| :--- | :--- | :--- |
| **全栈运行时与托管**| **Cloudflare Workers (with Static Assets)** | Cloudflare 最新标准架构，单一 `wrangler.jsonc` 统一托管静态前端、`/api/*` 后端、D1 绑定与 Cron Triggers。 |
| **前端框架** | React 19 + Vite + TypeScript (Strict Mode) | 极速构建、强类型安全，Admin 与 Guest 共享同一套高内聚前端工程。 |
| **UI 与样式** | Tailwind CSS v4 + CSS Variables | 轻松实现 Boys / Girls 主题切换、Mobile-first 响应式断点与 WCAG 高对比度。 |
| **二维码生成** | `qrcode` (轻量级纯 JS 生成 SVG/Canvas PNG) | 零外部 API 依赖、不泄露 URL 给第三方二维码网站、支持高清离线下载。 |
| **数据库** | Cloudflare D1 (Serverless SQLite) | 单数据库容纳多年活动，零冷启动延迟，原生支持 SQL 聚合与版本化 Migrations。 |
| **防刷验证** | Cloudflare Turnstile | 免费、隐私友好、无烦人拼图验证码的防机器人保护。 |
| **测试与质量门禁**| Vitest (单元测试) + StrykerJS (变异测试) + Playwright (多视口 E2E 测试) | 保障核心截止时间计算、多人名统计口径与多端 UI 达到 GA 级零缺陷标准。 |

### 13.2 Cloudflare 免费额度 (Free Plan) 成本边界
家庭自用每年通常只有 1-3 场生日派对、每场 15-40 条 RSVP，总流量远低于 Cloudflare Free Plan 每日限额（Workers 10 万次动态请求/天、静态资源请求免费不计入配额、D1 500 万行读取/天、10 万行写入/天）：
1. **静态资源零函数损耗**：`wrangler.jsonc` 配置 `assets` 目录，所有 HTML/CSS/JS 及 Boys/Girls 主题 SVG/WebP 插图均直接由静态资源层响应，仅 `/api/*` 路径触发 Worker 脚本执行。
2. **单库多活动复用**：所有年份的活动共用同一个 D1 数据库实例。
3. **无第三方付费依赖**：无外部邮件服务或 R2 存储桶开销，100% 闭环在 Cloudflare Free Plan 内。

### 13.3 工程质量与模块化规范 (GA Quality Gates)
本项目在开发实施阶段严格遵守以下工程标准：
- **测试驱动开发 (TDD)**：先编写失败的单元测试与接口契约测试，再实现业务逻辑。
- **高覆盖率与变异测试**：核心领域逻辑（截止时间计算、状态机优先级、多儿童/Sibling 统计聚合口径、输入校验、`.ics` 生成）单元测试覆盖率 **≥ 90%**，变异测试得分（Mutation Score via StrykerJS）**≥ 85%**。
- **代码简洁度与零警告策略**：单函数行数控制在 **30 行以内**，圈复杂度（Cyclomatic Complexity）**< 10**；TypeScript 开启 `strict: true`，禁止使用 `any` 或忽略 Lint 警告。
- **模块化与独立可测性**：每个核心模块均具备显式的输入/输出类型定义、最小外部耦合，并支持独立测试与验证。

---

## 14. 核心业务规则、验收标准与测试矩阵

### 14.1 核心业务规则汇总 (Business Rules)

| 规则 ID | 核心业务规则描述 |
| :--- | :--- |
| **BR-01** | 每个 Event 必须同时拥有内部主键 `id` 与至少 128-bit 随机熵的唯一 `public_token`。 |
| **BR-02** | 公开链接 `/invite/:publicToken`（及 `/i/:publicToken`）仅允许访问非 `draft` / `archived` 的活动；`draft` 与 `archived` 对公众不可见。 |
| **BR-03** | Admin 修改活动日期、时间、地点、文案或切换 Boys/Girls 主题与插图，绝不改变 `public_token` 及二维码。 |
| **BR-04** | 严禁在任何公开 API 或 Guest 页面暴露其他宾客的姓名、电话、留言或总名单；只有 Admin 可查看。 |
| **BR-05** | Passcode 登录校验与所有 `/api/admin/*` 接口鉴权必须在服务端完成，严禁依赖前端路由守卫。 |
| **BR-06** | `rsvp_offset_minutes` 为非负整数分钟；`0` 代表无自动时间截止（派对开始后仍可提交，除非手动关闭或活动归档/取消）。 |
| **BR-07** | 当 `rsvp_offset_minutes > 0` 时，一旦服务器 UTC 时间 `>= party_start_at - offset`，立即停止所有公开 RSVP 提交。 |
| **BR-08** | 截止判定优先级：`Event 非 Published` > `Admin 手动关闭 (rsvp_manual_closed)` > `Offset 时间到期` > `容量已满`。 |
| **BR-09** | RSVP 截止后，Guest 扫码进入 **只读模式 (Read-Only Mode)**，仍能查看日期、Drop-off/Collection 时间、地址、地图、注意事项并下载 `.ics` 日历。 |
| **BR-10** | Guest 表单支持添加 1 个或多个受邀儿童名字（`invited_children`），以及在政策允许时添加 0 个或多个随行 Siblings 名字（`siblings`）。 |
| **BR-11** | 当 `Sibling Policy` 为 `siblings_approval` 时，新提交的 Siblings 状态为 `pending`，在 Admin 批准前不得计入 `Confirmed Children`。 |
| **BR-12** | Guest 提交是一次性完成的，不提供 Guest 端自助修改功能；如需修改，Guest 通过邀请页上的电话/WhatsApp 联系 Host，由 Host 在 Admin 页面直接编辑该条 RSVP。 |
| **BR-13** | 未设置 `expected_invites` 时，`Awaiting Replies` 显示为 `Unknown`，不虚构未回复人数。 |
| **BR-14** | Admin 手动新增、编辑（含修改受邀儿童/Siblings 姓名列表与状态）、审批或删除 RSVP 后，统计看板立即实时反映最新聚合结果。 |
| **BR-15** | Guest 与 Admin 页面均需完美适配 Desktop / Tablet / Mobile 三端视口，其中 Guest 页面严格执行 Mobile-first，并在页脚响应式展示 `Powered by Party Nest · Built by Victor`（窄屏精简为 `Party Nest · Built by Victor`）。 |

### 14.2 GA 核心验收标准 (Acceptance Criteria)

| 验收 ID | 测试场景 | 期望验收结果 |
| :--- | :--- | :--- |
| **AC-01** | 未携带有效 Session Cookie 直接请求任何 `/api/admin/*` 接口 | 服务端返回 `401 Unauthorized`，响应头含 `Cache-Control: no-store`，不泄露任何数据。 |
| **AC-02** | 输入正确 Passcode 登录，随后点击注销 | 登录成功建立 `HttpOnly; Secure` Session Cookie；注销后旧 Cookie 立即失效。 |
| **AC-03** | 连续创建两个不同的 Birthday Event | 两个活动各自拥有独立的 `id`、`public_token` 与二维码；在各自活动下提交的 RSVP 在数据库与统计看板中 100% 隔离，互不混入。 |
| **AC-04** | 在活动中切换 Boys / Girls 主题及不同插图变体 | Guest 页面配色、背景与主题插图即时更新，所有活动文案、时间与已收集的 RSVP 数据完好无损。 |
| **AC-05** | 修改已 Published 活动的场地地址与 Drop-off 时间 | 原 `public_token` 与已下载的二维码保持不变，Guest 刷新页面立即看到更新后的时间与地址（若勾选重大变更则显示置顶提示横幅）。 |
| **AC-06** | Guest 使用手机扫码提交 `Accept`，添加 2 名受邀儿童名字（如双胞胎）与 1 名随行 Sibling 名字 | 数据准确写入对应 Event；`invited_child_count = 2`，`sibling_count = 1`，后台清晰显示 3 个孩子的名字；成功页提供 `.ics` 日历下载及联系 Host 修改的提示。 |
| **AC-07** | 活动设为 `Siblings Subject to Approval`，Guest 提交 1 名受邀儿童 (`Leo`) + 2 名 Siblings (`Mia`, `Noah`) | `Invited Children` +1，`Confirmed Children` 仅 +1，`Pending Sibling Requests` 显示 2；待 Admin 在后台点击 Approve 后，`Confirmed Children` 变为 +3。 |
| **AC-08** | 活动设置 `rsvp_offset_minutes = 0`（No deadline） | 即使当前时间已超过 `party_start_at`，只要活动仍为 `Published` 且未手动关闭，Guest 依然可以正常提交 RSVP。 |
| **AC-09** | 活动分别设置 `180` (3h)、`1440` (1d)、`4320` (3d) 及自定义分钟 | 系统按 `party_start_at` 准确计算出 UTC 截止时刻，并在界面以 `Europe/Dublin` 或 `Europe/London` 时区正确展示。 |
| **AC-10** | Guest 在截止前 1 分钟打开页面，在截止后 10 秒点击提交按钮 | 后端 API 拒绝写入并返回 `403 RSVP_CLOSED`，前端展示友好的截止解释并切换为只读视图。 |
| **AC-11** | RSVP 已截止后，家长再次扫描邀请卡二维码 | 页面以只读模式正常打开，隐藏表单并显示 *"Online RSVPs are now closed"*，但日期、Drop-off/Collection 时间、地址、地图、日历下载与 WhatsApp 按钮均完整可用。 |
| **AC-12** | 活动设 `Offset = 0`，但 Admin 开启了 `Manually Close RSVPs` | Guest 页面立即进入只读模式，后端拒绝任何公开提交。 |
| **AC-13** | 弱网下快速连续双击提交按钮 | 幂等键拦截重复点击，仅生成 1 条记录。 |
| **AC-14** | Guest 通过 WhatsApp 联系 Host 请求修改后，Admin 在后台编辑该条 RSVP（增删儿童姓名、切换状态或修改留言） | 修改成功保存，统计看板中的 `Attending`、`Invited Children`、`Approved Siblings`、`Confirmed Children` 等指标立即精确同步。 |
| **AC-15** | Guest 在邀请页或确认页点击 `Add to Calendar` | 正确下载标准 `.ics` 日历文件，包含准确的 UTC 起止时间、场馆地址以及 Drop-off / Collection 说明。 |
| **AC-16** | 在 `320px`、`375px`、`390px`、`768px`、`1024px`、`1440px`、`1920px` 视口下运行 Playwright E2E 测试 | 所有断点下无任何横向滚动条溢出，按钮触控区达标，Guest 页面底部按视口宽度展示对应署名。 |
| **AC-17** | 导出 SVG/PNG 二维码并打印在 A6 尺寸卡片上，用 iOS 和 Android 手机原生相机扫码 | 1 秒内准确识别并跳转至对应的公开邀请页面。 |
| **AC-18** | Admin 点击 `Regenerate Link` 并确认警告 | 生成新 `public_token`，旧二维码链接立即返回 404，已有 RSVP 数据保留在新链接活动下。 |

---

## 15. GA 交付阶段规划

| 阶段 | 核心工作包 | 完成标志 (Definition of Done) |
| :--- | :--- | :--- |
| **Phase 1: 基础架构、D1 数据层与安全认证** | - Cloudflare Workers (with Static Assets) + Vite + React + TS + Tailwind CSS v4 工程初始化<br>- D1 Schema Migrations（`events`, `rsvps`, `admin_sessions`）与仓储层封装<br>- Admin Passcode 登录、Session Cookie 鉴权、限速与安全中间件 | - 单元测试与变异测试框架就绪<br>- AC-01, AC-02 验证通过 |
| **Phase 2: 活动管理 CRUD、双主题系统与二维码中心** | - Event 创建、编辑、状态流转与重大变更提示<br>- Boys (5 款) / Girls (4 款) 主题 CSS Tokens 与原创 SVG 插图变体<br>- 实时手机仿真预览框<br>- 印刷级 SVG/PNG 二维码生成与 Token 轮换 | - 可创建并发布两个不同主题的独立生日派对<br>- AC-03, AC-04, AC-05, AC-17, AC-18 验证通过 |
| **Phase 3: Guest 移动端邀请页、多儿童姓名表单与截止控制** | - Mobile-first 公开邀请页（高亮 Drop-off/Collection、地图、Waiver、`.ics` 日历导出、底部响应式 `Party Nest · Built by Victor` 署名）<br>- Accept/Decline 表单、多受邀儿童姓名动态列表、多随行 Siblings 姓名动态列表、Turnstile 验证与幂等提交<br>- 相对时间截止 (`0/3h/1d/3d/Custom`) 与只读模式 | - 核心时间计算、多儿童人数校验与截止优先级单元测试覆盖率 ≥95%<br>- AC-06 至 AC-13, AC-15 验证通过 |
| **Phase 4: Admin 实时看板、全权编辑与全视口 E2E 验收** | - Admin RSVP 实时统计看板、儿童姓名汇总表、Sibling 审批、Admin 对已提交 RSVP 的全字段编辑、WhatsApp 手动补录、CSV 导出与 PII 清理<br>- Playwright 7 个标准视口响应式 E2E 测试与 GA 质量审计报告 | - AC-14, AC-16 及全部质量门禁（覆盖率 ≥90%，变异得分 ≥85%，0 警告）通过<br>- 产出完整 `README.md` 与 Quality Gauntlet Audit Report |

---

## 附录 A：标准英式英语 (en-GB) UI 文案规范

所有面向用户（尤其是 Guest 家长）的界面文案均采用地道、温暖、礼貌的英式英语（`en-GB`，如使用 `Collection Time` 而非 `Pick-up Time`、日期格式采用 `Saturday, 14 March 2027`、时间采用 24 小时制 `14:00`）：

| 模块 | 场景 | 标准英式英语 (`en-GB`) 文案 |
| :--- | :--- | :--- |
| **Admin 登录** | 标题 / 输入框 / 按钮 | `Party Nest Admin` / `Enter your admin passcode` / `Unlock Dashboard` |
| **活动管理** | 创建 / 草稿 / 发布 | `Create a Birthday Party` / `Save Draft` / `Publish Party` |
| **主题选择** | 主题与插图 | `Party Theme Preset` / `Boys Style` / `Girls Style` / `Illustration Style` |
| **邀请页头部** | 邀请标语 | `You're Invited!` / `{ChildName} is turning {Age}!` |
| **时间与接送** | 核心时间标签 | `Party Date` / `Drop-off Time` / `Collection Time` / `Party Hours` / `Add to Calendar` |
| **场地与信息** | 场地与注意事项 | `Venue & Directions` / `Open in Maps` / `Complete Venue Waiver` / `Food & Drinks` / `Important Information` |
| **饮食免责说明** | 默认提示语 | `If your child has any food allergies or special dietary requirements, please contact the host directly.` |
| **Sibling 政策** | 三种政策对外展示文案 | - `invited_only`: `Please note this party is for invited children only.`<br>- `siblings_welcome`: `Siblings are welcome to join! Please add their names in your RSVP below.`<br>- `siblings_approval`: `If you would like to bring a sibling, please add their name(s) below (subject to capacity and host confirmation).` |
| **RSVP 表单** | 意向选择与动态姓名字段 | `Can your child make it?` / `Yes, we'll be there!` / `Sorry, we can't make it`<br>`Invited Child's First Name` / `+ Add another invited child`<br>`Accompanying Sibling's First Name` / `+ Add a sibling`<br>`Parent or Guardian's Name` / `Mobile Number (optional)` / `Message to the Host (optional)` |
| **截止时间说明** | 开放期 / 无截止 | `Please RSVP by {FormattedDate} at {FormattedTime}` / `RSVPs are currently open` |
| **只读模式** | 已截止 / 已满员 | - 已截止：`Online RSVPs are now closed. You can still view all the party details on this page. If your plans have changed, please contact the host via WhatsApp.`<br>- 已满员：`We have reached the maximum number of children for this venue. Please contact the host directly if you need assistance.` |
| **提交成功页** | Accept / Decline 反馈与修改提示 | - Accept: `Yay! We've received your RSVP and can't wait to celebrate with {InvitedChildrenNames}!`<br>- Decline: `Thank you for letting us know. We'll miss {InvitedChildrenNames} and hope to catch up soon!`<br>- 修改指引：`Need to make a change to your RSVP? Please contact the host via WhatsApp or phone and they will update it for you.` |
| **联系方式** | WhatsApp 按钮 | `Contact Host on WhatsApp` |
| **邀请页页脚** | 开发者署名（宽屏 / 窄屏） | `Powered by Party Nest · Built by Victor` / `Party Nest · Built by Victor` |
