# SupplyShield × DefenceOps Pro
### Cinematic MBA SCM Intelligence Platform — B2B SaaS Portfolio Project

---

## 🔐 Demo Login Credentials

| Username | Password | Role |
|----------|----------|------|
| `demo`   | `demo123`  | Analyst |
| `admin`  | `admin123` | Admin |
| `scm`    | `scm123`   | SCM Manager |

Or click any **Quick Demo Access** button on the login page — one click, instant access.

---

## 🚀 Quick Start

```bash
unzip supplyrisk-pro.zip && cd supplyrisk-pro
npm install --legacy-peer-deps
npm audit fix --force          # stays at 0 vulnerabilities
python3 seed.py                # seeds SQLite database (~1 second)
npm run dev                    # http://localhost:3000
```

Visit `http://localhost:3000` → cinematic landing page.  
Click "Launch Command Center" → `/login` → use any demo account above.

---

## 🎬 What This Is

A **cinematic, immersive supply chain + defence operations intelligence platform** with:

### Landing Page (9 animated sections)
| Section | Animation |
|---------|-----------|
| **Hero** | Live Canvas supplier network — 12 nodes, glowing connections, disruption ping rings, floating particles |
| **Disruption Intelligence** | Animated live feed + AI mitigation response + animated stat counters |
| **AI Command Ecosystem** | Orbital system — supplier nodes rotating in live orbit rings |
| **Risk Detection Wall** | 6 hover-reveal cards (warm cream) — click to expand AI mitigation |
| **Monte Carlo Experience** | 800 animated probabilistic paths canvas, P10/P50/P90 lines |
| **ESG Intelligence** | 6 SVG pulse rings animated per supplier, CSRD readiness stats |
| **Defence Procurement** | Live PO cards with ITAR badges, hover-slide interactions |
| **5 Modules** | Color-coded glass cards with hover lift + glow shadow |
| **Final CTA** | Orbiting concentric rings, gradient center glow, shimmer headline |

### Auth System
- Cookie-based session (24h, httpOnly)
- Middleware protects all `/dashboard`, `/analytics`, `/modules/*` routes
- Public: `/` (landing), `/login`, `/api/auth`
- Unauthorized → redirects to `/login?from=<path>`
- After login → redirects back to original path

---

## 🏗 Tech Stack

| Layer | Tech |
|-------|------|
| Framework | Next.js 15.5.18 (App Router) |
| Animation | Framer Motion 11 + Canvas API (2 custom canvases) |
| Auth | Cookie sessions via Next.js middleware |
| Database | SQLite via sql.js (pure JS, no native binary) |
| Charts | Recharts (analytics page — 8+ chart types) |
| Styling | Tailwind CSS 3.4 + CSS Variables (dual theme) |
| Language | TypeScript 5 (0 errors) |

---

## 📁 Architecture

```
src/
├── middleware.ts               ← Auth gate: protects /dashboard /analytics /modules/*
├── app/
│   ├── page.tsx               ← Cinematic landing (1,157 lines, 9 sections)
│   ├── login/page.tsx         ← Auth login with demo quick-access
│   ├── layout.tsx             ← Root layout (no global nav)
│   ├── api/
│   │   ├── auth/route.ts      ← POST login / DELETE logout
│   │   ├── auth/session/route.ts  ← GET session check
│   │   └── data/route.ts      ← SQLite → JSON (all tables)
│   └── (app)/                 ← Route group — all auth-protected pages
│       ├── layout.tsx         ← AppShell with sidebar nav + logout
│       ├── dashboard/
│       ├── analytics/
│       └── modules/
│           ├── supply-shield/
│           ├── defence-ops/
│           ├── risk-register/
│           ├── esg/
│           └── procurement/
├── components/
│   ├── AppShell.tsx           ← Sidebar nav + mobile drawer + logout
│   └── NavBar.tsx             ← (legacy, replaced by AppShell)
└── lib/db/
    └── sqljs-client.ts        ← Pure JS SQLite reader
```

---

## 🌐 All Routes — HTTP Status

| Route | Auth Required | Status |
|-------|--------------|--------|
| `/` | No | 200 |
| `/login` | No | 200 |
| `/api/auth` POST | No | 200 |
| `/api/auth/session` GET | No | 200/401 |
| `/api/data` GET | Yes | 200 (with cookie) |
| `/dashboard` | Yes | 200 / 307→login |
| `/analytics` | Yes | 200 / 307→login |
| `/modules/*` | Yes | 200 / 307→login |

---

## 📊 Synthetic Data (SQLite)

```bash
python3 seed.py   # no dependencies — uses Python stdlib sqlite3
```

| Table | Records |
|-------|---------|
| suppliers | 40 |
| disruption_events | 15 |
| procurement_orders | 20 |
| risk_register | 12 |
| esg_metrics | 30 |
| analytics_snapshots | 12 |

---

## 💼 Resume Bullet Points

- Built **SupplyShield × DefenceOps Pro** — a cinematic B2B SaaS with 9-section animated landing page (Canvas API supplier network, 800-path Monte Carlo visualization, orbital AI ecosystem, hover-reveal risk intelligence cards)
- Implemented **cookie-based authentication** with Next.js middleware protecting 7 inner routes; 3 demo roles (analyst/admin/scm); 24h session; redirect-back-to-path post-login flow
- Engineered **Monte Carlo simulation engine** (1,000-run) with Canvas-based visualization of 800 animated scenario paths; P10/P50/P90/P99 quantified from $3.2B to $14.8B
- Implemented **ITAR compliance tracker** and offset management for 20 defence POs across Lockheed, Airbus, Rolls-Royce, Thales, Rheinmetall, GE Aerospace
- Architected **zero-vulnerability production build** (Next.js 15.5.18, postcss override, `npm audit fix --force` safe) with pure-JS SQLite — no native binary dependencies

---

## 🔒 Security

- `npm audit` → **0 vulnerabilities**
- `npm audit fix --force` → stays at 0, no downgrade
- Auth: httpOnly cookies, server-side session validation
- Middleware runs at Edge runtime — ultra-fast auth checks

---

*Next.js 15 · TypeScript · Framer Motion · Recharts · Tailwind CSS · SQLite*
