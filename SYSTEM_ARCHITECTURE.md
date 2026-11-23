# Party Nest - 系统架构详细设计文档 (System Architecture Design v4.0 GA)

- **关联基线文档**：[PRD.md](./PRD.md) (v4.0 GA Edition)
- **文档版本**：v4.0 GA
- **文档日期**：2026 年 11 月 23 日
- **目标部署平台**：Cloudflare Workers (with Static Assets) + Cloudflare D1 + Cloudflare Turnstile
- **工程标准**：Specification-Driven & TDD、模块化低耦合（支持独立 CLI 与沙盒测试 UI）、单元测试覆盖率 ≥ 90%、变异测试得分 ≥ 85%、单函数 ≤ 30 行、圈复杂度 < 10、零静态检查警告

---

## 目录

1. [架构设计目标与核心原则](#01-架构设计目标与核心原则)
2. [系统总体拓扑与 C4 架构视图](#02-系统总体拓扑与-c4-架构视图)
3. [代码仓库目录结构与模块边界](#03-代码仓库目录结构与模块边界)
4. [核心领域模块详细设计（纯函数层）](#04-核心领域模块详细设计纯函数层)
5. [数据库架构与 D1 存储引擎详细设计](#05-数据库架构与-d1-存储引擎详细设计)
6. [后端 API 网关、中间件与接口契约详细设计](#06-后端-api-网关中间件与接口契约详细设计)
7. [前端架构、状态管理与独立沙盒测试设计](#07-前端架构状态管理与独立沙盒测试设计)
8. [安全架构、鉴权机制与速率限制设计](#08-安全架构鉴权机制与速率限制设计)
9. [定时任务 (Cron) 与数据生命周期架构](#09-定时任务-cron-与数据生命周期架构)
10. [Cloudflare 部署配置与环境隔离](#10-cloudflare-部署配置与环境隔离)
11. [质量门禁 (Quality Gauntlet) 与 TDD 测试架构](#11-质量门禁-quality-gauntlet-与-tdd-测试架构)

---

## 01. 架构设计目标与核心原则

### 1.1 核心架构目标
1. **单 Worker 全栈收敛 (Single-Worker Full-Stack Convergence)**：基于 Cloudflare Workers with Static Assets，将 React 19 静态产物、`/api/*` 边缘 REST 接口、Cloudflare D1 数据库访问以及 Cron Triggers 定时隐私清理收敛在单一部署单元中，消除前后端跨仓版本漂移（Version Skew）。
2. **函数式核心，命令式外壳 (Functional Core, Imperative Shell)**：
   - **纯函数核心 (`src/core/*`)**：所有业务规则（相对截止时间计算、四级状态机优先级、多受邀儿童与随行 Siblings 统计聚合、表单校验、`.ics` 日历文本生成）均实现为 100% 无副作用的纯函数。
   - **命令式外壳 (`src/worker/*`, `src/client/*`)**：数据库 I/O、HTTP 请求解析、Turnstile 远程校验、Cookie 签发与 DOM 渲染全部隔离在外层适配器中。
3. **模块化与独立可调用性 (Modular & Standalone Invocable)**：
   - 每个核心后端/领域模块均具备显式的 TypeScript 输入/输出契约（Data Transfer Objects），并提供独立的 **CLI 入口 (`src/cli/*`)**，支持在终端直接传入参数手动调用验证。
   - 每个核心前端功能组件均支持在 **独立组件沙盒视图 (`/dev/sandbox` 或本地测试模式)** 下脱离后端独立交互验证。
4. **严格的复杂度与代码质量约束**：
   - 任何单个函数代码行数 **≤ 30 行**，圈复杂度（Cyclomatic Complexity）**< 10**。
   - TypeScript 启用最严格模式（`strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`），全仓禁用 `any` 与 `@ts-ignore`。

---

## 02. 系统总体拓扑与 C4 架构视图

### 2.1 系统上下文与容器架构图 (C4 Container View)

```mermaid
flowchart TB
    subgraph Users["用户终端"]
        GuestMobile["受邀家长 (Guest Mobile Browser)<br/>扫码查看邀请 / 提交多儿童 RSVP / 导出日历"]
        AdminClient["管理员 (Host Desktop / Mobile Browser)<br/>管理生日活动 / 下载印刷 QR / 实时统计与修改名单"]
    end

    subgraph CloudflareEdge["Cloudflare Global Edge Network (Single Worker Deployment)"]
        StaticAssets["Cloudflare Workers Static Assets<br/>(React 19 SPA + Tailwind CSS v4 + Boys/Girls 原创 SVG 插图)"]
        WorkerRuntime["Cloudflare Worker Runtime (src/worker/index.ts)<br/>- HTTP Router (/api/public/* & /api/admin/*)<br/>- Security Middleware (Session, Origin, Rate Limit)<br/>- Cron Handler (scheduled PII Purge)"]
        D1DB[("Cloudflare D1 (Serverless SQLite)<br/>- events<br/>- rsvps<br/>- admin_sessions<br/>- rate_limits")]
    end

    subgraph ExternalServices["外部交互服务"]
        TurnstileAPI["Cloudflare Turnstile Siteverify API"]
        WhatsApp["WhatsApp (wa.me Click-to-Chat)"]
        MapApp["Google / Apple Maps"]
    end

    GuestMobile -->|"GET /invite/:token 或 /i/:token"| StaticAssets
    AdminClient -->|"GET /admin/*"| StaticAssets
    GuestMobile -->|"GET/POST /api/public/*"| WorkerRuntime
    AdminClient -->|"GET/POST/PATCH/DELETE /api/admin/*"| WorkerRuntime
    WorkerRuntime <-->|"Prepared SQL / Batch Transactions"| D1DB
    WorkerRuntime -->|"POST /turnstile/v0/siteverify"| TurnstileAPI
    GuestMobile -.->|"点击唤起"| WhatsApp
    GuestMobile -.->|"点击导航"| MapApp
```

### 2.2 静态资源与动态 API 路由分发机制
在 `wrangler.jsonc` 中配置 `assets` 与 `run_worker_first` 规则：
1. **静态资源直接命中边缘缓存**：所有 `/assets/*`、`/themes/*`、`/favicon.svg` 等静态文件请求由 Cloudflare Asset Server 直接返回，**不唤醒 Worker 脚本，零请求计费**。
2. **API 路由由 Worker 接管**：所有以 `/api/` 开头的请求，以及 `/i/:token` 短链重定向或 `/api/public/events/:token/calendar.ics` 下载请求，直接进入 Worker `fetch()` 处理器。
3. **SPA 客户端路由回退 (SPA Fallback)**：对于 `/admin/*` 和 `/invite/:publicToken` 的页面导航请求，配置 `not_found_handling: "single-page-application"` 返回 `index.html`，同时针对 `/invite/:publicToken` 由前端或轻量中间件注入 `X-Robots-Tag: noindex, nofollow, noarchive` 响应头。

---

## 03. 代码仓库目录结构与模块边界

为满足模块化、TDD、独立 CLI 调用与前后端同构类型共享，项目采用高内聚的单仓模块化结构：

```text
party-nest/
├── PRD.md                              # 产品需求文档 (v4.0 GA)
├── SYSTEM_ARCHITECTURE.md              # 系统架构详细设计文档 (本文档)
├── UI_UX_DESIGN.md                     # UI/UX 详细设计文档
├── README.md                           # 项目说明、构建、测试与部署指南
├── wrangler.jsonc                      # Cloudflare Workers + Static Assets + D1 + Cron 配置
├── package.json                        # 前端与 Worker 运行时依赖及质量门禁脚本
├── tsconfig.json                       # 严格 TypeScript 配置
├── vite.config.ts                      # Vite + Cloudflare Plugin 构建配置
├── vitest.config.ts                    # Vitest 单元测试与覆盖率配置
├── stryker.config.json                 # StrykerJS 变异测试配置
├── playwright.config.ts                # Playwright 7 视口 E2E 测试配置
├── migrations/                         # D1 版本化 SQL 迁移脚本
│   └── 0001_initial_schema.sql
├── src/
│   ├── shared/                         # 前后端共享的显式输入/输出类型契约与常量
│   │   ├── types/
│   │   │   ├── event.types.ts          # Event 实体、创建/更新 DTO、主题枚举
│   │   │   ├── rsvp.types.ts           # RSVP 实体、多儿童/Sibling 数组 DTO、统计 DTO
│   │   │   └── api.types.ts            # 统一 API 响应信封与标准错误码定义
│   │   └── constants/
│   │       ├── themes.constants.ts     # Boys (5款) / Girls (4款) 主题元数据
│   │       └── copy.en-gb.ts           # 标准英式英语 (en-GB) 文案字典
│   ├── core/                           # 100% 纯函数领域核心层 (零外部 I/O 依赖，变异测试核心)
│   │   ├── deadline/                   # [模块 1] 截止时间计算与四级状态机判定引擎
│   │   ├── stats/                      # [模块 2] 多受邀儿童与随行 Siblings 统计聚合引擎
│   │   ├── validation/                 # [模块 3] Event 与 RSVP 输入清洗及业务规则校验器
│   │   ├── calendar/                   # [模块 4] RFC 5545 标准 .ics 日历文件生成器
│   │   ├── csv/                        # [模块 5] 名单 CSV 序列化与防公式注入转义器
│   │   └── crypto/                     # [模块 6] 128-bit Public Token 生成与恒定时间哈希比对
│   ├── cli/                            # 后端/领域模块独立 CLI 手动调用入口 (支持 --help 与完整参数描述)
│   │   ├── deadline-cli.ts             # 独立验证截止时间与状态机
│   │   ├── stats-cli.ts                # 独立验证 RSVP 统计聚合
│   │   ├── calendar-cli.ts             # 独立生成并检查 .ics 日历输出
│   │   └── token-cli.ts                # 独立生成 Public Token 与 Passcode Hash
│   ├── worker/                         # Cloudflare Worker 命令式外壳层
│   │   ├── index.ts                    # Worker fetch() 与 scheduled() 主入口
│   │   ├── router.ts                   # 轻量零依赖类型安全路由器
│   │   ├── middleware/
│   │   │   ├── auth.middleware.ts      # HttpOnly Session 校验
│   │   │   ├── security.middleware.ts  # Origin CSRF 防护、No-Store 头、noindex 头
│   │   │   └── ratelimit.middleware.ts # 基于 IP 摘要的滑动窗口限速
│   │   ├── repositories/
│   │   │   ├── event.repository.ts     # D1 events 表参数化查询封装
│   │   │   ├── rsvp.repository.ts      # D1 rsvps 表原子容量检查与 CRUD 封装
│   │   │   └── session.repository.ts   # D1 admin_sessions 与过期清理封装
│   │   ├── services/
│   │   │   └── turnstile.service.ts    # Cloudflare Turnstile Siteverify 校验适配器
│   │   └── handlers/
│   │       ├── admin-auth.handler.ts   # POST /api/admin/login, logout, GET session
│   │       ├── admin-events.handler.ts # Admin Event CRUD, status, rotate-token, purge-pii
│   │       ├── admin-rsvps.handler.ts  # Admin RSVP 列表、统计、手动补录、全字段编辑、删除
│   │       └── public.handler.ts       # Public Event 查询、一次性 RSVP 提交、calendar.ics
│   └── client/                         # React 19 + Tailwind CSS v4 前端应用
│       ├── main.tsx                    # SPA 挂载入口
│       ├── App.tsx                     # 路由分发 (/admin/*, /invite/:token, /i/:token, /sandbox)
│       ├── api/                        # 类型安全的前端 Fetch 客户端封装
│       ├── themes/                     # Boys/Girls CSS Tokens 注入器与 9 款原创 SVG 插图组件
│       ├── components/                 # 原子与复合 UI 组件 (每个函数组件 <= 30 行)
│       ├── pages/
│       │   ├── GuestInvitePage.tsx     # 受邀家长 Mobile-first 邀请与 RSVP 页
│       │   ├── AdminLoginPage.tsx      # 管理员 Passcode 登录页
│       │   ├── AdminDashboardPage.tsx  # 活动列表 Dashboard
│       │   ├── AdminEventDetailPage.tsx# 单活动统计看板、名单全字段编辑、活动配置
│       │   ├── AdminQrPage.tsx         # 印刷级 SVG/PNG 二维码下载中心
│       │   └── ComponentSandboxPage.tsx# 前端特性独立手动测试 UI (/sandbox)
│       └── hooks/                      # 轮询刷新 (usePolling)、表单防抖提交等自定义 Hooks
└── tests/
    ├── unit/                           # 对应 src/core/* 与 src/worker/* 的单元测试
    ├── integration/                    # 基于 Miniflare / Wrangler D1 本地数据库的 API 集成测试
    └── e2e/                            # Playwright 7 视口全流程与视觉像素级 E2E 测试
```

---

## 04. 核心领域模块详细设计（纯函数层）

所有位于 `src/core/*` 的模块严禁直接访问全局变量 `Date.now()`（当前时间必须作为显式参数 `nowUtcIso: string` 传入），确保 100% 确定性可测。

### 4.1 模块 1：截止时间与四级状态机引擎 (`src/core/deadline`)

- **显式输入定义 (`DeadlineEvaluationInput`)**：
  ```typescript
  export interface DeadlineEvaluationInput {
    readonly eventStatus: 'draft' | 'published' | 'cancelled' | 'completed' | 'archived';
    readonly partyStartAtUtc: string;       // ISO-8601 UTC, e.g. "2027-03-14T14:00:00.000Z"
    readonly rsvpOffsetMinutes: number;     // 非负整数，0 代表无自动时间截止
    readonly rsvpManualClosed: boolean;     // Admin 手动关闭开关
    readonly maxChildren: number | null;    // 最大确认儿童容量上限
    readonly currentConfirmedChildren: number; // 当前已确认儿童总数
    readonly nowUtc: string;                // 当前服务器 UTC 时间
  }
  ```
- **显式输出定义 (`DeadlineEvaluationResult`)**：
  ```typescript
  export type RsvpCloseReason =
    | 'OPEN'
    | 'EVENT_NOT_PUBLISHED'
    | 'CLOSED_MANUALLY'
    | 'DEADLINE_PASSED'
    | 'CAPACITY_REACHED';

  export interface DeadlineEvaluationResult {
    readonly isPubliclyVisible: boolean;    // draft 与 archived 为 false，其余为 true
    readonly isRsvpOpen: boolean;           // 是否允许提交新 RSVP
    readonly closeReason: RsvpCloseReason;  // 关闭原因枚举
    readonly effectiveDeadlineUtc: string | null; // offset > 0 时返回精确截止 UTC，offset === 0 返回 null
    readonly remainingCapacity: number | null;    // maxChildren 存在时返回剩余名额
  }
  ```
- **核心算法与优先级逻辑**：
  1. **可见性判定**：若 `eventStatus === 'draft' || eventStatus === 'archived'`，`isPubliclyVisible = false`，`isRsvpOpen = false`，`closeReason = 'EVENT_NOT_PUBLISHED'`。
  2. **非 Published 状态拦截**：若 `eventStatus === 'cancelled' || eventStatus === 'completed'`，`isPubliclyVisible = true`，`isRsvpOpen = false`，`closeReason = 'EVENT_NOT_PUBLISHED'`。
  3. **手动关闭优先**：若 `rsvpManualClosed === true`，`isRsvpOpen = false`，`closeReason = 'CLOSED_MANUALLY'`。
  4. **相对截止时间判定**：
     - 当 `rsvpOffsetMinutes > 0` 时，计算 `effectiveDeadlineMs = Date.parse(partyStartAtUtc) - rsvpOffsetMinutes * 60_000`。
     - 若 `Date.parse(nowUtc) >= effectiveDeadlineMs`，返回 `isRsvpOpen = false`，`closeReason = 'DEADLINE_PASSED'`。
     - 当 `rsvpOffsetMinutes === 0` 时，`effectiveDeadlineUtc = null`，永不触发时间截止。
  5. **容量满员判定**：若 `maxChildren !== null && currentConfirmedChildren >= maxChildren`，返回 `isRsvpOpen = false`，`closeReason = 'CAPACITY_REACHED'`。
  6. **开放状态**：以上均未命中时，返回 `isRsvpOpen = true`，`closeReason = 'OPEN'`。

### 4.2 模块 2：多受邀儿童与随行 Siblings 统计聚合引擎 (`src/core/stats`)

- **显式输入定义 (`StatsCalculationInput`)**：
  ```typescript
  export interface RsvpRecordForStats {
    readonly status: 'attending' | 'declined';
    readonly invitedChildren: readonly string[]; // 受邀儿童名字数组 (至少 1 人)
    readonly siblings: readonly string[];        // 随行兄弟姐妹名字数组 (0 或多人)
    readonly siblingStatus: 'none' | 'approved' | 'pending' | 'declined';
  }

  export interface StatsCalculationInput {
    readonly siblingPolicy: 'invited_only' | 'siblings_welcome' | 'siblings_approval';
    readonly expectedInvites: number | null;
    readonly rsvps: readonly RsvpRecordForStats[];
  }
  ```
- **显式输出定义 (`EventStatsSummary`)**：
  ```typescript
  export interface EventStatsSummary {
    readonly totalResponses: number;             // 有效家庭回复总数
    readonly attendingFamilies: number;          // status === 'attending' 的记录数
    readonly declinedFamilies: number;           // status === 'declined' 的记录数
    readonly invitedChildrenCount: number;       // Attending 记录中 invitedChildren 数组总长度
    readonly approvedSiblingsCount: number;      // 已确认/已批准的随行 Siblings 总人数
    readonly pendingSiblingsCount: number;       // 待审批的随行 Siblings 总人数
    readonly totalConfirmedChildren: number;     // invitedChildrenCount + approvedSiblingsCount
    readonly awaitingReplies: number | null;     // expectedInvites 未设时为 null (UI 显示 Unknown)
    readonly confirmedChildrenNames: readonly string[]; // 全部已确认到场的孩子姓名列表 (供现场签到)
  }
  ```
- **核心聚合规则**：
  - 仅 `status === 'attending'` 的记录参与儿童人数统计（`declined` 记录只计入 `totalResponses` 与 `declinedFamilies`）。
  - 对于每条 `attending` 记录：
    - `invitedChildrenCount += record.invitedChildren.length`。
    - 若 `record.siblings.length > 0`：
      - 当 `siblingStatus === 'approved'`（在 `siblings_welcome` 政策下提交时自动设为 `'approved'`；在 `siblings_approval` 下由 Admin 批准后设为 `'approved'`）时，`approvedSiblingsCount += record.siblings.length`。
      - 当 `siblingStatus === 'pending'` 时，`pendingSiblingsCount += record.siblings.length`（**严禁计入 `totalConfirmedChildren`**）。

### 4.3 模块 3：输入清洗与业务规则校验器 (`src/core/validation`)

针对 Guest 提交与 Admin 编辑的 `RsvpSubmissionDto` 执行严格校验：
1. **受邀儿童姓名数组 (`invitedChildren`)**：
   - 必须为非空字符串数组，数组长度 `1 <= length <= 5`。
   - 每个名字经过 `.trim()` 清洗后长度 `1 <= name.length <= 50`，自动过滤空白项，禁止包含控制字符或 HTML 尖括号标签。
2. **随行兄弟姐妹姓名数组 (`siblings`)**：
   - 当 `status === 'declined'` 或活动 `siblingPolicy === 'invited_only'` 时，强制校验 `siblings.length === 0`。
   - 当 `siblingPolicy` 为 `siblings_welcome` 或 `siblings_approval` 时，数组长度 `0 <= length <= event.maxSiblingsPerRsvp`，每个非空名字 `.trim()` 后长度 `1 <= name.length <= 50`。
3. **随行 Siblings 初始审批状态自动推导**：
   - 若 `siblings.length === 0` -> `siblingStatus = 'none'`。
   - 若 `siblings.length > 0 && siblingPolicy === 'siblings_welcome'` -> `siblingStatus = 'approved'`。
   - 若 `siblings.length > 0 && siblingPolicy === 'siblings_approval'` -> `siblingStatus = 'pending'`。
4. **家长姓名、电话与留言**：
   - `parentName`：必填，`.trim()` 后 `1 <= length <= 80`。
   - `contact`：可选，`.trim()` 后 `<= 30` 字符，仅允许数字、空格、`+`、`-`、`()`。
   - `message`：可选，`.trim()` 后 `<= 500` 字符。

### 4.4 模块 4：RFC 5545 标准 `.ics` 日历生成器 (`src/core/calendar`)

- **输入**：`Event` 的标题、寿星名字、UTC 起止时间、Drop-off / Collection 时间、场馆名称与地址。
- **输出**：符合 RFC 5545 规范的 iCalendar 文本字符串（`\r\n` 换行与 75 字节折行转义）：
  - `SUMMARY`: `{ChildName}'s {TurningAge}th Birthday Party ({EventTitle})`
  - `DTSTART` / `DTEND`: 采用 UTC 格式 `YYYYMMDDTHHMMSSZ`
  - `LOCATION`: `{VenueName}, {VenueAddress}`
  - `DESCRIPTION`: 自动写入格式化后的当地时区 `Drop-off Time`、`Collection Time`、`Schedule Note` 与注意事项。

---

## 05. 数据库架构与 D1 存储引擎详细设计

### 5.1 完整 D1 SQL Schema (`migrations/0001_initial_schema.sql`)

```sql
PRAGMA foreign_keys = ON;

-- 1. 生日派对活动主表
CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    public_token TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    child_name TEXT NOT NULL,
    turning_age INTEGER NOT NULL CHECK (turning_age BETWEEN 1 AND 18),
    theme_id TEXT NOT NULL CHECK (theme_id IN ('boys', 'girls')),
    theme_variant TEXT NOT NULL,
    theme_config_json TEXT NOT NULL DEFAULT '{}',
    timezone TEXT NOT NULL DEFAULT 'Europe/Dublin'
        CHECK (timezone IN ('Europe/Dublin', 'Europe/London')),
    party_start_at TEXT NOT NULL,
    party_end_at TEXT NOT NULL,
    dropoff_at TEXT NOT NULL,
    collection_at TEXT NOT NULL,
    schedule_note TEXT,
    venue_name TEXT NOT NULL,
    venue_address TEXT NOT NULL,
    map_url TEXT,
    waiver_url TEXT,
    sibling_policy TEXT NOT NULL DEFAULT 'invited_only'
        CHECK (sibling_policy IN ('invited_only', 'siblings_welcome', 'siblings_approval')),
    max_siblings_per_rsvp INTEGER NOT NULL DEFAULT 3 CHECK (max_siblings_per_rsvp BETWEEN 0 AND 10),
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
    important_update_note TEXT,
    pii_purged_at TEXT,
    version INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_events_public_token ON events(public_token);
CREATE INDEX IF NOT EXISTS idx_events_status_start ON events(status, party_start_at DESC);

-- 2. 宾客 RSVP 回复表
CREATE TABLE IF NOT EXISTS rsvps (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    invited_children_json TEXT NOT NULL,          -- JSON array of strings, e.g. '["Leo","Max"]'
    invited_child_count INTEGER NOT NULL CHECK (invited_child_count >= 1),
    parent_name TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('attending', 'declined')),
    siblings_json TEXT NOT NULL DEFAULT '[]',     -- JSON array of strings, e.g. '["Noah"]'
    sibling_count INTEGER NOT NULL DEFAULT 0 CHECK (sibling_count >= 0),
    sibling_status TEXT NOT NULL DEFAULT 'none'
        CHECK (sibling_status IN ('none', 'approved', 'pending', 'declined')),
    contact TEXT,
    message TEXT,
    source TEXT NOT NULL DEFAULT 'web_public'
        CHECK (source IN ('web_public', 'admin_manual')),
    idempotency_key TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE(event_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_rsvps_event_created ON rsvps(event_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_rsvps_event_status ON rsvps(event_id, status);

-- 3. 管理员安全会话表
CREATE TABLE IF NOT EXISTS admin_sessions (
    id TEXT PRIMARY KEY,
    token_hash TEXT NOT NULL UNIQUE,
    ip_hash TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    revoked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_hash ON admin_sessions(token_hash);

-- 4. 轻量级速率限制计数表 (防暴力破解与防刷)
CREATE TABLE IF NOT EXISTS rate_limits (
    bucket_key TEXT PRIMARY KEY,                  -- e.g. 'login:<ip_hash>' or 'rsvp:<ip_hash>'
    attempt_count INTEGER NOT NULL DEFAULT 1,
    window_expires_at TEXT NOT NULL
);
```

### 5.2 并发容量原子保护设计 (Atomic Capacity Guard)
当活动设置了 `max_children`（例如最多容纳 20 名儿童），且两个家庭在只剩 1 个名额时同时提交 `Attending`（或一个家庭提交了 2 名受邀儿童）：
- 在 `rsvp.repository.ts` 中，使用单条带有条件子查询的 `INSERT INTO rsvps ... SELECT ... WHERE` 语句保证原子性：
  ```sql
  INSERT INTO rsvps (
    id, event_id, invited_children_json, invited_child_count,
    parent_name, status, siblings_json, sibling_count, sibling_status,
    contact, message, source, idempotency_key, created_at, updated_at
  )
  SELECT
    ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15
  WHERE (
    SELECT e.max_children FROM events e WHERE e.id = ?2
  ) IS NULL
  OR (
    (
      SELECT COALESCE(SUM(
        r.invited_child_count + CASE WHEN r.sibling_status = 'approved' THEN r.sibling_count ELSE 0 END
      ), 0)
      FROM rsvps r
      WHERE r.event_id = ?2 AND r.status = 'attending'
    ) + ?16 <= (
      SELECT e.max_children FROM events e WHERE e.id = ?2
    )
  );
  ```
  *(其中 `?16` 为本次提交需要立即占用的确认名额：`status === 'attending'` 时等于 `invited_child_count + (sibling_status === 'approved' ? sibling_count : 0)`；若 `status === 'declined'` 则为 `0`)*。
- 若 D1 执行结果的 `meta.changes === 0`，说明在并发瞬间名额已满，立即向客户端返回 `409 CAPACITY_REACHED`，彻底杜绝超卖。

---

## 06. 后端 API 网关、中间件与接口契约详细设计

### 6.1 请求处理流水线 (Middleware Pipeline)

```mermaid
flowchart LR
    Req["Incoming HTTP Request"] --> SecHeaders["Security Headers Middleware<br/>(CSP, X-Content-Type-Options, Referrer-Policy)"]
    SecHeaders --> OriginCheck["CSRF Origin Guard<br/>(校验 POST/PATCH/DELETE 的 Origin 头)"]
    OriginCheck --> RouteMatch{"路由分支匹配"}
    RouteMatch -->|"/api/admin/login"| LoginRateLimit["Login Rate Limiter<br/>(5 次失败 / 15 分钟 / IP)"]
    RouteMatch -->|"/api/admin/*"| AdminAuth["Admin Session Guard<br/>(校验 HttpOnly Cookie & no-store 头)"]
    RouteMatch -->|"/api/public/*"| PublicRateLimit["Public Rate Limiter<br/>(30 次请求 / 分钟 / IP)"]
    LoginRateLimit --> Handler["Route Handler"]
    AdminAuth --> Handler
    PublicRateLimit --> Handler
    Handler --> Resp["Structured JSON / .ics Response"]
```

### 6.2 核心接口 Payload 详细契约

#### 1. 获取公开邀请页数据：`GET /api/public/events/:token`
- **安全性保证**：仅投影 Guest 所需的展示字段，绝不包含 `expected_invites`、内部统计明细或任何 `rsvps` 行记录。
- **Response `200 OK`**：
  ```json
  {
    "data": {
      "title": "Leo's 6th Birthday Party",
      "childName": "Leo",
      "turningAge": 6,
      "themeId": "boys",
      "themeVariant": "dino",
      "timezone": "Europe/Dublin",
      "partyStartAt": "2027-03-14T14:00:00.000Z",
      "partyEndAt": "2027-03-14T16:00:00.000Z",
      "dropoffAt": "2027-03-14T13:50:00.000Z",
      "collectionAt": "2027-03-14T16:00:00.000Z",
      "scheduleNote": "Please arrive 10 mins early for grip socks.",
      "venueName": "Jump Zone Sandyford",
      "venueAddress": "78 Furze Rd, Sandyford Business Park, Dublin 18, D18 C9V6",
      "mapUrl": "https://maps.google.com/?q=Jump+Zone+Sandyford",
      "waiverUrl": "https://jumpzone.ie/waiver",
      "siblingPolicy": "siblings_approval",
      "maxSiblingsPerRsvp": 3,
      "foodInfo": "Pizza, fruit platter, and juice boxes provided.",
      "importantInfo": "Grip socks are mandatory.",
      "whatsappNumber": "+353871234567",
      "showWhatsapp": true,
      "status": "published",
      "importantUpdateNote": null,
      "rsvpState": {
        "isRsvpOpen": true,
        "closeReason": "OPEN",
        "effectiveDeadlineUtc": "2027-03-13T14:00:00.000Z",
        "remainingCapacity": 8
      }
    }
  }
  ```

#### 2. Guest 一次性提交 RSVP：`POST /api/public/events/:token/rsvps`
- **Request Body**：
  ```json
  {
    "status": "attending",
    "invitedChildren": ["Emma", "Sophie"],
    "parentName": "Sarah O'Connor",
    "siblings": ["Jack"],
    "contact": "+353 86 987 6543",
    "message": "The twins are so excited! See you on Saturday.",
    "idempotencyKey": "550e8400-e29b-41d4-a716-446655440000",
    "turnstileToken": "0.xxxx..."
  }
  ```
- **服务端执行步骤**：
  1. 校验 `turnstileToken`（调用 Cloudflare Siteverify API）。
  2. 根据 `:token` 查询 Event 及当前已确认儿童人数，调用纯函数 `evaluateDeadline()` 校验是否开放提交。
  3. 调用纯函数 `validateRsvpSubmission()` 校验多受邀儿童姓名数组、随行 Siblings 姓名数组与政策匹配性。
  4. 检查 `idempotencyKey` 是否已存在于该 Event 下；若已存在，幂等返回已有记录摘要。
  5. 执行带容量原子保护的 D1 插入语句。
- **Response `201 Created`**：
  ```json
  {
    "data": {
      "id": "c39e1f10-...",
      "status": "attending",
      "invitedChildren": ["Emma", "Sophie"],
      "siblings": ["Jack"],
      "siblingStatus": "pending",
      "parentName": "Sarah O'Connor",
      "submittedAt": "2026-11-23T11:10:00.000Z"
    }
  }
  ```

#### 3. Admin 修改已提交的 RSVP（代 Guest 修改或审批 Sibling）：`PATCH /api/admin/rsvps/:rsvpId`
- **Request Body（支持全字段修改）**：
  ```json
  {
    "status": "attending",
    "invitedChildren": ["Emma", "Sophie"],
    "siblings": ["Jack"],
    "siblingStatus": "approved",
    "parentName": "Sarah O'Connor",
    "contact": "+353 86 987 6543",
    "message": "Approved Jack to join as well!"
  }
  ```
- **说明**：Admin 在后台修改不受公开截止时间限制，允许 Host 在派对开始前随时根据 WhatsApp 沟通结果调整名单或批准超额/待审的 Sibling。

---

## 07. 前端架构、状态管理与独立沙盒测试设计

### 7.1 前端组件分层与 30 行函数约束
为了严格遵守“单函数 ≤ 30 行、圈复杂度 < 10”的工程规范，React 组件禁止编写成几百行的巨型单函数组件，必须按职责拆分为微组件（Micro-Components）与自定义 Hooks：
- **页面容器层 (`src/client/pages/*`)**：仅负责路由参数解析、调用数据获取 Hook，并将数据分发给子区块组件。
- **业务区块层 (`src/client/components/guest/*`, `src/client/components/admin/*`)**：
  - `GuestHeroBanner`：渲染 Boys/Girls 主题插图、寿星名字与年龄徽章。
  - `GuestScheduleCard`：高亮双栏对比渲染 Drop-off Time 与 Collection Time，并提供 `Add to Calendar` 按钮。
  - `GuestVenueCard`：渲染场馆地址、`Open in Maps` 与 `Complete Venue Waiver` 链接。
  - `DynamicNameListInput`：可复用的动态姓名列表组件（同时用于添加多个 Invited Children 名字和添加多个 Accompanying Siblings 名字）。
  - `GuestRsvpForm` / `GuestReadOnlyBanner` / `GuestSuccessView`：根据 `isRsvpOpen` 与提交状态切换。
  - `GuestVictorFooter`：固定渲染 `Crafted with care by Victor`。
  - `AdminRsvpEditModal`：供 Host 在后台一键修改某条 RSVP 的全部字段（含动态增删受邀儿童与 Sibling 名字、审批状态）。

### 7.2 主题系统技术实现 (CSS Variables + 内联原创 SVG)
在根容器 `<div data-theme={event.themeId} data-variant={event.themeVariant}>` 上通过 CSS 变量实现零闪烁主题切换：
- `themeId === 'boys'` 与 `themeId === 'girls'` 分别映射对应的语义化 CSS Tokens（`--theme-primary`, `--theme-bg`, `--theme-surface`, `--theme-accent`, `--theme-text`, `--theme-border`）。
- 9 款原创 SVG 插图（Boys: `dino`, `racing`, `aviation`, `hero`, `blocks`；Girls: `dolls`, `animals`, `cartoon`, `flowers`）封装为独立的轻量级 React SVG 组件，支持响应式缩放与无障碍 `aria-hidden="true"` 标记。

### 7.3 前端独立手动测试 UI (`/sandbox`)
根据模块化工程规范第 3 条（“Frontend features must provide an isolated manual test UI if applicable”），系统内置独立的前端沙盒页面（开发环境路由 `/sandbox`）：
- 支持在不启动后端数据库的情况下，一键切换预览：
  - **9 种主题与插图变体**（Boys 5 款 + Girls 4 款）
  - **5 种 RSVP 状态态**（正常开放期、已满员只读、截止时间已过只读、活动已取消、提交成功确认页）
  - **3 种 Sibling 政策**（仅受邀儿童、欢迎 Siblings、Siblings 需审批）下的多儿童姓名动态输入框交互。

---

## 08. 安全架构、鉴权机制与速率限制设计

### 8.1 Passcode 认证与恒定时间比对
1. 管理员 Passcode 不以明文存储在代码或数据库中，通过 Cloudflare Secret `ADMIN_PASSCODE_HASH` 注入（格式为 `pbkdf2_sha256$<iterations>$<salt>$<hash>`）。
2. 登录时，服务端使用 Web Crypto API (`crypto.subtle.deriveBits`) 计算输入 Passcode 的哈希，并使用 `crypto.subtle.timingSafeEqual` 进行恒定时间字节比对，彻底防御时序侧信道攻击（Timing Attack）。
3. 会话 Cookie 采用 `__Host-partynest_session`（生产 HTTPS 环境）或 `partynest_session`：
   - `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=43200`
   - 服务端仅在 `admin_sessions` 表中存储 Session Token 的 SHA-256 摘要。

### 8.2 速率限制与防枚举保护
- **IP 隐私脱敏**：限速器不直接存储访问者明文 IP，而是计算 `SHA-256(clientIp + dailyRotatingSalt)` 作为 `ip_hash`。
- **登录防暴力破解**：同一 `ip_hash` 在 15 分钟窗口内连续失败 5 次，直接锁定 15 分钟并返回 `429 RATE_LIMITED`。
- **公开 Token 防猜测**：`public_token` 使用 `crypto.getRandomValues(new Uint8Array(16))` 生成 128-bit 熵并编码为 22 位 URL-safe 字符串（组合空间为 $2^{128} \approx 3.4 \times 10^{38}$），暴力枚举在数学上不可行。

### 8.3 HTTP 安全响应头矩阵
所有响应均由 `security.middleware.ts` 注入以下安全标头：
- `Content-Security-Policy`: `default-src 'self'; script-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' https://challenges.cloudflare.com;`
- `X-Content-Type-Options`: `nosniff`
- `X-Frame-Options`: `DENY`
- `Referrer-Policy`: `no-referrer`（重要：防止点击外部 Map Link 或 Waiver Link 时通过 `Referer` 请求头向第三方网站泄露 `/invite/:publicToken` 链接！）

---

## 09. 定时任务 (Cron) 与数据生命周期架构

利用 Cloudflare Workers 原生支持的 **Cron Triggers**（在 `wrangler.jsonc` 中配置 `"crons": ["0 3 * * *"]`，每天凌晨 03:00 UTC 执行一次 `scheduled()` 处理器）：
1. **清理过期会话与限速桶**：
   - `DELETE FROM admin_sessions WHERE expires_at < ?1 OR revoked_at IS NOT NULL;`
   - `DELETE FROM rate_limits WHERE window_expires_at < ?1;`
2. **活动结束 30 天后自动匿名化儿童与家长个人数据 (Auto PII Purge)**：
   - 查找所有 `party_end_at < (now - 30 days)` 且 `pii_purged_at IS NULL` 的活动。
   - 将该活动下所有 `rsvps` 记录的姓名与敏感字段脱敏，同时保留统计人数不变：
     ```sql
     UPDATE rsvps
     SET invited_children_json = '["Redacted"]',
         parent_name = 'Redacted Parent',
         siblings_json = CASE WHEN sibling_count > 0 THEN '["Redacted"]' ELSE '[]' END,
         contact = NULL,
         message = NULL,
         updated_at = ?1
     WHERE event_id = ?2;
     ```
   - 更新 `events.pii_purged_at = ?1`。同时 Admin 也可随时在后台手动点击 `Purge Personal Data` 立即执行该操作。

---

## 10. Cloudflare 部署配置与环境隔离

### 10.1 `wrangler.jsonc` 标准配置模板

```jsonc
{
  "$schema": "./node_modules/wrangler/config-schema.json",
  "name": "party-nest",
  "main": "src/worker/index.ts",
  "compatibility_date": "2026-11-01",
  "assets": {
    "directory": "./dist/client",
    "binding": "ASSETS",
    "not_found_handling": "single-page-application",
    "run_worker_first": ["/api/*", "/i/*"]
  },
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "party-nest-db",
      "database_id": "REPLACE_WITH_PRODUCTION_D1_ID",
      "migrations_dir": "migrations"
    }
  ],
  "triggers": {
    "crons": ["0 3 * * *"]
  },
  "vars": {
    "ENVIRONMENT": "production",
    "TURNSTILE_SITE_KEY": "REPLACE_WITH_TURNSTILE_SITE_KEY"
  }
}
```

### 10.2 Secrets 清单（通过 `wrangler secret put` 配置，不入库）
- `ADMIN_PASSCODE_HASH`：管理员登录密码的 PBKDF2-SHA256 哈希串（可通过 `npx tsx src/cli/token-cli.ts hash-passcode` 生成）。
- `TURNSTILE_SECRET_KEY`：Cloudflare Turnstile 服务端验证密钥（本地开发与测试环境自动支持 Cloudflare 官方测试密钥 `1x0000000000000000000000000000000AA`）。

---

## 11. 质量门禁 (Quality Gauntlet) 与 TDD 测试架构

每次代码变更必须 100% 通过以下自动化质量门禁流水线：

| 门禁阶段 | 工具与命令 | 强制指标要求 |
| :--- | :--- | :--- |
| **1. 静态类型与复杂度检查** | `ESLint` (`complexity: ["error", 9]`, `max-lines-per-function: ["error", 30]`) + `tsc --noEmit` | **0 Warnings, 0 Errors**，单函数 ≤ 30 行，圈复杂度 < 10，0 `any` |
| **2. 单元测试与覆盖率** | `Vitest` (`vitest run --coverage`) | 核心模块与业务逻辑 **行覆盖率 / 分支覆盖率 ≥ 90%** |
| **3. 变异测试 (Mutation Testing)** | `StrykerJS` (`stryker run`) | 针对 `src/core/*` 领域逻辑的 **Mutation Score ≥ 85%**，验证断言强度 |
| **4. API 与 D1 集成测试** | `Vitest` + 本地 SQLite / D1 仿真器 | 覆盖 AC-01 至 AC-18 全部后端状态流转、并发名额抢占、跨活动数据隔离 |
| **5. 多视口 E2E 浏览器测试** | `Playwright` | 覆盖 `320px`, `375px`, `390px`, `768px`, `1024px`, `1440px`, `1920px` 7 个视口，验证零横向溢出、多儿童动态表单提交、只读模式与 Victor 署名 |
