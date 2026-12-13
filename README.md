# SmartHire Web

[![Node.js CI](https://github.com/khoazandev/smart-hire-web/actions/workflows/node.js.yml/badge.svg)](https://github.com/khoazandev/smart-hire-web/actions/workflows/node.js.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16.5-000000?logo=next.js&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)

Next.js frontend for **SmartHire** — an AI-assisted Applicant Tracking System (ATS) supporting candidate CV creation & AI review, employer Kanban hiring pipelines, virtual interviews, and real-time notifications.

- **Author / Maintainer:** Lê Văn Khoa ([@khoazandev](https://github.com/khoazandev)) — Frontend / Full-Stack Developer
- **Companion Backend:** [khoazandev/smart-hire-backend](https://github.com/khoazandev/smart-hire-backend) (Spring Boot REST API + STOMP WebSocket + MySQL)
- **Live Demo (Static / Mock Mode):** [khoazandev.github.io/smart-hire-web](https://khoazandev.github.io/smart-hire-web/) — hosted on GitHub Pages with the client-side mock interceptor ([mock-interceptor.ts](src/shared/lib/mock-interceptor.ts), no live backend required)

## Preview

<div align="center">
  <img src="public/screenshots/overview.webp" alt="SmartHire Web UI walkthrough" width="85%" />
</div>

<!-- TODO: add crisp static screenshots of the live Employer Kanban Board, CV Builder, and AI Interview screens -->

## Key Features

- **Candidate Workspace**
  - Interactive CV Builder with 11 customizable templates (`ModernTech`, `AestheticDeveloper`, `MinimalClean`, etc.) and client-side A4 PDF export (`html-to-image` + `jspdf`).
  - CV upload/versioning (`react-dropzone`), structured AI CV review & ATS scoring, profile management, and guided onboarding.
  - Public job search with filters, pagination, rule-based job recommendations, application tracking, and withdrawal.
- **Employer / HR Workspace**
  - Company profile management and job posting CRUD.
  - Drag-and-drop Kanban applicant pipeline (`applied` → `interview` → `hired` → `rejected`) with move history, undo support, and stage-update modal.
  - Applicant detail drawer with AI match score breakdown, hired-candidate onboarding tracker, and HR analytics dashboard (`recharts` funnel, pass-rate, and missing-skills widgets).
- **Interviews & Real-Time Updates**
  - Interview scheduling and room views, plus AI mock interview setup, Q&A chat, rubric evaluation, and summary reports.
  - Real-time in-app notification center powered by STOMP over SockJS (`/ws` → `/user/queue/notifications`).
- **Admin Portal & Offline Demo Mode**
  - Dedicated `/admin-login`, user management table, audit log viewer, and system settings.
  - Optional client-side Axios mock interceptor (`NEXT_PUBLIC_ENABLE_MOCK=true`) for running a static frontend preview without a live backend.

## Architecture

```mermaid
flowchart LR
    Browser["Browser Client"] --> Proxy["Next.js Proxy Guard (src/proxy.ts)"]
    Proxy --> AppRouter

    subgraph AppRouter["Next.js App Router (src/app)"]
        Main["(main): Landing, Public Jobs, Admin"]
        Auth["(auth) & /oauth: Login, Register, GitHub Callback"]
        Dash["(dashboard): Candidate, Employer/HR, CV, Interview"]
    end

    AppRouter --> Features["Domain Modules (src/features/*) + Zustand / Context"]
    Features --> HttpClient["Axios Client (src/shared/lib/api-client.ts)"]
    Features --> WsClient["STOMP/SockJS Client (src/shared/lib/websocket-client.ts)"]
    HttpClient -. "NEXT_PUBLIC_ENABLE_MOCK=true" .-> Mock["Mock Interceptor (mock-interceptor.ts)"]

    HttpClient --> Backend["smart-hire-backend REST API (/api/v1)"]
    WsClient --> BackendWs["smart-hire-backend WebSocket (/ws)"]
```

<details>
<summary>Directory structure</summary>

```text
smart-hire-web/
├── .github/workflows/       # Node.js CI (build + security tests) & GitHub Pages demo deploy
├── docs/                    # Project overview, requirements, and design system docs
├── public/                  # Static assets and walkthrough preview
├── src/
│   ├── proxy.ts             # Route-level session & role guard (candidate / hr / admin)
│   ├── app/
│   │   ├── (auth)/          # Login, admin-login, register, forgot/reset password
│   │   ├── (dashboard)/     # Protected candidate, employer, HR, CV, interview, onboarding routes
│   │   ├── (main)/          # Public landing, info pages, onboarding, and admin pages
│   │   ├── auth/ & oauth/   # OAuth callback & GitHub code-exchange handlers
│   │   └── cv-render/       # Dedicated CV & PDF render views
│   ├── features/            # 14 feature modules (admin, auth, cv, dashboard, employer,
│   │                        # hr-company, hr-jobs, interview, jobs, landing, notifications,
│   │                        # onboarding, profile, upload-cv)
│   ├── providers/           # Theme provider (next-themes)
│   └── shared/              # Shared UI primitives, Axios client, STOMP client, sanitizers, types
├── tests/
│   └── security.test.mjs    # Automated security regression tests (node --test)
├── Dockerfile               # 3-stage standalone Next.js production image (node:20-alpine)
└── docker-compose.yml       # Local full-stack compose (MySQL + backend + frontend)
```

</details>

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Framework & Language** | Next.js 16.5 (App Router, `output: "standalone"`), React 19, TypeScript 5 |
| **Styling & UI** | Tailwind CSS 4, Radix UI (`Dialog`, `Slot`), Framer Motion, Lucide, Heroicons, `next-themes` |
| **State & Forms** | Zustand 5, React Context, React Hook Form 7, Zod 4 |
| **Networking & Realtime** | Axios (custom interceptors), `@stomp/stompjs`, `sockjs-client` |
| **Visualization & Export** | Recharts 3, `@dnd-kit`, `html-to-image`, `html2canvas`, `jspdf`, `react-dropzone` |
| **Security & Quality** | DOMPurify, ESLint 9 (`eslint-config-next`), Node native test runner (`node --test`) |
| **DevOps** | Multi-stage Docker (`node:20-alpine`, non-root user), GitHub Actions |

## Engineering Highlights & Trade-offs

1. **Hardened GitHub OAuth code exchange & URL scrubbing** ([github-success/page.tsx](src/app/oauth/github-success/page.tsx), [auth-api.ts](src/features/auth/api/auth-api.ts)): Exchanges a one-time OAuth `code` via `POST /auth/oauth/exchange`, verifies CSRF `state` stored in `sessionStorage`, and immediately calls `window.history.replaceState` to remove credentials from browser history. A legacy token-parameter fallback is retained only for backward compatibility during backend transitions.
2. **Tab-scoped access tokens & short-lived routing cookie** ([token-storage.ts](src/features/auth/lib/token-storage.ts), [proxy.ts](src/proxy.ts)): Keeps JWT access tokens in memory and `sessionStorage` (automatically migrating any legacy `localStorage` access tokens out) while `src/proxy.ts` enforces role-based routing (`candidate`, `hr`, `admin`) via a non-secret 30-minute `SameSite=Lax; Secure` cookie. Refresh tokens remain in `localStorage` as a documented trade-off until the backend moves refresh tokens to `HttpOnly` cookies.
3. **Queued silent `401` token refresh** ([api-client.ts](src/shared/lib/api-client.ts)): Serializes concurrent `401` failures behind a single `/auth/refresh-token` request using an in-flight queue (`failedQueue`) and raw `axios.post` to avoid interceptor loops—preventing refresh storms and spurious logouts when multiple dashboard requests expire simultaneously.
4. **Defense-in-depth XSS & open-redirect protection** ([sanitize.ts](src/shared/utils/sanitize.ts), [api-client.ts](src/shared/lib/api-client.ts)): Wraps `DOMPurify` with an explicit tag/attribute allowlist and SSR HTML-escaping fallback; validates post-login redirects via `getSafeRedirectPath` (blocking protocol-relative, backslash, control-character, and `basePath` bypass payloads) and rejects non-HTTP(S) schemes in `toSafeHttpUrl` and `getImageUrl`.
5. **Least-privilege, SHA-pinned CI with automated security checks** ([.github/workflows/](.github/workflows/), [tests/security.test.mjs](tests/security.test.mjs)): Pins every GitHub Action to a full 40-character commit SHA, sets top-level `permissions: contents: read` (scoping `pages: write` and `id-token: write` strictly to the Pages deploy job), and verifies auth, redirect, cookie, and workflow invariants on every CI run.

## My Contributions

This repository is a team project paired with [smart-hire-backend](https://github.com/khoazandev/smart-hire-backend). On `main`, **Lê Văn Khoa ([@khoazandev](https://github.com/khoazandev))** authored **123 of 190 non-merge commits** (169 of 342 total commits including merges) across the following areas:

- **Auth, Security & Route Guards** (`src/features/auth`, `src/app/(auth)`, `src/app/oauth`, `src/proxy.ts`, `src/shared/utils/sanitize.ts`, `tests/security.test.mjs`): Auth context, role-based login/registration/password recovery, dedicated admin login, GitHub OAuth code-exchange flow, session cookie & token storage hardening, open-redirect/XSS sanitization, and the security test suite.
- **Core Networking & Shared Infrastructure** (`src/shared/lib/api-client.ts`, `src/shared/hooks/useFileUpload.ts`, `src/shared/lib/mock-interceptor.ts`, `src/shared/components`): Centralized Axios client with queued silent JWT refresh, unified `ApiError` handling, file-upload validation, design-system dark-mode consistency, and offline mock mode for static demos.
- **Employer Pipeline, HR Management & Onboarding** (`src/features/employer`, `src/features/hr-company`, `src/features/hr-jobs`, `src/features/onboarding`, `src/app/(dashboard)/employer`): Drag-and-drop Kanban pipeline board with undo/history, applicant detail drawer & AI score breakdown, stage-update modal, HR dashboard analytics widgets, company/job CRUD integration, and hired-candidate onboarding flows.
- **Candidate & Admin Modules** (`src/features/jobs`, `src/features/profile`, `src/features/cv`, `src/features/interview`, `src/features/notifications`, `src/features/admin`): Public job board & recommendations, application tracking/withdrawal, profile CRUD & avatar upload, CV builder refinements, interview setup/evaluation UI, in-app notification UI, and admin dashboard/user/audit/settings pages.
- **Docker & CI/CD** (`Dockerfile`, `docker-compose.yml`, `.github/workflows/`): Multi-stage standalone Docker build, Compose orchestration, and SHA-pinned GitHub Actions workflows.

### Team Members

- [@khoazandev](https://github.com/khoazandev) (Lê Văn Khoa) — Auth/security, core API layer, employer Kanban & analytics, candidate/admin modules, Docker & CI
- [@ttadev24](https://github.com/ttadev24) (Trần Tuấn Anh) — CV Builder templates & editor, onboarding/applicant integration, build fixes
- Trần Văn Bắc — Real-time STOMP WebSocket updates, HR jobs & reporting API integration, auth feedback UX
- [@TanDatVK](https://github.com/TanDatVK) (Trần Tấn Đạt) — CV upload/versioning/export & builder API integration, interview scheduling & profile integration
- Nguyen Huu Ngu Binh — AI CV parsing/review/matching & virtual interview modules, notification API integration, DTO refactoring
- Huynh Lam Phat — Initial Docker & Railway setup

## Local Development

### Prerequisites

- Node.js 20+ (CI runs on Node 22.x) and npm
- Running instance of [smart-hire-backend](https://github.com/khoazandev/smart-hire-backend) (or set `NEXT_PUBLIC_ENABLE_MOCK=true` for offline mock data)

### Environment Variables

Create a `.env.local` file in the project root:

| Variable | Required | Description | Example |
| :--- | :---: | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Yes | Base URL of the Spring Boot REST API (also used to derive the `/ws` WebSocket origin) | `http://localhost:8080/api/v1` |
| `NEXT_PUBLIC_GITHUB_CLIENT_ID` | Optional | GitHub OAuth App client ID for GitHub Sign-In | `<your-github-client-id>` |
| `NEXT_PUBLIC_ENABLE_MOCK` | Optional | Set to `"true"` to intercept Axios calls with built-in mock data and disable WebSockets | `false` |
| `NEXT_TELEMETRY_DISABLED` | Optional | Set to `1` to disable Next.js telemetry | `1` |

### Run Locally

```bash
git clone https://github.com/khoazandev/smart-hire-web.git
cd smart-hire-web
npm ci
npm run dev
```

Because `next.config.ts` sets `basePath: "/smart-hire-web"`, open **http://localhost:3000/smart-hire-web** in your browser.

### Production Build & Docker

```bash
# Production build & start (Node)
npm run build
npm run start

# Standalone frontend container
docker build \
  --build-arg NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1 \
  -t smart-hire-web .
docker run -p 3000:3000 smart-hire-web
```

`docker-compose.yml` also supports spinning up MySQL, the backend (expected at `../smarthire-app-backend`), and this frontend together when `DB_PASSWORD` and `JWT_SECRET` are provided in `.env`:

```bash
docker compose up -d --build
```

## Testing & Code Quality

```bash
# Run automated security regression tests (Node native test runner)
npm test

# Run ESLint across src/**/*.{ts,tsx}
npm run lint

# Verify TypeScript compilation and production Next.js build
npm run build
```

GitHub Actions ([node.js.yml](.github/workflows/node.js.yml)) runs `npm ci`, `npm run build --if-present`, and `npm test` on Node 22.x for every push and pull request targeting `main`.
