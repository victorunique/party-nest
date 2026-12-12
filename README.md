# Party Nest (v4.0 GA)

**Party Nest** is a full-stack, mobile-first kids' birthday party invitation and RSVP management web application built on **Cloudflare Workers (with Static Assets)** and **Cloudflare D1**.

It enables a single host (Admin) to manage multiple birthday party events across years from one dashboard, generate print-ready vector SVG/PNG QR codes for physical invitation cards, and collect one-time RSVPs from invited parents (including multiple invited children's names and accompanying siblings' names) with automatic relative deadline locking and read-only mode protection.

---

## Table of Contents

1. [Baseline Documentation](#1-baseline-documentation)
2. [Project Background & Key Features](#2-project-background--key-features)
3. [Architecture Overview](#3-architecture-overview)
4. [Design Principles](#4-design-principles)
5. [Dependency Setup & Build Instructions](#5-dependency-setup--build-instructions)
6. [Standalone CLI & UI Sandbox Usage Examples](#6-standalone-cli--ui-sandbox-usage-examples)
7. [Testing & Quality Gauntlet Instructions](#7-testing--quality-gauntlet-instructions)
8. [Deployment Instructions](#8-deployment-instructions)

---

## 1. Baseline Documentation

- **[PRD.md](./PRD.md)** - Product Requirements Document (v4.0 GA Consolidated Edition)
- **[SYSTEM_ARCHITECTURE.md](./SYSTEM_ARCHITECTURE.md)** - Detailed System Architecture, C4 Topology, D1 Schema & API Contracts
- **[UI_UX_DESIGN.md](./UI_UX_DESIGN.md)** - Detailed UI/UX Specification, Boys/Girls Theme Tokens, Wireframes & 7-Viewport Checklist
- **[DEPLOYMENT.md](./DEPLOYMENT.md)** - Step-by-Step Cloudflare Workers & D1 Deployment Guide

---

## 2. Project Background & Key Features

Organising a child's birthday party often involves handing out printed A6 invitation cards and then spending days tracking replies, sibling requests, and drop-off/collection questions over WhatsApp. **Party Nest** streamlines this entire lifecycle while running within Cloudflare's Free Plan limits:

- **Single Admin + Multi-Event D1 Isolation**: Protected by a salted SHA-256 Passcode and `HttpOnly` session cookies. Every birthday party gets its own internal UUID and a cryptographically random 128-bit+ `public_token`.
- **Boys & Girls Visual Presets + 10 Illustrated Artworks + Custom Image Upload**:
  - **Custom Upload (First Slot)**: Upload your own party header image in **PNG, JPG, WebP, or SVG** format (recommended `1200×675px`, 16:9 aspect ratio, max **5 MB**), with client-side smart compression and SVG XSS sanitization.
  - **Boys Style (`#175CD3`)**: *Dino Adventure*, *Grand Prix Racing*, *Sky Aviation*, *Super Hero*, *Building Blocks*.
  - **Girls Style (`#E86BA4` / `#C83E7B`)**: *Dolls & Toys*, *Woodland Animals*, *Dreamy Rainbow*, *Blossom Garden*, *Magical Unicorn*.
- **Multi-Child & Multi-Sibling Name Collection**: Invited parents can dynamically add **1 or more invited children's first names** (e.g. twins) and **0 or more accompanying siblings' first names** according to the party's sibling policy (`Invited Children Only` or `Siblings Welcome`).
- **Interactive Confirmed Children Roll-Call**: On party day, hosts can tap any confirmed child's name pill in the Admin dashboard to cycle status (`Pending` -> `Checked In` -> `Collected` -> `Pending`) with color-coded badges, live headcount counters, parent name tooltips, D1 persistence across devices, and a two-step Reset button.
- **Simple One-Time Guest Submission + Full Host Editing**: Guests submit their RSVP in seconds without creating an account or managing edit tokens. If plans change, guests message the host via the on-page WhatsApp button, and the host can edit all fields of any RSVP directly in the Admin dashboard.
- **Relative RSVP Deadline Offset & Read-Only Mode**: Configure deadlines relative to Party Start Time (`0` = no automatic deadline, `180` = 3h before, `1440` = 1d before, `4320` = 3d before, or custom hours). Once closed, the QR code link automatically switches to **Read-Only Mode** so parents can still check Drop-off / Collection times, venue address, map links, and download the `.ics` calendar entry on party day.
- **Clean Private Invitation Experience**: The public invitation page (`/invite/:publicToken` and `/i/:publicToken`) carries no SaaS clutter and features a subtle responsive footer credit: **`Powered by Party Nest · Built by Victor`** on wide screens and **`Party Nest · Built by Victor`** on mobile.

---

## 3. Architecture Overview

```text
party-nest/
├── migrations/
│   ├── 0001_initial_schema.sql         # Cloudflare D1 SQLite schema (events, rsvps, admin_sessions, rate_limits)
│   ├── 0002_remove_sibling_approval.sql # Legacy sibling policy/status normalization
│   └── 0003_roll_call_statuses.sql     # Per-child party-day roll-call status persistence
├── src/
│   ├── shared/                         # Explicit TypeScript DTO contracts, theme constants, and en-GB copy
│   ├── core/                           # 100% Pure Functional Domain Core (zero I/O, mutation-tested)
│   │   ├── deadline/                   # Relative deadline offset & 4-tier lifecycle priority engine
│   │   ├── stats/                      # Multi-child & sibling roll-call aggregation engine
│   │   ├── roll-call/                  # Interactive attendance state machine, entry builder & validator
│   │   ├── validation/                 # Input sanitization & business rule validator
│   │   ├── calendar/                   # RFC 5545 iCalendar (.ics) generator
│   │   ├── csv/                        # Formula-injection-safe CSV exporter
│   │   └── crypto/                     # 128-bit CSPRNG token generator & constant-time hash verifier
│   ├── cli/                            # Standalone CLI runners for every backend/domain module
│   ├── worker/                         # Cloudflare Worker Imperative Shell (Router, D1 Repositories, Auth, Cron)
│   └── client/                         # React 19 + Tailwind CSS v4 SPA (Guest Invite, Admin Dashboard, UI Sandbox)
└── tests/
    ├── unit/                           # Domain unit tests
    ├── integration/                    # Worker API + D1 SQLite integration & React component tests
    └── e2e/                            # Playwright browser E2E tests across 7 viewports (320px - 1920px)
```

---

## 4. Design Principles

1. **Functional Core, Imperative Shell**: All business calculations (`deadline`, `stats`, `validation`, `calendar`, `csv`, `crypto`) are pure functions with explicit input/output contracts and zero side effects.
2. **Strict Simplicity & Zero-Warning Policy**: Every function in `src/` is kept at **≤ 30 lines** with cyclomatic complexity **< 10**, enforced automatically via ESLint and strict TypeScript (`noUncheckedIndexedAccess`, zero `any`).
3. **Privacy by Design**: Collects only children's first names and parent names; never collects sensitive medical/allergy databases online; automatically redacts personal data 30 days after the party via Cloudflare Cron Triggers.
4. **Atomic Concurrency Guard**: Enforces `max_children` capacity limits at the SQL level using atomic conditional `INSERT INTO rsvps ... SELECT ... WHERE` statements and client idempotency keys.

---

## 5. Dependency Setup & Build Instructions

### Environment Management
- **Node.js / TypeScript Stack**: Managed via `npm` (`package.json`).
- *(Note: If running any auxiliary Python automation scripts in this repository, always manage virtual environments via `uv venv` / `uv add` and execute via `uv run <command>`).*

### Install & Build
```bash
# 1. Install dependencies
npm install

# 2. Run strict TypeScript check and build production assets to dist/client
npm run build

# 3. Start local full-stack development server (with embedded D1 SQLite adapter)
npm run dev
```

---

## 6. Standalone CLI & UI Sandbox Usage Examples

Every domain module supports standalone manual invocation via CLI with `--help` parameter descriptions:

```bash
# 1. Deadline & Lifecycle Evaluation CLI
npm run cli:deadline -- --help
npm run cli:deadline -- --status published --start 2027-03-14T14:00:00.000Z --offset 1440 --now 2027-03-10T10:00:00.000Z

# 2. Multi-Child & Sibling RSVP Statistics CLI
npm run cli:stats -- --help
npm run cli:stats -- --expected 20

# 3. RFC 5545 iCalendar (.ics) Generator CLI
npm run cli:calendar -- --help
npm run cli:calendar -- --title "Leo's 6th Party" --child "Leo" --age 6 --venue "Jump Zone"

# 4. Security Token & Passcode Hash CLI
npm run cli:token -- --help
npm run cli:token -- generate-token
npm run cli:token -- hash-passcode "PartyNest2027!"

# 5. Confirmed Children Roll-Call CLI
npm run cli:roll-call -- --help
npm run cli:roll-call -- --next checked_in
```

### Frontend Isolated Manual Test UI (`/sandbox`)
Start `npm run dev` and open `http://localhost:5173/sandbox` in your browser to interactively test all **9 Boys/Girls SVG theme illustrations**, toggle between **Open** and **Read-Only** modes, and test the **multi-child / multi-sibling form** without needing a backend session.

---

## 7. Testing & Quality Gauntlet Instructions

```bash
# 1. Static Type Checking & ESLint (<= 30 lines/fn, complexity < 10, 0 warnings)
npm run typecheck
npm run lint

# 2. Unit & Integration Tests with V8 Coverage Gate (>= 90% lines/functions/statements, >= 85% branches)
npm run test:coverage

# 3. Mutation Testing via StrykerJS (>= 85% mutation score on src/core/**)
npm run test:mutation

# 4. End-to-End Browser Tests via Playwright (Full Host & Invitee journey + 7 viewports from 320px to 1920px)
npm run test:e2e
```

---

## 8. Deployment Instructions

For complete step-by-step instructions on creating the Cloudflare D1 database, configuring Turnstile and `ADMIN_PASSCODE_HASH` secrets, running remote D1 migrations, and deploying via `npx wrangler deploy`, see **[DEPLOYMENT.md](./DEPLOYMENT.md)**.
