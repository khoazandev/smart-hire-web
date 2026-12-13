# SmartHire Web v2.0 — Đợt 1: Nền tảng giao diện

- Ngày: 2026-12-13
- Nhánh: `v2/foundation` → PR vào `main`
- Trạng thái: thiết kế đã duyệt, chờ plan

## 1. Bối cảnh và mục tiêu

SmartHire Web (Next.js 16, React 19, Tailwind 4, TypeScript) có 58 trang, 14 nhóm tính năng, khoảng 59 nghìn dòng TS/TSX. Giao diện hiện tại dùng đen `#1C252E` + trắng + xanh lá `#22c55e`, glassmorphism, có hiệu ứng nền canvas chạy liên tục, và khoảng 3.635 chỗ dùng màu Tailwind cứng (`bg-white`, `text-gray-*`, `green-*`...).

v2.0 làm lại toàn bộ giao diện theo phong cách sạch, cao cấp kiểu Linear, chia 5 đợt:

1. **Nền tảng** (tài liệu này): biến thiết kế, font, chuyển động, 22 component UI, bộ hiệu ứng, khung app, thanh lệnh `⌘K`, chuyển màu cứng sang biến.
2. Mặt tiền: landing và các trang công khai `(main)`.
3. Ứng viên: dashboard, jobs, applications, CV builder/analysis, interview, onboarding, profile.
4. Nhà tuyển dụng / Admin: dashboard HR, pipeline, jobs, candidates, admin.
5. Auth + hoàn thiện, gắn tag `v2.0.0`.

Mỗi đợt có spec, plan, nhánh và PR riêng. Đợt 1 phải merge trước các đợt khác.

**Mục tiêu đợt 1:** sau khi merge, toàn bộ 58 trang dùng biến thiết kế mới, đúng màu nhấn chàm tím, chuyển sáng/tối đúng theo hệ thống, khung app mới, mà không gãy luồng nào và không đổi logic hay API.

## 2. Quyết định đã chốt

| Chủ đề | Quyết định |
|---|---|
| Phong cách | Sạch, cao cấp kiểu Linear |
| Màu nhấn | Chàm tím `#5E6AD2` |
| Sáng/tối mặc định | Theo hệ thống (`next-themes` `defaultTheme="system"`, `enableSystem`) |
| Cách làm | Làm lại tại chỗ, giữ nguyên tên export và props của component; chỉ thêm tùy chọn mới |
| Thư viện | Không thêm dependency mới. Dùng `framer-motion`, `class-variance-authority`, `tailwind-merge`, `clsx`, `@radix-ui/react-dialog`, `@radix-ui/react-slot`, `next-themes`, `next/font` có sẵn |
| Thực thi | agy (Neon xHigh) theo từng bước; Claude review diff sau mỗi bước |

## 3. Biến thiết kế

Định nghĩa bằng CSS variable trong `src/app/globals.css` (`:root` cho sáng, `.dark` cho tối) và đưa vào `@theme inline` của Tailwind 4 để dùng như class (`bg-surface`, `text-fg-muted`, `border-border`, `bg-accent`...).

### 3.1 Màu

| Token | Sáng | Tối | Dùng cho |
|---|---|---|---|
| `canvas` | `#FBFBFC` | `#08090A` | Nền app |
| `surface` | `#FFFFFF` | `#101113` | Card, panel |
| `surface-raised` | `#FFFFFF` | `#17181B` | Popover, dialog, menu |
| `surface-sunken` | `#F4F4F6` | `#0B0C0E` | Input, vùng lõm, nền bảng |
| `fg` | `#0F1011` | `#F7F8F8` | Chữ chính |
| `fg-muted` | `#5C5F66` | `#A1A4AB` | Chữ phụ |
| `fg-subtle` | `#8A8F98` | `#6B6F76` | Gợi ý, nhãn nhỏ (không dùng cho chữ thân bài) |
| `border` | `#E6E6E9` | `rgb(255 255 255 / 0.07)` | Viền thường |
| `border-strong` | `#D2D3D8` | `rgb(255 255 255 / 0.12)` | Viền nhấn, input |
| `accent` | `#5E6AD2` | `#5E6AD2` | Nút chính, link, focus |
| `accent-hover` | `#4F5BC4` | `#6873D8` | Hover |
| `accent-soft` | `#EEF0FB` | `rgb(94 106 210 / 0.16)` | Nền mục đang chọn, badge |
| `accent-fg` | `#FFFFFF` | `#FFFFFF` | Chữ trên nền accent |
| `success` / `success-soft` | `#16A34A` / `#E8F7EE` | `#4ADE80` / `rgb(74 222 128 / 0.12)` | Trạng thái thành công |
| `warning` / `warning-soft` | `#D97706` / `#FEF3E2` | `#FBBF24` / `rgb(251 191 36 / 0.12)` | Cảnh báo |
| `danger` / `danger-soft` | `#DC2626` / `#FDECEC` | `#F87171` / `rgb(248 113 113 / 0.12)` | Lỗi, xóa |
| `info` / `info-soft` | `#2563EB` / `#EAF1FE` | `#60A5FA` / `rgb(96 165 250 / 0.12)` | Thông tin |

Giá trị hex là điểm xuất phát; được phép chỉnh nhẹ để đạt tiêu chí tương phản ở mục 8, nhưng phải giữ tông và ghi lại giá trị cuối trong PR.

**Tương thích ngược:** các biến cũ (`--background`, `--foreground`, `--primary*`, `--secondary*`, `--accent*` cũ, `--muted*`, `--card*`, `--border`, `--input`, `--ring`, `--success*`, `--warning*`, `--error*`, `--info*`, `--glass-*`) được giữ lại và trỏ sang token mới để code cũ không gãy. `--primary` trỏ sang `accent`.

### 3.2 Font chữ

- Inter qua `next/font/google`, `subsets: ["latin", "vietnamese"]`, `display: "swap"`, gắn vào biến `--font-sans`. Font tải lúc build, không gọi Google lúc chạy.
- Thang cỡ chữ: 12 / 13 / 14 / 16 / 20 / 24 / 32 / 48 px. Thân bài mặc định 14px trong app, 16px ở trang công khai.
- Tiêu đề `tracking-tight`, độ đậm 600. Font mono dùng `ui-monospace` của hệ thống.

### 3.3 Bo góc, đổ bóng

- Bo góc: `sm` 6px, `md` 8px, `lg` 12px, `full`.
- Đổ bóng sáng: rất nhẹ (`0 1px 2px rgb(0 0 0 / 0.04)`, `0 8px 24px rgb(0 0 0 / 0.06)` cho lớp nổi).
- Tối: không dùng bóng đổ để tạo chiều sâu; dùng viền + đường sáng mảnh ở mép trên (`inset 0 1px 0 rgb(255 255 255 / 0.04)`).

### 3.4 Chuyển động

- Thời gian: `fast` 120ms, `base` 200ms, `slow` 320ms.
- Easing: `cubic-bezier(0.16, 1, 0.3, 1)`; lò xo framer-motion `{ type: "spring", stiffness: 400, damping: 32 }`.
- Hằng số đặt trong `src/shared/components/motion/tokens.ts` và CSS variable tương ứng.
- Mọi chuyển động tôn trọng `prefers-reduced-motion`: CSS dùng `@media (prefers-reduced-motion: reduce)`, framer-motion dùng `useReducedMotion()` hoặc `MotionConfig reducedMotion="user"` ở root.

## 4. Component UI dùng chung

Thư mục `src/shared/components/ui/` (22 file). Giữ nguyên tên export, props bắt buộc và hành vi; chỉ đổi style và thêm props tùy chọn. Biến thể viết bằng `cva`.

| Component | Thay đổi |
|---|---|
| `button` | Biến thể `primary` (accent, đường sáng mảnh phía trên), `secondary`, `ghost`, `outline`, `danger`; cỡ `sm`/`md`/`lg`/`icon`; trạng thái loading; bấm thì scale 0.98. Giữ nguyên tên biến thể cũ nếu có, map sang biến thể mới |
| `input`, `custom-select`, `date-picker` | Nền `surface-sunken`, viền `border-strong`, focus có vòng accent 2px; hiển thị lỗi/gợi ý; giữ `useId`/`htmlFor`/`aria-invalid` hiện có |
| `card` | Thêm prop tùy chọn `interactive`: hover có viền spotlight theo vị trí chuột (cập nhật CSS variable `--x`/`--y` trên `pointermove`, không setState) |
| `dialog`, `confirm-dialog`, `modal-overlay` | Overlay blur, nội dung scale 0.96→1 + fade, `Esc` để đóng, focus trap (Radix) |
| `tabs` | Thanh gạch chân trượt bằng `layoutId` |
| `toast` | Xếp chồng ở góc, trượt vào, tự đóng, có `role="status"` |
| `badge`, `status-badge` | Nền `-soft` + chấm màu; trạng thái map sang success/warning/danger/info/accent |
| `skeleton` | Ánh sáng lướt qua bằng CSS thuần |
| `pagination`, `empty-state`, `avatar-initials`, `back-button`, `autosave-indicator`, `sortable-list`, `theme-toggle`, `onboarding-tour`, `spotlight-tour` | Chỉ đổi style theo token |

Các file trong `src/shared/components/states/` và `feedback/` đổi style theo token.

## 5. Bộ hiệu ứng dùng chung

Thư mục mới `src/shared/components/motion/`:

- `tokens.ts`: hằng số thời gian, easing, spring.
- `FadeIn`: hiện mờ dần + dịch lên 4–8px khi vào khung nhìn (`whileInView`, `once: true`).
- `Stagger` / `StaggerItem`: các phần tử con lần lượt hiện ra, cách nhau 40ms.
- `PageTransition`: chuyển trang fade + dịch nhẹ, dùng trong layout `(dashboard)` và `(main)`.
- `SpotlightCard`: viền/nền phát sáng theo con trỏ (dùng lại logic của `card interactive`).
- `AnimatedNumber`: số đếm lên khi vào khung nhìn, dùng cho số liệu dashboard.
- `index.ts` export tất cả.

Mọi component trong thư mục này phải trả về nội dung tĩnh, không chuyển động, khi người dùng bật giảm chuyển động.

**Hiệu ứng nền cũ:** `src/shared/components/effects/ParticleBackground.tsx`, `AnimatedBackground.tsx`, `FooterWaveCanvas.tsx` được thay bằng một component `AmbientBackground` (gradient lưới tĩnh rất nhẹ, chuyển động chậm bằng CSS, tắt khi giảm chuyển động). File cũ bị xóa khi không còn import nào.

## 6. Khung app

- `src/features/dashboard/components/DashboardSidebar`: gọn kiểu Linear; nhóm menu theo role (CANDIDATE, HR, ADMIN) giữ nguyên các route hiện có; thu gọn thành chỉ icon (lưu trạng thái vào `localStorage`); mục đang chọn nền `accent-soft`; trên mobile mở dạng ngăn kéo (Radix Dialog).
- `src/features/dashboard/components/DashboardTopbar`: breadcrumb theo route, ô tìm kiếm mở thanh lệnh, chuông thông báo (`NotificationBell` hiện có), `theme-toggle`, menu tài khoản.
- **Thanh lệnh `⌘K`** (mới, `src/shared/components/command/CommandPalette.tsx`): mở bằng `Ctrl/⌘+K` hoặc nút trên topbar; danh sách điều hướng lọc theo role của user hiện tại (lấy từ cùng nguồn menu của sidebar để không lặp), thao tác "Đổi giao diện" và "Đăng xuất"; điều hướng bằng phím mũi tên + Enter; `role="dialog"` + `aria-activedescendant`. Dựng trên Radix Dialog, không thêm `cmdk`.
- Header/Footer công khai (`src/shared/components/layout/Header.tsx`, `Footer.tsx`): chỉ đổi style theo token. Bố cục làm lại ở đợt 2.
- `src/app/layout.tsx`: gắn font Inter, `ThemeProvider` `defaultTheme="system" enableSystem`, `MotionConfig reducedMotion="user"`, nền `bg-canvas text-fg`.

## 7. Chuyển màu cứng sang token

Script `scripts/codemod-colors.mjs` (Node, không dependency), chạy trên `src/**/*.{ts,tsx}`:

- Bảng chuyển đổi cố định, ví dụ:
  - `bg-white` → `bg-surface`; `bg-gray-50`, `bg-gray-100`, `bg-slate-50` → `bg-surface-sunken`
  - `text-gray-900`, `text-gray-800`, `text-slate-900` → `text-fg`; `text-gray-600`, `text-gray-500` → `text-fg-muted`; `text-gray-400` → `text-fg-subtle`
  - `border-gray-100/200/300` → `border-border`
  - `green-*`/`emerald-*` dùng làm màu thương hiệu (nút chính, link, focus ring, logo, highlight) → `accent`/`accent-hover`/`accent-soft`
- Gộp cặp sáng/tối thừa: ví dụ `bg-white dark:bg-gray-900` → `bg-surface`.
- **Không tự đổi khi không chắc:** xanh lá mang nghĩa thành công (HIRED, success, "đạt", checkmark) chuyển sang `success`, không sang `accent`. Script chỉ đổi khi khớp ngữ cảnh rõ ràng; mọi chỗ còn lại ghi vào báo cáo `scripts/codemod-colors.report.md` (file:dòng + class) để xử lý tay.
- Có chế độ `--dry-run` in thống kê trước khi ghi.
- Giữ lại script cho các đợt sau.

**Mục tiêu:** sau codemod, số chỗ màu cứng giảm ít nhất 80% so với 3.635; phần còn lại có trong báo cáo kèm lý do.

## 8. Kiểm tra

**Lệnh bắt buộc pass sau mỗi bước:** `npm run lint` (0 lỗi), `npm test`, `npm run build`. Không làm gãy `tests/security.test.mjs`, `tests/upgrade-round5.test.mjs`, `tests/round6-endpoints.test.mjs`.

**Test mới** `tests/v2-foundation.test.mjs` (node:test, không dependency):

1. Đọc token từ `globals.css`, tính tương phản WCAG cho các cặp: `fg`/`canvas`, `fg`/`surface`, `fg-muted`/`surface`, `accent-fg`/`accent`, `accent`/`surface` (cho link), ở cả sáng và tối. Ngưỡng ≥ 4.5:1 (`accent`/`surface` cho link và `fg-subtle` cho nhãn nhỏ ≥ 3:1).
2. Không file nào trong `src/shared/components/ui/` còn class màu Tailwind cứng (`(bg|text|border)-(white|black|gray|slate|zinc|neutral|green|emerald)-?`).
3. Mọi file trong `src/shared/components/motion/` có xử lý giảm chuyển động (`useReducedMotion` hoặc `prefers-reduced-motion`).
4. `CommandPalette` lọc mục theo role: hàm lọc thuần được export và test trực tiếp.

**Kiểm tra bằng mắt:** Claude dùng Chrome DevTools chụp 6 trang đại diện ở sáng và tối: landing `/`, `/login`, `/dashboard`, `/employer/pipeline`, `/cv-builder`, `/admin/users`. Chỉ báo các ảnh có vấn đề.

**Hiệu năng:** First Load JS dùng chung (shared by all) trong kết quả `next build` không tăng quá 10% so với `main` trước đợt 1 (đo và ghi số trước khi bắt đầu).

## 9. Cách thực thi

agy (Neon xHigh) làm trên nhánh `v2/foundation` theo 6 bước. Sau mỗi bước: lint/test/build pass, Claude review diff, rồi mới sang bước sau.

1. Token + font + `layout.tsx` (mục 3, 6 phần root layout).
2. Bộ hiệu ứng `motion/` + `AmbientBackground` (mục 5).
3. 22 component UI + states/feedback (mục 4).
4. Sidebar, Topbar, CommandPalette, Header/Footer (mục 6).
5. Codemod màu cứng + xử lý báo cáo (mục 7).
6. Xóa hiệu ứng canvas cũ, test `v2-foundation`, chụp ảnh kiểm tra, đo hiệu năng (mục 5, 8).

Commit không có dòng Co-Authored-By. Không commit thẳng vào `main`; merge qua PR khi CI pass.

## 10. Ngoài phạm vi

- Làm lại bố cục từng trang (đợt 2–5), trang auth (đợt 5).
- Đổi logic nghiệp vụ, API, store, route.
- Thêm dependency mới.
- Thêm tính năng mới ngoài thanh lệnh `⌘K`.

## 11. Rủi ro

| Rủi ro | Cách giảm |
|---|---|
| Codemod đổi nhầm xanh lá thành công sang accent | Chỉ đổi theo ngữ cảnh rõ; còn lại vào báo cáo xử lý tay; chụp ảnh pipeline/applications để kiểm |
| Trang còn style riêng trông lệch giữa các đợt | Chấp nhận tạm thời; codemod giảm phần lớn; đợt 2–5 xử lý bố cục |
| Hiệu ứng làm chậm trang dữ liệu lớn | Spotlight dùng CSS variable, không setState; giới hạn 10% First Load JS; tắt khi giảm chuyển động |
| Đổi props làm gãy trang | Giữ nguyên tên export/props; `tsc` qua build bắt lỗi kiểu |
