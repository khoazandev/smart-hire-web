# SmartHire Web v2.0 — Đợt 1 Nền tảng: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Mỗi lượt chỉ làm ĐÚNG MỘT task được giao, rồi dừng để review.

**Goal:** Thay toàn bộ nền tảng giao diện (token, font, chuyển động, 22 component UI, khung app, thanh lệnh `⌘K`, màu cứng) sang phong cách Linear chàm tím mà không đổi logic, API hay props.

**Architecture:** Token CSS ngữ nghĩa trong `globals.css` đưa vào `@theme inline` của Tailwind 4; component UI làm lại tại chỗ, giữ export/props; thư mục `motion/` chứa hiệu ứng dùng chung tôn trọng giảm chuyển động; codemod Node thuần thay màu cứng (palette Tailwind và hex tùy ý) bằng token.

**Tech Stack:** Next.js 16 (Turbopack), React 19.3, TypeScript 5, Tailwind CSS 4, framer-motion 12, class-variance-authority, tailwind-merge, @radix-ui/react-dialog, @radix-ui/react-slot, next-themes, next/font, node:test.

**Spec:** `docs/superpowers/specs/2026-12-13-v2-foundation-design.md`

## Global Constraints

- Không thêm dependency mới vào `package.json`.
- Giữ nguyên tên export, props bắt buộc và hành vi của mọi component hiện có; chỉ thêm props tùy chọn.
- Không đổi logic nghiệp vụ, API, store, route.
- Màu nhấn `accent` = `#5E6AD2` ở cả sáng và tối; `accent-fg` = `#FFFFFF`.
- `ThemeProvider`: `attribute="class"`, `defaultTheme="system"`, `enableSystem`.
- Font Inter qua `next/font/google`, `subsets: ["latin", "vietnamese"]`.
- Mọi chuyển động tôn trọng `prefers-reduced-motion`.
- Tương phản WCAG: chữ chính/phụ và chữ trên accent ≥ 4.5:1; `accent` trên `surface` và `fg-subtle` ≥ 3:1.
- Không gọi `setState` đồng bộ trong `useEffect` (quy tắc `react-hooks` của `eslint-config-next` 16 báo lỗi).
- Sau mỗi task: `npm run lint` (0 lỗi), `npm test`, `npm run build` đều pass.
- Commit không có dòng `Co-Authored-By`. Không commit vào `main`, không push, không mở PR (Claude làm sau review).
- Nhánh làm việc: `v2/foundation`.

**Làm rõ so với spec:** đo thực tế có 3.921 class màu hex tùy ý (`bg-[#22C55E]`, `text-[#1C252E]`...) ngoài 3.635 class palette Tailwind. Codemod (Task 5) xử lý cả hai; mục tiêu giảm ≥ 80% tính trên tổng hai loại. Next 16 Turbopack không in "First Load JS", nên hiệu năng đo bằng tổng kích thước gzip của `.next/static/chunks/**/*.js` (script ở Task 1). Thanh lệnh được gắn vào layout `(dashboard)` và layout admin `(main)/admin`.

---

## File Structure

| File | Trách nhiệm |
|---|---|
| `src/app/globals.css` (sửa) | Token sáng/tối, `@theme inline`, alias biến cũ, keyframes, reduced-motion |
| `src/app/layout.tsx` (sửa) | Font Inter, ThemeProvider system, MotionProvider, nền `bg-canvas text-fg` |
| `src/providers/motion-provider.tsx` (tạo) | Client wrapper `MotionConfig reducedMotion="user"` |
| `scripts/measure-js.mjs` (tạo) | Đo tổng gzip JS sau build |
| `src/shared/components/motion/*` (tạo) | `tokens.ts`, `FadeIn`, `Stagger`, `PageTransition`, `SpotlightCard`, `AnimatedNumber`, `index.ts` |
| `src/shared/components/effects/AmbientBackground.tsx` (tạo) | Nền gradient tĩnh thay canvas |
| `src/shared/components/ui/*.tsx` (sửa, 22 file) | Restyle theo token, giữ props |
| `src/shared/components/states/*`, `feedback/*` (sửa) | Restyle theo token |
| `src/features/dashboard/config/nav-filter.ts` (tạo) | Hàm thuần lọc mục điều hướng theo role (không import gì) |
| `src/features/dashboard/config/nav.ts` (tạo) | Danh sách mục điều hướng dùng chung cho sidebar và thanh lệnh |
| `src/features/dashboard/components/DashboardSidebar.tsx`, `DashboardTopbar.tsx` (sửa) | Khung app mới |
| `src/shared/components/command/CommandPalette.tsx` (tạo) | Thanh lệnh `⌘K` |
| `src/shared/components/layout/Header.tsx`, `Footer.tsx` (sửa) | Restyle theo token |
| `scripts/codemod-colors.mjs` (tạo) | Codemod màu cứng; export hàm thuần để test |
| `scripts/codemod-colors.report.md` (tạo bởi script) | Các chỗ cần xem tay |
| `tests/v2-foundation.test.mjs` (tạo) | Tương phản, không màu cứng trong ui/, reduced-motion, lọc nav |
| `tests/codemod-colors.test.mjs` (tạo) | Test hàm thuần của codemod |

---

### Task 1: Token, font, root layout và đo hiệu năng

**Files:**
- Create: `scripts/measure-js.mjs`, `src/providers/motion-provider.tsx`, `tests/v2-foundation.test.mjs`
- Modify: `src/app/globals.css`, `src/app/layout.tsx`, `docs/superpowers/plans/2026-12-13-v2-foundation.md` (mục `## Số đo`)

**Interfaces:**
- Produces: class Tailwind `bg-canvas`, `bg-surface`, `bg-surface-raised`, `bg-surface-sunken`, `text-fg`, `text-fg-muted`, `text-fg-subtle`, `border-border`, `border-border-strong`, `bg-accent`, `bg-accent-hover`, `bg-accent-soft`, `text-accent`, `text-accent-fg`, `ring-accent`, `ring-offset-canvas`, `{bg,text,border}-{success,warning,danger,info}` và `-soft`; `rounded-{sm,md,lg}`; `shadow-{xs,md,lg}`; `font-sans`; CSS var `--elev-xs`, `--elev-md`, `--elev-lg`, `--highlight`, `--ease-out-expo`, `--dur-fast`, `--dur-base`, `--dur-slow`; component `MotionProvider`.

- [ ] **Step 1: Đo baseline trước khi sửa gì**

Tạo `scripts/measure-js.mjs`:

```js
// Sum gzip size of all JS chunks produced by `next build`.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const root = path.join(process.cwd(), ".next", "static", "chunks");

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : p.endsWith(".js") ? [p] : [];
  });
}

if (!fs.existsSync(root)) {
  console.error("Run `npm run build` first");
  process.exit(1);
}
const files = walk(root);
const gzip = files.reduce((sum, f) => sum + zlib.gzipSync(fs.readFileSync(f)).length, 0);
console.log(JSON.stringify({ files: files.length, gzipKB: +(gzip / 1024).toFixed(1) }));
```

Run: `npm run build && node scripts/measure-js.mjs`
Ghi kết quả vào cuối file plan này dưới mục `## Số đo` dạng `Baseline (main): gzipKB=...`.

- [ ] **Step 2: Viết test tương phản (fail trước)**

Tạo `tests/v2-foundation.test.mjs`:

```js
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const css = fs.readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

function block(selector) {
  const start = css.indexOf(`${selector} {`);
  assert.notEqual(start, -1, `missing ${selector} block`);
  return css.slice(start, css.indexOf("}", start));
}

function token(blockText, name) {
  const m = blockText.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})\\s*;`));
  assert.ok(m, `missing hex token --${name}`);
  return m[1];
}

function luminance(hex) {
  const c = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

function contrast(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

const PAIRS = [
  ["fg", "canvas", 4.5],
  ["fg", "surface", 4.5],
  ["fg-muted", "surface", 4.5],
  ["accent-fg", "accent", 4.5],
  ["accent", "surface", 3],
  ["fg-subtle", "surface", 3],
];

for (const [mode, selector] of [["light", ":root"], ["dark", ".dark"]]) {
  test(`contrast ${mode}`, () => {
    const b = block(selector);
    for (const [fg, bg, min] of PAIRS) {
      const ratio = contrast(token(b, fg), token(b, bg));
      assert.ok(ratio >= min, `${mode} ${fg}/${bg} = ${ratio.toFixed(2)} < ${min}`);
    }
  });
}
```

Run: `node --test tests/v2-foundation.test.mjs`
Expected: FAIL `missing hex token --canvas`.

- [ ] **Step 3: Viết token vào `globals.css`**

Giữ `@import "tailwindcss";`, `@plugin "tailwindcss-animate";`, `@custom-variant dark (&:where(.dark *));`. Thay hai khối `:root` và `.dark` cũ bằng (khối `:root {` và `.dark {` phải là khối đầu tiên với selector đó trong file, để test đọc đúng):

```css
:root {
  color-scheme: light;
  --canvas: #FBFBFC;
  --surface: #FFFFFF;
  --surface-raised: #FFFFFF;
  --surface-sunken: #F4F4F6;
  --fg: #0F1011;
  --fg-muted: #5C5F66;
  --fg-subtle: #8A8F98;
  --border: #E6E6E9;
  --border-strong: #D2D3D8;
  --accent: #5E6AD2;
  --accent-hover: #4F5BC4;
  --accent-soft: #EEF0FB;
  --accent-fg: #FFFFFF;
  --success: #16A34A;
  --success-soft: #E8F7EE;
  --warning: #D97706;
  --warning-soft: #FEF3E2;
  --danger: #DC2626;
  --danger-soft: #FDECEC;
  --info: #2563EB;
  --info-soft: #EAF1FE;
  --elev-xs: 0 1px 2px rgb(0 0 0 / 0.04);
  --elev-md: 0 4px 12px rgb(0 0 0 / 0.05);
  --elev-lg: 0 8px 24px rgb(0 0 0 / 0.06);
  --highlight: inset 0 1px 0 rgb(255 255 255 / 0.6);
}

.dark {
  color-scheme: dark;
  --canvas: #08090A;
  --surface: #101113;
  --surface-raised: #17181B;
  --surface-sunken: #0B0C0E;
  --fg: #F7F8F8;
  --fg-muted: #A1A4AB;
  --fg-subtle: #6B6F76;
  --border: rgb(255 255 255 / 0.07);
  --border-strong: rgb(255 255 255 / 0.12);
  --accent: #5E6AD2;
  --accent-hover: #6873D8;
  --accent-soft: rgb(94 106 210 / 0.16);
  --accent-fg: #FFFFFF;
  --success: #4ADE80;
  --success-soft: rgb(74 222 128 / 0.12);
  --warning: #FBBF24;
  --warning-soft: rgb(251 191 36 / 0.12);
  --danger: #F87171;
  --danger-soft: rgb(248 113 113 / 0.12);
  --info: #60A5FA;
  --info-soft: rgb(96 165 250 / 0.12);
  --elev-xs: 0 0 #0000;
  --elev-md: 0 0 #0000;
  --elev-lg: 0 8px 24px rgb(0 0 0 / 0.4);
  --highlight: inset 0 1px 0 rgb(255 255 255 / 0.04);
}

/* Legacy aliases: old variable names keep working */
:root, .dark {
  --background: var(--canvas);
  --foreground: var(--fg);
  --primary: var(--accent);
  --primary-light: var(--accent-hover);
  --primary-dark: var(--accent-hover);
  --primary-lighter: var(--accent-soft);
  --primary-darker: var(--accent-hover);
  --primary-foreground: var(--accent-fg);
  --secondary: var(--surface);
  --secondary-light: var(--surface-sunken);
  --secondary-dark: var(--border-strong);
  --secondary-foreground: var(--fg);
  --accent-light: var(--accent-soft);
  --accent-dark: var(--accent-hover);
  --success-light: var(--success-soft);
  --warning-light: var(--warning-soft);
  --error: var(--danger);
  --error-light: var(--danger-soft);
  --info-light: var(--info-soft);
  --card: var(--surface);
  --card-foreground: var(--fg);
  --muted: var(--surface-sunken);
  --muted-foreground: var(--fg-muted);
  --input: var(--surface-sunken);
  --ring: var(--accent);
  --glass-bg: var(--surface-raised);
  --glass-border: var(--border);
  --glass-shadow: var(--elev-lg);
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);
  --dur-fast: 120ms;
  --dur-base: 200ms;
  --dur-slow: 320ms;
}

@theme inline {
  --color-canvas: var(--canvas);
  --color-surface: var(--surface);
  --color-surface-raised: var(--surface-raised);
  --color-surface-sunken: var(--surface-sunken);
  --color-fg: var(--fg);
  --color-fg-muted: var(--fg-muted);
  --color-fg-subtle: var(--fg-subtle);
  --color-border: var(--border);
  --color-border-strong: var(--border-strong);
  --color-accent: var(--accent);
  --color-accent-hover: var(--accent-hover);
  --color-accent-soft: var(--accent-soft);
  --color-accent-fg: var(--accent-fg);
  --color-success: var(--success);
  --color-success-soft: var(--success-soft);
  --color-warning: var(--warning);
  --color-warning-soft: var(--warning-soft);
  --color-danger: var(--danger);
  --color-danger-soft: var(--danger-soft);
  --color-info: var(--info);
  --color-info-soft: var(--info-soft);
  --color-background: var(--canvas);
  --color-foreground: var(--fg);
  --color-primary: var(--accent);
  --color-primary-foreground: var(--accent-fg);
  --color-muted: var(--surface-sunken);
  --color-muted-foreground: var(--fg-muted);
  --color-card: var(--surface);
  --color-card-foreground: var(--fg);
  --color-ring: var(--accent);
  --color-input: var(--surface-sunken);
  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 12px;
  --radius-2xl: 16px;
  --shadow-xs: var(--elev-xs);
  --shadow-md: var(--elev-md);
  --shadow-lg: var(--elev-lg);
  --font-sans: var(--font-inter), ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-body: var(--font-sans);
  --font-heading: var(--font-sans);
  --font-mono: ui-monospace, SFMono-Regular, Menlo, monospace;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

Giữ phần còn lại của `globals.css` (base styles, utility, keyframes đang được dùng) nhưng đổi mọi hex cũ trong đó sang `var(--token)` tương ứng. Xóa mọi khai báo `@theme`/`--color-*`/`--radius*`/`--font-*` cũ trùng tên với khối mới để không bị khai báo hai lần. Tiêu đề `h1–h6`: `letter-spacing: -0.015em; font-weight: 600`. `body`: `font-size: 14px`; layout `(main)` đặt `text-base` cho trang công khai.

- [ ] **Step 4: Root layout và MotionProvider**

Tạo `src/providers/motion-provider.tsx`:

```tsx
"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";

export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
```

Thay toàn bộ `src/app/layout.tsx`:

```tsx
import { AuthProvider } from "@/features/auth/context/auth-context";
import { MotionProvider } from "@/providers/motion-provider";
import { ThemeProvider } from "@/providers/theme-provider";
import { MockInit } from "@/shared/components/mock-init";
import { ToastProvider } from "@/shared/components/ui/toast";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "vietnamese"], display: "swap", variable: "--font-inter" });

export const metadata: Metadata = {
  title: "SmartHire - AI Recruitment Platform",
  description: "Next-generation hiring platform powered by AI. Connect with top talent and find your dream job.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" className={inter.variable} suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="font-sans antialiased flex flex-col min-h-screen bg-canvas text-fg overflow-x-hidden"
      >
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <MotionProvider>
            <ToastProvider>
              <AuthProvider>
                <MockInit />
                <Suspense fallback={null}>{children}</Suspense>
              </AuthProvider>
            </ToastProvider>
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
```

- [ ] **Step 5: Chạy test và kiểm tra**

Run: `node --test tests/v2-foundation.test.mjs`
Expected: PASS cả `contrast light` và `contrast dark`. Nếu một cặp fail, chỉnh nhẹ hex của token đó (giữ tông), ghi giá trị mới vào mục `## Số đo`.

Run: `npm run lint && npm test && npm run build`
Expected: tất cả exit 0.

- [ ] **Step 6: Commit**

```bash
git add scripts/measure-js.mjs src/providers/motion-provider.tsx src/app/globals.css src/app/layout.tsx tests/v2-foundation.test.mjs docs/superpowers/plans/2026-12-13-v2-foundation.md
git commit -m "feat(ui): add v2 design tokens, Inter font and system theme"
```

---

### Task 2: Bộ hiệu ứng `motion/` và `AmbientBackground`

**Files:**
- Create: `src/shared/components/motion/tokens.ts`, `FadeIn.tsx`, `Stagger.tsx`, `PageTransition.tsx`, `SpotlightCard.tsx`, `AnimatedNumber.tsx`, `index.ts`
- Create: `src/shared/components/effects/AmbientBackground.tsx`
- Modify: `src/app/globals.css` (keyframes), `src/app/(dashboard)/layout.tsx`, `src/app/(main)/layout.tsx`
- Test: `tests/v2-foundation.test.mjs`

**Interfaces:**
- Consumes: CSS var `--ease-out-expo`, `--border`, `--accent-soft`, token màu từ Task 1.
- Produces:
  - `motion/tokens.ts`: `duration = { fast: 0.12, base: 0.2, slow: 0.32 }`, `easeOutExpo = [0.16, 1, 0.3, 1]`, `spring = { type: "spring", stiffness: 400, damping: 32 }`.
  - `FadeIn({ children, delay?: number, y?: number, className?: string, as?: "div" | "section" | "li" })`
  - `Stagger({ children, className?: string, gap?: number })`, `StaggerItem({ children, className?: string })`
  - `PageTransition({ children })`
  - `SpotlightCard({ children, className?: string })`, `setSpotlight(e: PointerEvent<HTMLElement>): void`, `spotlightClass: string`
  - `AnimatedNumber({ value: number, format?: (n: number) => string, className?: string })`
  - `AmbientBackground({ className?: string })`

- [ ] **Step 1: Thêm test reduced-motion (fail trước)**

Thêm vào cuối `tests/v2-foundation.test.mjs`:

```js
test("motion components handle reduced motion", () => {
  const dir = path.join(process.cwd(), "src/shared/components/motion");
  assert.ok(fs.existsSync(dir), "motion/ directory missing");
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".tsx"));
  assert.ok(files.length >= 5, "expected at least 5 motion components");
  for (const f of files) {
    const src = fs.readFileSync(path.join(dir, f), "utf8");
    assert.match(src, /useReducedMotion|prefers-reduced-motion/, `${f} ignores reduced motion`);
  }
});
```

Run: `node --test tests/v2-foundation.test.mjs`
Expected: FAIL `motion/ directory missing`.

- [ ] **Step 2: Viết component**

`src/shared/components/motion/tokens.ts`:

```ts
export const duration = { fast: 0.12, base: 0.2, slow: 0.32 } as const;
export const easeOutExpo = [0.16, 1, 0.3, 1] as const;
export const spring = { type: "spring", stiffness: 400, damping: 32 } as const;
```

`src/shared/components/motion/FadeIn.tsx`:

```tsx
"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { duration, easeOutExpo } from "./tokens";

type Props = { children: ReactNode; delay?: number; y?: number; className?: string; as?: "div" | "section" | "li" };

export function FadeIn({ children, delay = 0, y = 6, className, as = "div" }: Props) {
  const reduce = useReducedMotion();
  const Tag = motion[as];
  if (reduce) return <Tag className={className}>{children}</Tag>;
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: duration.slow, ease: easeOutExpo, delay }}
    >
      {children}
    </Tag>
  );
}
```

`src/shared/components/motion/Stagger.tsx`:

```tsx
"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { duration, easeOutExpo } from "./tokens";

export function Stagger({ children, className, gap = 0.04 }: { children: ReactNode; className?: string; gap?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : "hidden"}
      whileInView="show"
      viewport={{ once: true, margin: "-40px" }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: reduce ? 0 : gap } } }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      variants={
        reduce
          ? undefined
          : {
              hidden: { opacity: 0, y: 6 },
              show: { opacity: 1, y: 0, transition: { duration: duration.slow, ease: easeOutExpo } },
            }
      }
    >
      {children}
    </motion.div>
  );
}
```

`src/shared/components/motion/PageTransition.tsx`:

```tsx
"use client";

import { motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { duration, easeOutExpo } from "./tokens";

export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  if (reduce) return <>{children}</>;
  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: duration.base, ease: easeOutExpo }}
    >
      {children}
    </motion.div>
  );
}
```

`src/shared/components/motion/SpotlightCard.tsx`:

```tsx
"use client";

import { cn } from "@/shared/utils/cn";
import { useReducedMotion } from "framer-motion";
import type { PointerEvent, ReactNode } from "react";

export function setSpotlight(e: PointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
}

export const spotlightClass =
  "relative isolate overflow-hidden before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:opacity-0 before:transition-opacity before:duration-200 hover:before:opacity-100 before:bg-[radial-gradient(240px_circle_at_var(--x)_var(--y),var(--accent-soft),transparent_70%)]";

export function SpotlightCard({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div
      onPointerMove={reduce ? undefined : setSpotlight}
      className={cn("rounded-lg border border-border bg-surface", !reduce && spotlightClass, className)}
    >
      {children}
    </div>
  );
}
```

`src/shared/components/motion/AnimatedNumber.tsx`:

```tsx
"use client";

import { animate, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { duration, easeOutExpo } from "./tokens";

type Props = { value: number; format?: (n: number) => string; className?: string };

const defaultFormat = (n: number) => Math.round(n).toLocaleString("vi-VN");

export function AnimatedNumber({ value, format = defaultFormat, className }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (reduce || !inView) return;
    const controls = animate(0, value, { duration: duration.slow * 3, ease: easeOutExpo, onUpdate: setShown });
    return () => controls.stop();
  }, [inView, reduce, value]);

  return (
    <span ref={ref} className={className}>
      {format(reduce ? value : shown)}
    </span>
  );
}
```

`src/shared/components/motion/index.ts`:

```ts
export * from "./tokens";
export { AnimatedNumber } from "./AnimatedNumber";
export { FadeIn } from "./FadeIn";
export { PageTransition } from "./PageTransition";
export { SpotlightCard, setSpotlight, spotlightClass } from "./SpotlightCard";
export { Stagger, StaggerItem } from "./Stagger";
```

`src/shared/components/effects/AmbientBackground.tsx`:

```tsx
import { cn } from "@/shared/utils/cn";

export function AmbientBackground({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)}>
      <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
      <div className="absolute left-1/2 top-[-20%] h-[480px] w-[720px] -translate-x-1/2 rounded-full bg-accent/20 blur-[120px] motion-safe:animate-[ambient_18s_ease-in-out_infinite_alternate]" />
    </div>
  );
}
```

Thêm vào `globals.css`:

```css
@keyframes ambient {
  from { transform: translate(-50%, 0) scale(1); opacity: 0.7; }
  to { transform: translate(-46%, 4%) scale(1.08); opacity: 1; }
}
```

- [ ] **Step 3: Dùng PageTransition trong layout**

Trong `src/app/(dashboard)/layout.tsx` và `src/app/(main)/layout.tsx`, bọc phần `{children}` của vùng nội dung chính bằng `<PageTransition>{children}</PageTransition>` (import từ `@/shared/components/motion`). Nếu layout đang có `motion.div` chuyển trang tự viết quanh `{children}`, thay bằng `PageTransition`. Không đổi logic auth/redirect trong layout.

- [ ] **Step 4: Chạy test và kiểm tra**

Run: `node --test tests/v2-foundation.test.mjs`
Expected: PASS.

Run: `npm run lint && npm test && npm run build`
Expected: tất cả exit 0.

- [ ] **Step 5: Commit**

```bash
git add src/shared/components/motion src/shared/components/effects/AmbientBackground.tsx src/app/globals.css "src/app/(dashboard)/layout.tsx" "src/app/(main)/layout.tsx" tests/v2-foundation.test.mjs
git commit -m "feat(ui): add shared motion primitives and ambient background"
```

---

### Task 3: Làm lại 22 component UI và states/feedback

**Files:**
- Modify: toàn bộ `src/shared/components/ui/*.tsx` (22 file), `src/shared/components/states/*.tsx`, `src/shared/components/feedback/*.tsx`, `src/app/globals.css` (keyframe `shimmer`)
- Test: `tests/v2-foundation.test.mjs`

**Interfaces:**
- Consumes: token Task 1; `setSpotlight`, `spotlightClass`, `duration`, `easeOutExpo` từ `@/shared/components/motion` (Task 2).
- Produces: cùng export và props như hiện tại. `ButtonProps.variant` giữ nguyên union `"primary" | "secondary" | "outline" | "ghost" | "glass" | "danger" | "link" | "cta" | "gradient" | "yellow"`. `CardProps` giữ `variant`, `interactive`, `hoverEffect`.

- [ ] **Step 1: Thêm test không còn màu cứng trong ui/ (fail trước)**

Thêm vào `tests/v2-foundation.test.mjs`:

```js
const HARDCODED = /\b(?:bg|text|border|ring|from|via|to|fill|stroke|shadow)-(?:\[#[0-9a-fA-F]{3,8}\]|(?:white|black)\b|(?:gray|slate|zinc|neutral|green|emerald)-\d{2,3})/;

test("shared ui components use tokens only", () => {
  const dir = path.join(process.cwd(), "src/shared/components/ui");
  const offenders = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".tsx"))) {
    fs.readFileSync(path.join(dir, f), "utf8").split("\n").forEach((line, i) => {
      if (HARDCODED.test(line)) offenders.push(`${f}:${i + 1}: ${line.trim()}`);
    });
  }
  assert.deepEqual(offenders, [], offenders.join("\n"));
});
```

Run: `node --test tests/v2-foundation.test.mjs`
Expected: FAIL liệt kê các dòng màu cứng trong `ui/`.

- [ ] **Step 2: Viết lại `button.tsx`**

Giữ nguyên `ButtonProps`, `forwardRef`, nhánh `asChild`. Thay khối `variants`, `sizes`, `baseStyles`:

```tsx
const variants = {
  primary: "bg-accent text-accent-fg shadow-[var(--highlight),var(--elev-xs)] hover:bg-accent-hover",
  cta: "bg-accent text-accent-fg shadow-[var(--highlight),var(--elev-xs)] hover:bg-accent-hover",
  gradient: "bg-[linear-gradient(180deg,var(--accent-hover),var(--accent))] text-accent-fg shadow-[var(--highlight),var(--elev-xs)] hover:brightness-110",
  secondary: "bg-surface text-fg border border-border-strong shadow-xs hover:bg-surface-sunken",
  outline: "bg-transparent text-fg border border-border-strong hover:bg-surface-sunken",
  ghost: "bg-transparent text-fg-muted hover:bg-surface-sunken hover:text-fg",
  glass: "bg-surface-raised/80 backdrop-blur-md text-fg border border-border hover:bg-surface-raised",
  danger: "bg-danger text-accent-fg hover:brightness-110",
  link: "bg-transparent text-accent hover:text-accent-hover p-0 h-auto underline-offset-4 hover:underline",
  yellow: "bg-warning text-fg hover:brightness-110",
};

const sizes = {
  sm: "h-8 px-3 text-[13px] rounded-md gap-1.5",
  md: "h-9 px-4 text-sm rounded-md gap-2",
  lg: "h-11 px-5 text-[15px] rounded-lg gap-2",
  icon: "h-9 w-9 p-0 rounded-md",
};

const baseStyles = cn(
  "relative inline-flex items-center justify-center font-medium select-none whitespace-nowrap",
  "transition-[background-color,color,box-shadow,filter] duration-[var(--dur-fast)] ease-[var(--ease-out-expo)]",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
  "disabled:opacity-50 disabled:pointer-events-none cursor-pointer",
  variants[variant],
  sizes[size],
  className
);
```

Trong nhánh `motion.button`: bỏ `whileHover`, giữ `whileTap={{ scale: 0.98 }}`. Icon loading: `<Loader2 className="h-4 w-4 animate-spin" />`; bỏ `mr-2`/`ml-2` quanh icon (đã có `gap`).

- [ ] **Step 3: Viết lại `card.tsx`**

Giữ nguyên các export (`Card`, `CardContent`, `CardDescription`, `CardFooter`, `CardHeader`, `CardTitle`) và props. Trong `Card`:

```tsx
const variants = {
  default: "bg-surface border border-border shadow-xs",
  glass: "bg-surface-raised/80 backdrop-blur-md border border-border",
  bordered: "bg-transparent border border-border-strong",
  elevated: "bg-surface-raised border border-border shadow-[var(--highlight),var(--elev-lg)]",
  premium: "bg-surface border border-border shadow-xs hover:border-accent/40",
};

const baseClasses = cn("rounded-lg text-fg transition-colors duration-[var(--dur-base)]", variants[variant], className);

if (interactive || hoverEffect) {
  return (
    <div
      ref={ref}
      onPointerMove={setSpotlight}
      className={cn(baseClasses, spotlightClass, "hover:border-border-strong")}
      {...props}
    />
  );
}

return <div ref={ref} className={baseClasses} {...props} />;
```

`CardTitle`: `"text-base font-semibold leading-tight tracking-tight text-fg"`. `CardDescription`: `"text-sm text-fg-muted"`. `CardHeader`: `"flex flex-col space-y-1.5 p-5"`. `CardContent`: `"p-5 pt-0"`. `CardFooter`: `"flex items-center p-5 pt-0"`. Bỏ import `motion`/`HTMLMotionProps`; import `setSpotlight`, `spotlightClass` từ `@/shared/components/motion`.

- [ ] **Step 4: Restyle các component còn lại theo bảng token**

Áp dụng cho mọi class màu trong các file `ui/` còn lại, `states/`, `feedback/`. Giữ nguyên props, logic, aria.

| Màu cũ (sáng / `dark:`) | Token |
|---|---|
| `bg-white`, `dark:bg-[#1C252E]`, `dark:bg-slate-800`, `dark:bg-gray-800` | `bg-surface` |
| `bg-[#F9FAFB]`, `bg-gray-50`, `bg-gray-100`, `dark:bg-[#141A21]`, `dark:bg-gray-900` | `bg-surface-sunken` |
| nội dung popover/dropdown/menu/dialog | `bg-surface-raised` |
| `text-[#1C252E]`, `text-gray-900`, `dark:text-white` | `text-fg` |
| `text-[#637381]`, `dark:text-[#919EAB]`, `text-gray-500/600` | `text-fg-muted` |
| `text-[#919EAB]` ở chế độ sáng, `text-gray-400`, `text-[#C4CDD5]` | `text-fg-subtle` |
| `border-[#E5E7EB]`, `border-gray-200`, `dark:border-[#2D3748]`, `dark:border-gray-700` | `border-border` |
| `#22C55E`, `#4ADE80`, `#10B981`, `#16A34A` dùng làm thương hiệu | `accent` / `accent-hover` / `accent-soft` |
| xanh lá mang nghĩa thành công | `success` / `success-soft` |
| `#FFAB00` | `warning` / `warning-soft` |
| `#FF5630`, `red-*` | `danger` / `danger-soft` |
| `#00B8D9`, `blue-*` | `info` / `info-soft` |
| `text-white` trên nền màu | `text-accent-fg` |
| `focus:ring-[#22c55e]` | `focus-visible:ring-2 focus-visible:ring-accent` |

Hướng dẫn riêng:
- `input.tsx`, `custom-select.tsx`, `date-picker.tsx`: `h-9 rounded-md bg-surface-sunken border border-border-strong text-fg placeholder:text-fg-subtle focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/30`; lỗi: `border-danger focus-visible:ring-danger/30`, chữ lỗi `text-[13px] text-danger`; giữ `useId`/`htmlFor`/`aria-invalid`/`aria-describedby`. Dropdown: `bg-surface-raised border border-border rounded-lg shadow-lg`.
- `dialog.tsx`, `confirm-dialog.tsx`, `modal-overlay.tsx`: overlay `bg-[rgb(0_0_0/0.4)] backdrop-blur-sm`; content `bg-surface-raised border border-border rounded-lg shadow-lg`; vào: `opacity 0→1`, `scale 0.96→1` trong `duration.base` với `easeOutExpo` (framer-motion `AnimatePresence` nếu file đã dùng motion; nếu dùng Radix thì `data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95` của `tailwindcss-animate`).
- `tabs.tsx`: tab đang chọn `text-fg`, còn lại `text-fg-muted hover:text-fg`; gạch chân `<motion.span layoutId="tab-underline" className="absolute inset-x-0 -bottom-px h-0.5 bg-accent" />`.
- `toast.tsx`: `bg-surface-raised border border-border rounded-lg shadow-lg`; icon theo loại `text-success`/`text-warning`/`text-danger`/`text-info`; container `role="status" aria-live="polite"`; vào bằng `x: 16 → 0`, `opacity 0 → 1`.
- `badge.tsx`, `status-badge.tsx`: `inline-flex items-center gap-1.5 rounded-full px-2 h-5 text-xs font-medium`; mỗi tông `bg-{tone}-soft text-{tone}` kèm chấm `size-1.5 rounded-full bg-{tone}`; HIRED/APPROVED/SUCCESS/COMPLETED → `success`, PENDING/REVIEW/SCREENING → `warning`, REJECTED/FAILED/CANCELLED → `danger`, INTERVIEW/INFO → `info`, mặc định/NEW/APPLIED → `accent`. Viết class đầy đủ (không ghép chuỗi động như `bg-${tone}-soft`) để Tailwind quét được.
- `skeleton.tsx`: `rounded-md bg-surface-sunken relative overflow-hidden after:absolute after:inset-0 after:-translate-x-full after:bg-[linear-gradient(90deg,transparent,var(--surface-raised),transparent)] motion-safe:after:animate-[shimmer_1.4s_infinite]`; thêm vào `globals.css`: `@keyframes shimmer { to { transform: translateX(100%); } }`.
- Các component còn lại: chỉ thay màu theo bảng.

- [ ] **Step 5: Chạy test và kiểm tra**

Run: `node --test tests/v2-foundation.test.mjs`
Expected: PASS, kể cả `shared ui components use tokens only`.

Run: `npm run lint && npm test && npm run build`
Expected: tất cả exit 0.

- [ ] **Step 6: Commit**

```bash
git add src/shared/components/ui src/shared/components/states src/shared/components/feedback src/app/globals.css tests/v2-foundation.test.mjs
git commit -m "feat(ui): restyle shared components with v2 tokens"
```

---

### Task 4: Khung app — điều hướng dùng chung, Sidebar, Topbar, thanh lệnh `⌘K`, Header/Footer

**Files:**
- Create: `src/features/dashboard/config/nav-filter.ts`, `src/features/dashboard/config/nav.ts`, `src/features/dashboard/hooks/use-sidebar-collapsed.ts`, `src/shared/components/command/CommandPalette.tsx`
- Modify: `src/features/dashboard/components/DashboardSidebar.tsx`, `src/features/dashboard/components/DashboardTopbar.tsx`, `src/shared/components/layout/Header.tsx`, `src/shared/components/layout/Footer.tsx`, `src/app/(dashboard)/layout.tsx`, `src/app/(main)/admin/layout.tsx`, `package.json` (chỉ script `test`)
- Test: `tests/v2-foundation.test.mjs`

**Interfaces:**
- Consumes: token, `Button`, Radix Dialog; `useAuth()` từ `@/features/auth/hooks/use-auth` (trả `{ user, logout }`, `user.role` là `"candidate" | "hr" | "admin"` hoa hoặc thường); `useTheme()` từ `next-themes`.
- Produces:
  - `nav-filter.ts`: `export type NavRole = "candidate" | "hr" | "admin"`; `export function normalizeRole(role: string | null | undefined): NavRole | null`; `export function filterNavByRole<T extends { roles: readonly NavRole[] }>(items: readonly T[], role: string | null | undefined): T[]`.
  - `nav.ts`: `export interface NavItem { label: string; href: string; icon: LucideIcon; group: "general" | "tools" | "admin"; roles: readonly NavRole[] }`; `export const NAV_ITEMS: readonly NavItem[]`.
  - `CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void })`; `useCommandPaletteShortcut(setOpen: (v: boolean) => void): void`.
  - `DashboardTopbar` thêm prop tùy chọn `onOpenPalette?: () => void`.

- [ ] **Step 1: Bật type stripping cho test và viết test lọc nav (fail trước)**

Sửa script `test` trong `package.json`:

```json
"test": "node --experimental-strip-types --test \"tests/*.test.mjs\""
```

Thêm vào `tests/v2-foundation.test.mjs`:

```js
test("nav filter returns items for the user's role only", async () => {
  const { filterNavByRole, normalizeRole } = await import("../src/features/dashboard/config/nav-filter.ts");
  const items = [
    { href: "/dashboard", roles: ["candidate"] },
    { href: "/employer/dashboard", roles: ["hr"] },
    { href: "/admin/users", roles: ["admin"] },
    { href: "/notifications", roles: ["candidate", "hr", "admin"] },
  ];
  assert.equal(normalizeRole("HR"), "hr");
  assert.equal(normalizeRole("EMPLOYER"), "hr");
  assert.equal(normalizeRole(undefined), null);
  assert.deepEqual(filterNavByRole(items, "CANDIDATE").map((i) => i.href), ["/dashboard", "/notifications"]);
  assert.deepEqual(filterNavByRole(items, "hr").map((i) => i.href), ["/employer/dashboard", "/notifications"]);
  assert.deepEqual(filterNavByRole(items, "admin").map((i) => i.href), ["/admin/users", "/notifications"]);
  assert.deepEqual(filterNavByRole(items, null), []);
});
```

Run: `npm test`
Expected: FAIL `Cannot find module .../nav-filter.ts`.

- [ ] **Step 2: Viết `nav-filter.ts` (không import gì)**

```ts
export type NavRole = "candidate" | "hr" | "admin";

export function normalizeRole(role: string | null | undefined): NavRole | null {
  if (!role) return null;
  const r = role.toLowerCase();
  if (r === "candidate") return "candidate";
  if (r === "hr" || r === "employer") return "hr";
  if (r === "admin") return "admin";
  return null;
}

export function filterNavByRole<T extends { roles: readonly NavRole[] }>(
  items: readonly T[],
  role: string | null | undefined,
): T[] {
  const r = normalizeRole(role);
  return r ? items.filter((i) => i.roles.includes(r)) : [];
}
```

Run: `npm test`
Expected: PASS.

- [ ] **Step 3: Viết `nav.ts`**

Label lấy đúng từ `DashboardSidebar.tsx` hiện tại (đọc file bằng UTF-8; không chép từ output terminal bị lỗi mã hóa):

```ts
import type { LucideIcon } from "lucide-react";
import {
  Bell, Briefcase, Building2, ClipboardList, Edit3, FileText, Kanban,
  LayoutDashboard, Rocket, ScanSearch, ScrollText, Settings, User, Users,
} from "lucide-react";
import type { NavRole } from "./nav-filter";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  group: "general" | "tools" | "admin";
  roles: readonly NavRole[];
}

export const NAV_ITEMS: readonly NavItem[] = [
  { label: "Tổng quan", href: "/dashboard", icon: LayoutDashboard, group: "general", roles: ["candidate"] },
  { label: "Hồ sơ cá nhân", href: "/profile", icon: User, group: "general", roles: ["candidate"] },
  { label: "Tìm việc", href: "/jobs", icon: Briefcase, group: "tools", roles: ["candidate"] },
  { label: "Đơn ứng tuyển", href: "/applications", icon: ClipboardList, group: "tools", roles: ["candidate"] },
  { label: "Hồ sơ trúng tuyển", href: "/onboarding", icon: Rocket, group: "tools", roles: ["candidate"] },
  { label: "Hồ sơ CV", href: "/cv-files", icon: FileText, group: "tools", roles: ["candidate"] },
  { label: "Xây dựng CV", href: "/cv-builder", icon: Edit3, group: "tools", roles: ["candidate"] },
  { label: "Đánh giá CV", href: "/cv-analysis", icon: ScanSearch, group: "tools", roles: ["candidate"] },
  { label: "Tổng quan", href: "/employer/dashboard", icon: LayoutDashboard, group: "general", roles: ["hr"] },
  { label: "Hồ sơ công ty", href: "/company-profile", icon: Building2, group: "general", roles: ["hr"] },
  { label: "Đăng tin tuyển dụng", href: "/hr/jobs", icon: Briefcase, group: "tools", roles: ["hr"] },
  { label: "Pipeline ứng viên", href: "/employer/pipeline", icon: Kanban, group: "tools", roles: ["hr"] },
  { label: "Danh sách ứng viên", href: "/employer/candidates", icon: Users, group: "tools", roles: ["hr"] },
  { label: "Hồ sơ trúng tuyển", href: "/employer/hired-onboarding", icon: ClipboardList, group: "tools", roles: ["hr"] },
  { label: "Thông báo", href: "/notifications", icon: Bell, group: "general", roles: ["candidate", "hr", "admin"] },
  { label: "Tổng quan quản trị", href: "/admin/dashboard", icon: LayoutDashboard, group: "admin", roles: ["admin"] },
  { label: "Người dùng", href: "/admin/users", icon: Users, group: "admin", roles: ["admin"] },
  { label: "Nhật ký hệ thống", href: "/admin/audit-log", icon: ScrollText, group: "admin", roles: ["admin"] },
  { label: "Cài đặt", href: "/admin/settings", icon: Settings, group: "admin", roles: ["admin"] },
];
```

- [ ] **Step 4: Viết lại `DashboardSidebar.tsx`**

Giữ nguyên props `{ collapsed, onToggle }` và export. Xóa các mảng `NAV_*` cục bộ; lấy mục bằng `filterNavByRole(NAV_ITEMS, user?.role)` rồi nhóm theo `group` (thứ tự `general`, `tools`, `admin`). Giữ nguyên logic `mounted`/role hiện có để tránh lệch hydration. Style:
- Khung: `h-full flex flex-col bg-canvas border-r border-border`, rộng `w-60` (mở) / `w-14` (thu gọn), `transition-[width] duration-[var(--dur-base)] ease-[var(--ease-out-expo)]`.
- Tiêu đề nhóm: `px-3 pt-4 pb-1 text-[11px] font-medium uppercase tracking-wide text-fg-subtle`, ẩn khi thu gọn.
- Mục: `group relative flex items-center gap-2.5 h-8 rounded-md px-2.5 text-[13px] font-medium text-fg-muted hover:bg-surface-sunken hover:text-fg`; đang chọn thêm `bg-accent-soft text-fg` và icon `text-accent`; icon `size-4`; thu gọn: `justify-center px-0`, có `title={item.label}` và `aria-label={item.label}`.
- Bỏ thanh chỉ báo `layoutId="activeIndicator"` và khối icon nền xanh.
- Trạng thái thu gọn lưu trong `localStorage` qua hook mới `src/features/dashboard/hooks/use-sidebar-collapsed.ts` (dùng `useSyncExternalStore`, không `setState` trong effect, server snapshot `false` để không lệch hydration):

```ts
"use client";

import { useCallback, useSyncExternalStore } from "react";

const KEY = "smarthire.sidebar.collapsed";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useSidebarCollapsed(): [boolean, (v: boolean) => void] {
  const collapsed = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY) === "1", () => false);
  const setCollapsed = useCallback((v: boolean) => {
    localStorage.setItem(KEY, v ? "1" : "0");
    listeners.forEach((l) => l());
  }, []);
  return [collapsed, setCollapsed];
}
```

  Trong `src/app/(dashboard)/layout.tsx` thay state `collapsed` hiện có bằng `const [collapsed, setCollapsed] = useSidebarCollapsed();` và `onToggle={() => setCollapsed(!collapsed)}`.
- Mobile (`< lg`): sidebar render trong Radix `Dialog` dạng ngăn kéo bên trái (`DialogContent` cố định `left-0 top-0 h-full w-64 bg-canvas border-r border-border`), mở bằng nút menu ở Topbar; state `mobileOpen` giữ ở layout.

- [ ] **Step 5: Viết `CommandPalette.tsx`**

```tsx
"use client";

import { useAuth } from "@/features/auth/hooks/use-auth";
import { NAV_ITEMS } from "@/features/dashboard/config/nav";
import { filterNavByRole } from "@/features/dashboard/config/nav-filter";
import { cn } from "@/shared/utils/cn";
import * as Dialog from "@radix-ui/react-dialog";
import { LogOut, Moon, Search } from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import type { ComponentType } from "react";
import { useEffect, useId, useMemo, useState } from "react";

type Command = { id: string; label: string; icon: ComponentType<{ className?: string }>; run: () => void };

export function useCommandPaletteShortcut(setOpen: (v: boolean) => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);
}

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { user, logout } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const commands = useMemo<Command[]>(() => {
    const nav = filterNavByRole(NAV_ITEMS, user?.role).map((i) => ({
      id: i.href,
      label: i.label,
      icon: i.icon,
      run: () => router.push(i.href),
    }));
    return [
      ...nav,
      { id: "theme", label: "Đổi giao diện sáng/tối", icon: Moon, run: () => setTheme(resolvedTheme === "dark" ? "light" : "dark") },
      { id: "logout", label: "Đăng xuất", icon: LogOut, run: () => logout() },
    ];
  }, [user?.role, router, resolvedTheme, setTheme, logout]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? commands.filter((c) => c.label.toLowerCase().includes(q)) : commands;
  }, [commands, query]);

  const handleOpenChange = (v: boolean) => {
    if (!v) {
      setQuery("");
      setActive(0);
    }
    onOpenChange(v);
  };

  const select = (c: Command | undefined) => {
    if (!c) return;
    handleOpenChange(false);
    c.run();
  };

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[rgb(0_0_0/0.4)] backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-[18vh] z-50 w-[min(560px,92vw)] -translate-x-1/2 overflow-hidden rounded-lg border border-border bg-surface-raised shadow-lg data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <Dialog.Title className="sr-only">Thanh lệnh</Dialog.Title>
          <div className="flex items-center gap-2 border-b border-border px-3">
            <Search className="size-4 text-fg-subtle" aria-hidden />
            <input
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActive((a) => Math.min(a + 1, results.length - 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActive((a) => Math.max(a - 1, 0));
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  select(results[active]);
                }
              }}
              placeholder="Tìm trang hoặc thao tác..."
              aria-label="Tìm trang hoặc thao tác"
              role="combobox"
              aria-expanded
              aria-controls={listId}
              aria-activedescendant={results[active] ? `${listId}-${results[active].id}` : undefined}
              className="h-11 flex-1 bg-transparent text-sm text-fg placeholder:text-fg-subtle outline-none"
            />
          </div>
          <ul id={listId} role="listbox" className="max-h-80 overflow-y-auto p-1.5">
            {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-fg-muted">Không có kết quả</li>}
            {results.map((c, i) => (
              <li
                key={c.id}
                id={`${listId}-${c.id}`}
                role="option"
                aria-selected={i === active}
                onMouseMove={() => setActive(i)}
                onClick={() => select(c)}
                className={cn(
                  "flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-[13px] text-fg-muted",
                  i === active && "bg-surface-sunken text-fg",
                )}
              >
                <c.icon className="size-4" />
                {c.label}
              </li>
            ))}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
```

- [ ] **Step 6: Viết lại `DashboardTopbar.tsx` và gắn thanh lệnh**

Giữ nguyên props hiện có và export; thêm prop tùy chọn `onOpenPalette?: () => void` và `onOpenMobileNav?: () => void`. Bố cục `sticky top-0 z-30 h-12 flex items-center gap-2 border-b border-border bg-canvas/80 backdrop-blur px-4`:
- Trái: nút menu chỉ hiện `< lg` (`aria-label="Mở menu"`, gọi `onOpenMobileNav`), breadcrumb từ `usePathname()`: tách segment; segment nào khớp `href` trong `NAV_ITEMS` thì dùng `label`, còn lại hiện nguyên văn; `text-[13px] text-fg-muted`, segment cuối `text-fg`, ngăn cách bằng `/` màu `text-fg-subtle`.
- Phải: nút tìm kiếm `hidden md:flex h-8 w-56 items-center gap-2 rounded-md border border-border bg-surface-sunken px-2.5 text-[13px] text-fg-subtle` gồm icon `Search`, chữ "Tìm kiếm..." và `<kbd className="ml-auto rounded border border-border px-1 text-[11px]">⌘K</kbd>`, bấm gọi `onOpenPalette`; `NotificationBell` hiện có; `ThemeToggle`; menu tài khoản hiện có (giữ logic `logout`, chỉ restyle theo token).

Trong `src/app/(dashboard)/layout.tsx` và `src/app/(main)/admin/layout.tsx`:

```tsx
const [paletteOpen, setPaletteOpen] = useState(false);
useCommandPaletteShortcut(setPaletteOpen);
// ...
<CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
```

Ở layout `(dashboard)` truyền `onOpenPalette={() => setPaletteOpen(true)}` và `onOpenMobileNav={() => setMobileOpen(true)}` cho `DashboardTopbar`. Nếu layout admin là Server Component, tạo `src/shared/components/command/CommandPaletteHost.tsx` (client) chứa state + shortcut + `CommandPalette` và render host đó trong layout admin.

- [ ] **Step 7: Restyle Header/Footer công khai**

`Header.tsx`: thẻ ngoài `sticky top-0 z-40 h-14 border-b border-border bg-canvas/80 backdrop-blur`; link `text-[13px] text-fg-muted hover:text-fg`; nút CTA dùng `Button variant="primary" size="sm"`. `Footer.tsx`: `border-t border-border bg-canvas text-fg-muted`; bỏ `FooterWaveCanvas` khỏi footer. Không đổi link, nội dung, cột.

- [ ] **Step 8: Chạy test và kiểm tra**

Run: `npm run lint && npm test && npm run build`
Expected: tất cả exit 0.

- [ ] **Step 9: Commit**

```bash
git add package.json src/features/dashboard src/shared/components/command src/shared/components/layout "src/app/(dashboard)/layout.tsx" "src/app/(main)/admin/layout.tsx" tests/v2-foundation.test.mjs
git commit -m "feat(ui): new app shell with shared nav and command palette"
```

---

### Task 5: Codemod màu cứng

**Files:**
- Create: `scripts/codemod-colors.mjs`, `tests/codemod-colors.test.mjs`
- Generated: `scripts/codemod-colors.report.md`
- Modify: các file `src/**/*.{ts,tsx}` do codemod sửa

**Interfaces:**
- Produces (export từ `scripts/codemod-colors.mjs`):
  - `transformLine(line: string): { line: string; changes: number; unresolved: string[]; success: number }`
  - `countHardcoded(text: string): number`
  - CLI: `node scripts/codemod-colors.mjs [--dry-run]`

- [ ] **Step 1: Viết test (fail trước)**

`tests/codemod-colors.test.mjs`:

```js
import assert from "node:assert/strict";
import test from "node:test";
import { countHardcoded, transformLine } from "../scripts/codemod-colors.mjs";

test("light/dark pairs collapse into one token", () => {
  assert.equal(transformLine('className="bg-white dark:bg-[#1C252E] p-4"').line, 'className="bg-surface p-4"');
  assert.equal(transformLine('"text-[#1C252E] dark:text-white"').line, '"text-fg"');
  assert.equal(transformLine('"text-[#637381] dark:text-[#919EAB]"').line, '"text-fg-muted"');
  assert.equal(transformLine('"border-gray-200 dark:border-gray-700"').line, '"border-border"');
});

test("brand green becomes accent, keeps variants and opacity", () => {
  assert.equal(transformLine('"bg-[#22C55E] hover:bg-[#16A34A] text-white"').line, '"bg-accent hover:bg-accent-hover text-white"');
  assert.equal(transformLine('"focus:ring-[#22c55e]"').line, '"focus:ring-accent"');
  assert.equal(transformLine('"bg-green-500/10 text-green-600"').line, '"bg-accent/10 text-accent"');
});

test("green on a success line becomes success and is counted", () => {
  const r = transformLine('const hiredClass = "bg-green-100 text-green-700"; // HIRED');
  assert.equal(r.line, 'const hiredClass = "bg-success-soft text-success"; // HIRED');
  assert.equal(r.success, 2);
});

test("light text-white on colored background stays", () => {
  assert.equal(transformLine('"bg-[#FF5630] text-white"').line, '"bg-danger text-white"');
});

test("classes inside template literal ternaries are converted", () => {
  assert.equal(
    transformLine('className={`p-2 ${active ? "bg-[#22C55E]" : "bg-white"}`}').line,
    'className={`p-2 ${active ? "bg-accent" : "bg-surface"}`}',
  );
});

test("non-class strings and spacing are left untouched", () => {
  const src = 'const msg = "Hello  world"; const a = "x"  ;';
  assert.equal(transformLine(src).line, src);
});

test("unknown hex is reported, not changed", () => {
  const r = transformLine('"bg-[#8E5252]"');
  assert.equal(r.line, '"bg-[#8E5252]"');
  assert.deepEqual(r.unresolved, ["bg-[#8E5252]"]);
});

test("countHardcoded counts palette and hex classes", () => {
  assert.equal(countHardcoded('"bg-white text-gray-500 border-[#E5E7EB] bg-accent"'), 3);
  assert.equal(countHardcoded('"bg-accent text-white dark:text-white"'), 1);
});
```

Run: `node --test tests/codemod-colors.test.mjs`
Expected: FAIL `Cannot find module .../codemod-colors.mjs`.

- [ ] **Step 2: Viết `scripts/codemod-colors.mjs`**

```js
// Replace hardcoded Tailwind colors with v2 design tokens.
// Usage: node scripts/codemod-colors.mjs [--dry-run]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const UTILS = "bg|text|border|ring|from|via|to|fill|stroke|outline|divide|placeholder|decoration|shadow";
const COLOR = String.raw`\[#[0-9a-fA-F]{3,8}\]|white|black|(?:gray|slate|zinc|neutral|green|emerald|red|amber|yellow|blue|sky)-\d{2,3}`;
const CLASS_RE = new RegExp(String.raw`(?<![\w-])((?:[a-z0-9-]+:)*)(${UTILS})-(${COLOR})(\/\d{1,3})?(?![\w-])`, "g");
// One whitespace-separated token inside a string literal, with optional surrounding punctuation.
const TOKEN_RE = new RegExp(String.raw`^([("'\x60{$]*)((?:[a-z0-9-]+:)*)(${UTILS})-(${COLOR})(\/\d{1,3})?([)"'\x60},;]*)$`);
const STR_RE = /(["'`])((?:\\.|(?!\1)[^\\])*)\1/g;
const SUCCESS_WORDS = /success|hired|approved|accepted|completed|passed|verified|thành công|trúng tuyển|đạt|CheckCircle|Check\b/i;

const GREEN_HEX = new Set(["22C55E", "4ADE80", "10B981", "16A34A", "15803D", "86EFAC", "059669"]);
const hexOf = (c) => (c.startsWith("[#") ? c.slice(2, -1).toUpperCase() : null);
const shadeOf = (c) => {
  const m = c.match(/-(\d{2,3})$/);
  return m ? Number(m[1]) : null;
};
const isGreen = (c) => /^(green|emerald)-/.test(c) || GREEN_HEX.has(hexOf(c));

// Returns a token name, or null when the color has no safe mapping.
function tokenFor(util, color, dark, successCtx) {
  const h = hexOf(color);
  const s = shadeOf(color);

  if (isGreen(color)) {
    const soft = (s !== null && s <= 200) || h === "86EFAC";
    const strong = (s !== null && s >= 700) || ["16A34A", "15803D", "059669"].includes(h);
    if (successCtx) return soft ? "success-soft" : "success";
    if (soft) return "accent-soft";
    if (util === "bg" && strong) return "accent-hover";
    return "accent";
  }
  if (/^red-/.test(color) || ["FF5630", "DC2626", "FF6B4A"].includes(h)) return s !== null && s <= 200 ? "danger-soft" : "danger";
  if (/^(amber|yellow)-/.test(color) || ["FFAB00", "FFD666", "D97706"].includes(h)) return s !== null && s <= 200 ? "warning-soft" : "warning";
  if (/^(blue|sky)-/.test(color) || ["00B8D9", "2563EB"].includes(h)) return s !== null && s <= 200 ? "info-soft" : "info";

  if (util === "text") {
    if (color === "white") return dark ? "fg" : null; // light text-white sits on a colored background
    if (["1C252E", "141A21", "000000"].includes(h) || color === "black" || (s !== null && s >= 800)) return "fg";
    if (["637381", "919EAB", "454F5B"].includes(h) || (s !== null && s >= 500 && s <= 700)) return "fg-muted";
    if (["C4CDD5", "DFE3E8"].includes(h) || (s !== null && s >= 300 && s <= 400)) return "fg-subtle";
    return null;
  }
  if (util === "bg") {
    if (color === "white" || h === "FFFFFF") return "surface";
    if (["1C252E", "1E293B"].includes(h) || (dark && s !== null && s >= 700 && s <= 800)) return "surface";
    if (["141A21", "0F172A"].includes(h) || (dark && s !== null && s >= 900)) return "canvas";
    if (["F9FAFB", "F4F6F8", "F3F4F6"].includes(h) || (s !== null && s <= 100)) return "surface-sunken";
    if (s !== null && s >= 200 && s <= 300) return "border-strong";
    return null;
  }
  if (["border", "divide", "outline"].includes(util)) {
    if (["E5E7EB", "DFE3E8", "2D3748", "374151"].includes(h) || (s !== null && s >= 100 && s <= 300) || (dark && s !== null && s >= 600)) return "border";
    if (["C4CDD5", "919EAB"].includes(h) || (s !== null && s >= 400 && s <= 500)) return "border-strong";
    return null;
  }
  if (util === "placeholder") return "fg-subtle";
  return null;
}

export function transformLine(line) {
  const successLine = SUCCESS_WORDS.test(line);
  let changes = 0;
  let success = 0;
  const unresolved = [];

  const out = line.replace(STR_RE, (lit, quote, body) => {
    const parts = body.split(/(\s+)/); // even indexes: tokens, odd: whitespace
    const cores = [];
    let touched = false;

    for (let i = 0; i < parts.length; i += 2) {
      const m = parts[i].match(TOKEN_RE);
      if (!m) continue;
      const [, pre, variants, util, color, opacity = "", suf] = m;
      const dark = variants.split(":").includes("dark");
      const successCtx = successLine && isGreen(color);
      const token = tokenFor(util, color, dark, successCtx);
      const original = `${variants}${util}-${color}${opacity}`;
      if (!token) {
        if (!(util === "text" && color === "white" && !dark) && color !== "black") unresolved.push(original);
        cores[i] = original;
        continue;
      }
      const next = `${variants}${util}-${token}${opacity}`;
      parts[i] = `${pre}${next}${suf}`;
      cores[i] = next;
      changes++;
      if (successCtx) success++;
      touched = true;
    }

    if (!touched) return lit;

    // Drop `dark:X` when the same string already has the non-dark `X`.
    for (let i = 0; i < parts.length; i += 2) {
      const c = cores[i];
      if (!c || !c.split(":").includes("dark")) continue;
      const light = c.split(":").filter((v) => v !== "dark").join(":");
      if (!cores.some((o, j) => j !== i && o === light)) continue;
      const m = parts[i].match(TOKEN_RE);
      parts[i] = m ? `${m[1]}${m[6]}` : "";
      cores[i] = undefined;
      if (parts[i] === "") {
        if (i > 0) parts[i - 1] = "";
        else if (parts.length > 1) parts[1] = "";
      }
    }
    return quote + parts.join("") + quote;
  });

  return { line: out, changes, unresolved, success };
}

// Light `text-white` on colored backgrounds is intentional and not counted.
export function countHardcoded(text) {
  return [...text.matchAll(CLASS_RE)].filter(([, variants, util, color]) => {
    return !(util === "text" && color === "white" && !variants.split(":").includes("dark"));
  }).length;
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return walk(p);
    return /\.(tsx?|jsx?)$/.test(e.name) ? [p] : [];
  });
}

function main() {
  const dry = process.argv.includes("--dry-run");
  const root = process.cwd();
  const files = walk(path.join(root, "src"));
  let before = 0;
  let after = 0;
  let changedFiles = 0;
  let successConversions = 0;
  const report = [];

  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    before += countHardcoded(text);
    const rel = path.relative(root, file).replaceAll("\\", "/");
    const next = text
      .split("\n")
      .map((l, i) => {
        const r = transformLine(l);
        successConversions += r.success;
        if (r.success) report.push(`- success: \`${rel}:${i + 1}\``);
        for (const u of r.unresolved) report.push(`- unresolved: \`${rel}:${i + 1}\` \`${u}\``);
        return r.line;
      })
      .join("\n");
    after += countHardcoded(next);
    if (next !== text) {
      changedFiles++;
      if (!dry) fs.writeFileSync(file, next);
    }
  }

  const summary = {
    files: files.length,
    changedFiles,
    before,
    after,
    reductionPct: before ? +((1 - after / before) * 100).toFixed(1) : 0,
    successConversions,
  };
  console.log(JSON.stringify(summary));
  if (!dry) {
    fs.writeFileSync(
      path.join(root, "scripts", "codemod-colors.report.md"),
      `# Codemod colors report\n\n\`\`\`json\n${JSON.stringify(summary, null, 2)}\n\`\`\`\n\nXem tay: dòng "success" (xanh lá đã chuyển sang success do ngữ cảnh) và "unresolved" (màu chưa có token).\n\n${report.join("\n")}\n`,
    );
  }
}

if (path.resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) main();
```

- [ ] **Step 3: Chạy test codemod tới khi pass**

Run: `node --test tests/codemod-colors.test.mjs`
Expected: PASS cả 8 test. Nếu fail, sửa `tokenFor`/`transformLine` (không sửa test, trừ khi kỳ vọng mâu thuẫn với bảng token trong spec; khi đó ghi lý do vào commit message).

- [ ] **Step 4: Chạy thử rồi chạy thật**

Run: `node scripts/codemod-colors.mjs --dry-run`
Expected: JSON có `reductionPct` ≥ 80. Nếu < 80: thống kê các giá trị `unresolved` phổ biến nhất (sửa tạm `main` để in top 20, không commit phần đó), bổ sung hex vào `tokenFor` kèm một test mới trong `tests/codemod-colors.test.mjs` cho mỗi hex thêm, chạy lại.

Run: `node scripts/codemod-colors.mjs`
Expected: ghi file và tạo `scripts/codemod-colors.report.md`.

- [ ] **Step 5: Kiểm tra sau codemod**

Run: `npm run lint && npm test && npm run build`
Expected: tất cả exit 0. Nếu lint/build lỗi tại file do codemod sửa, sửa tay đúng chỗ đó.

Mở `scripts/codemod-colors.report.md`, xem các dòng `success` trong `src/features/employer`, `src/features/jobs`, `src/features/onboarding`, `src/features/dashboard`: dòng nào xanh lá thực ra là màu thương hiệu (nút, link, logo, mục đang chọn) thì đổi tay sang `accent`. Ghi số dòng đã sửa tay vào cuối report.

- [ ] **Step 6: Commit**

```bash
git add scripts/codemod-colors.mjs scripts/codemod-colors.report.md tests/codemod-colors.test.mjs src
git commit -m "refactor(ui): migrate hardcoded colors to v2 tokens via codemod"
```

---

### Task 6: Dọn hiệu ứng cũ, đo hiệu năng, hoàn tất

**Files:**
- Delete: `src/shared/components/effects/ParticleBackground.tsx`, `AnimatedBackground.tsx`, `FooterWaveCanvas.tsx` (chỉ khi không còn import)
- Modify: mọi file đang import ba component trên, `docs/superpowers/plans/2026-12-13-v2-foundation.md` (mục `## Số đo`)

**Interfaces:**
- Consumes: `AmbientBackground` (Task 2), `scripts/measure-js.mjs` (Task 1), `scripts/codemod-colors.mjs` (Task 5).

- [ ] **Step 1: Thay và xóa hiệu ứng canvas**

Run: `git grep -n "ParticleBackground\|AnimatedBackground\|FooterWaveCanvas" -- src`
Với mỗi chỗ import: nếu là nền của section/trang, thay bằng `<AmbientBackground />` (section cha thêm `relative`); nếu là trang trí footer, bỏ. Xóa ba file. Chạy lại lệnh grep. Expected: không còn kết quả.

- [ ] **Step 2: Kiểm tra toàn bộ và đo**

Run: `npm run lint && npm test && npm run build && node scripts/measure-js.mjs`
Expected: lint/test/build exit 0; `gzipKB` ≤ baseline × 1.10. Ghi `After (v2/foundation): gzipKB=...` vào `## Số đo`. Nếu vượt 10%: tìm thư viện nặng bị kéo vào layout hoặc component dùng chung (ví dụ import cả `lucide-react` theo namespace), chuyển sang import theo tên hoặc dynamic import.

- [ ] **Step 3: Ghi số màu cứng**

Run: `node scripts/codemod-colors.mjs --dry-run`
Ghi vào `## Số đo`: số gốc (`before` trong `scripts/codemod-colors.report.md`), số còn lại hiện tại (`before` của lần dry-run này), và tỷ lệ giảm tính từ hai số đó.

- [ ] **Step 4: Commit**

```bash
git add -A src docs/superpowers/plans/2026-12-13-v2-foundation.md
git commit -m "chore(ui): remove canvas effects and record v2 foundation metrics"
```

**Sau Task 6 (Claude làm, không phải agy):** chụp 6 trang (`/`, `/login`, `/dashboard`, `/employer/pipeline`, `/cv-builder`, `/admin/users`) ở sáng và tối bằng Chrome DevTools với `NEXT_PUBLIC_ENABLE_MOCK=true npm run dev`, review toàn bộ diff, push nhánh, mở PR vào `main`, chờ CI.

---

## Số đo

(agy điền trong Task 1 và Task 6)
