# Party Nest - Cloudflare 部署与运维详细指南 (Deployment Guide v4.0 GA)

本文档提供 **Party Nest** 在 Cloudflare 全球边缘网络上的完整部署、数据库初始化、安全密钥配置以及日常运维步骤。本项目采用 Cloudflare 官方主推的 **Cloudflare Workers with Static Assets + Cloudflare D1 + Cloudflare Turnstile** 架构，100% 可以在 **Cloudflare Free Plan（免费套餐）** 额度内稳定运行。

---

## 目录

1. [前置准备](#01-前置准备)
2. [第一步：创建并初始化 Cloudflare D1 数据库](#02-第一步创建并初始化-cloudflare-d1-数据库)
3. [第二步：配置 Cloudflare Turnstile 防刷组件](#03-第二步配置-cloudflare-turnstile-防刷组件)
4. [第三步：生成并配置管理员安全 Passcode 密钥](#04-第三步生成并配置管理员安全-passcode-密钥)
5. [第四步：本地全栈预览与数据库迁移验证](#05-第四步本地全栈预览与数据库迁移验证)
6. [第五步：一键构建并部署至 Cloudflare 生产环境](#06-第五步一键构建并部署至-cloudflare-生产环境)
7. [第六步：绑定自定义域名与日常运维](#07-第六步绑定自定义域名与日常运维)
8. [常见问题排查 (Troubleshooting)](#08-常见问题排查-troubleshooting)

---

## 01. 前置准备

1. 拥有一个 **Cloudflare 账号**（Free Plan 即可）。
2. 本地开发环境已安装 **Node.js (>= 20.19 或 >= 22.13)** 与 **npm**。
3. 在项目根目录安装依赖并登录 Wrangler CLI：
   ```bash
   npm install
   npx wrangler login
   ```
   执行 `npx wrangler login` 后会自动打开浏览器授权 Cloudflare 账号。可通过 `npx wrangler whoami` 确认登录状态。

---

## 02. 第一步：创建并初始化 Cloudflare D1 数据库

Party Nest 使用 **单个 D1 数据库** 管理历年所有生日派对活动与 RSVP 回复，无需每年新建数据库。

### 2.1 创建远程生产 D1 数据库
在终端运行：
```bash
npx wrangler d1 create party-nest-db
```
命令成功后，终端会输出类似如下的配置信息：
```jsonc
{
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "party-nest-db",
      "database_id": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
    }
  ]
}
```

### 2.2 更新 `wrangler.jsonc` 中的 `database_id`
打开项目根目录的 [wrangler.jsonc](./wrangler.jsonc)，将 `d1_databases[0].database_id` 替换为您刚刚获得的真实 UUID：
```jsonc
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "party-nest-db",
      "database_id": "您的真实-D1-DATABASE-ID",
      "migrations_dir": "migrations"
    }
  ],
```

### 2.3 执行远程数据库表结构迁移 (Migrations)
将 [migrations/0001_initial_schema.sql](./migrations/0001_initial_schema.sql) 中的表结构（`events`、`rsvps`、`admin_sessions`、`rate_limits`）应用到 Cloudflare 远程 D1 数据库：
```bash
npm run db:migrate:remote
```
您可以使用以下命令验证远端表是否创建成功：
```bash
npx wrangler d1 execute party-nest-db --remote --command "SELECT name FROM sqlite_master WHERE type='table';"
```

---

## 03. 第二步：配置 Cloudflare Turnstile 防刷组件

为了防止公开邀请链接被恶意脚本刷单，同时不打扰真实受邀家长扫码体验：

1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/) -> 左侧菜单选择 **Turnstile** -> 点击 **Add Widget**。
2. 填写站点名称（如 `Party Nest RSVP`）与您的域名，Widget Mode 推荐选择 **Managed** 或 **Invisible**。
3. 创建后您将获得：
   - **Site Key（公开前端密钥）**：填入 [wrangler.jsonc](./wrangler.jsonc) 的 `vars.TURNSTILE_SITE_KEY` 中。
   - **Secret Key（服务端机密密钥）**：通过 Wrangler Secret 安全注入（严禁写入代码仓库）：
     ```bash
     npx wrangler secret put TURNSTILE_SECRET_KEY
     ```
     在提示符后粘贴您的 Turnstile Secret Key 并回车。

---

## 04. 第三步：生成并配置管理员安全 Passcode 密钥

Party Nest 采用单管理员 Passcode 登录机制，服务端只保存并校验带盐 SHA-256 哈希值（`sha256$<salt>$<digest>`），绝不在前端暴露密码。

### 4.1 使用内置 CLI 生成密码哈希
在项目根目录运行内置的 `cli:token` 工具（将 `YourStrongPartyPasscode2027!` 替换为您自己的管理员密码）：
```bash
npm run cli:token -- hash-passcode "YourStrongPartyPasscode2027!"
```
终端将输出一行完整的带盐哈希字符串，例如：
```text
sha256$AbCdEf123456$9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08
```

### 4.2 将密码哈希注入 Cloudflare Worker Secrets
运行以下命令并将上一步生成的 `sha256$...` 完整字符串粘贴进去：
```bash
npx wrangler secret put ADMIN_PASSCODE_HASH
```
> **提示**：如果您后续想要修改管理员密码或立即吊销所有已登录的会话，只需重新运行上述两条命令更新 `ADMIN_PASSCODE_HASH` 即可。

---

## 05. 第四步：本地全栈预览与数据库迁移验证

在推送到线上生产环境前，您可以在本地完整模拟 Cloudflare Worker + D1 环境：

1. **初始化本地 D1 SQLite 数据库**：
   ```bash
   npm run db:migrate:local
   ```
2. **启动本地开发服务器**：
   - 方式一（极速热更新开发模式，内置内存 D1 适配器，默认测试密码 `PartyNest2027!`）：
     ```bash
     npm run dev
     ```
   - 方式二（使用 Wrangler 模拟真实 Worker + 本地持久化 D1）：
     ```bash
     npm run build
     npm run preview
     ```

---

## 06. 第五步：一键构建并部署至 Cloudflare 生产环境

确认所有质量门禁（Typecheck、ESLint、Vitest 单元测试、Playwright E2E 测试）全部通过后，执行以下两条命令即可完成生产构建与全球边缘部署：

```bash
# 1. 编译 TypeScript 类型检查并打包 React 前端静态资源至 dist/client
npm run build

# 2. 将静态资源、Worker API 路由与 Cron Triggers 一并发布至 Cloudflare
npx wrangler deploy
```

部署完成后，Wrangler 会输出您的线上访问地址（例如 `https://party-nest.<your-subdomain>.workers.dev`）：
- **管理员后台入口**：`https://party-nest.<your-subdomain>.workers.dev/admin`
- **受邀家长公开邀请页**：`https://party-nest.<your-subdomain>.workers.dev/invite/<publicToken>`（或短链 `/i/<publicToken>`）

---

## 07. 第六步：绑定自定义域名与日常运维

### 7.1 绑定自定义域名 (Custom Domain)
为了让印在纸质邀请卡上的二维码链接更简短美观（如 `https://party.yourdomain.com/i/<token>`）：
1. 进入 Cloudflare Dashboard -> **Workers & Pages** -> 选择 **party-nest**。
2. 点击 **Settings** -> **Domains & Routes** -> **Add** -> **Custom Domain**。
3. 输入您托管在 Cloudflare 下的子域名（如 `party.yourdomain.com`），Cloudflare 将自动为您配置 DNS 记录与免费 SSL 证书。

### 7.2 自动化定时清理任务 (Cron Triggers)
[wrangler.jsonc](./wrangler.jsonc) 已默认配置每日凌晨 `03:00 UTC` 自动触发定时清理任务（`"crons": ["0 3 * * *"]`）：
- 自动清理已过期或已注销的管理员 `admin_sessions` 会话记录与 `rate_limits` 限速计数。
- 自动查找已结束超过 **30 天** 的派对活动，并将 `rsvps` 表中的儿童姓名、家长姓名、电话与留言自动匿名化脱敏（仅保留统计数字），保护受邀儿童与家庭隐私。
- Host 也可以随时在后台通过 API 手动触发单个活动的个人数据脱敏清理。

### 7.3 备份与导出数据
- **CSV 名单导出**：在 Admin 后台进入任意活动详情页，点击 **Export CSV** 即可下载包含所有受邀儿童姓名、随行 Siblings 姓名、家长姓名、电话与留言的表格。
- **D1 数据库完整备份**：
  ```bash
  npx wrangler d1 export party-nest-db --remote --output=./backup-party-nest.sql
  ```

---

## 08. 常见问题排查 (Troubleshooting)

| 现象 | 原因分析 | 解决方案 |
| :--- | :--- | :--- |
| 登录 `/admin` 提示 `401 Invalid admin passcode` | `ADMIN_PASSCODE_HASH` Secret 未配置或哈希格式有误 | 运行 `npm run cli:token -- hash-passcode "您的密码"` 生成带 `sha256$` 前缀的字符串，再执行 `npx wrangler secret put ADMIN_PASSCODE_HASH`。 |
| 连续输错 5 次密码后提示 `429 Too many sign-in attempts` | 触发了 15 分钟 IP 防暴力破解保护 | 等待 15 分钟自动解锁，或通过 `npx wrangler d1 execute party-nest-db --remote --command "DELETE FROM rate_limits;"` 手动重置限速表。 |
| 家长扫码打开邀请页显示 `Invitation Link Unavailable` | 活动仍处于 `Draft`（草稿）或已 `Archived`（归档），或管理员点击了 `Regenerate Invitation Link` 使旧二维码失效 | 登录 `/admin` 进入该活动，确认活动状态已点击 **Publish Party** 切换为 `Published`，并核对最新二维码链接。 |
