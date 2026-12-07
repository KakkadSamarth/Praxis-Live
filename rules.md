# Engineering Rules: Subsidy360 Live @ Praxis

These rules are non-negotiable for all code written in this repository.

---

## 1. Coding Standards
- **Conventions:** ES Modules (`"type": "module"`) across both frontend and backend. React components in `PascalCase.jsx`; utilities, hooks, and server modules in `camelCase.js`.
- **Small, focused modules:** Keep components and route handlers small and single-purpose with shallow nesting and early returns. Extract shared helpers rather than duplicating logic.
- **Comments:** Write concise docstrings on exported functions/modules; inline comments should explain *why*, never *what*.
- **Zero dead code:** No unused imports, dead variables, commented-out blocks, or placeholder stub endpoints left behind.
- **No external bloat:** Stick to the approved stack (`react`, `react-dom`, `react-router-dom` or simple history routing, `express`, `mysql2`, `express-rate-limit`, and a small QR library such as `qrcode`). Ask the user before introducing any additional package.

---

## 2. Data Honesty Rules
- **Single source of truth:** All scheme names, IDs, benefit figures, source URLs, and `verified` flags live exclusively in `src/shared/schemes.js`.
- **Never invent numbers:** Every numerical figure (e.g., `₹6,000`, `₹5 lakh`, `₹1.2 lakh`, `₹78,000`) must come directly from the verified/pending data in `src/shared/schemes.js`. If any detail is unknown or unconfirmed, display `"Check on the official portal"`.
- **Verification tracking:** Every scheme fact carries `sourceUrl` and `verified: false` until the user explicitly confirms it.
- **Honest language:** Eligibility outputs may ONLY use `"You may qualify"`, `"Probably not"`, or `"Check on the portal"`—never `"You are eligible"` or `"Approved"`.
- **Mandatory disclaimer:** Every result view on `/` must visibly display:
  > *"This is an awareness tool, not an official eligibility check. Final eligibility is decided by the government department."*

---

## 3. Privacy Rules
- **Allowed stored fields ONLY:** The `responses` table may store **only**:
  1. `id` (auto-increment)
  2. `session_code`
  3. `state`
  4. `area` (`rural` | `urban`)
  5. `occupation`
  6. `income_band`
  7. `answers` (JSON of the non-identifying yes/no/home-type answers)
  8. `matched_schemes` (JSON array of matched scheme IDs)
  9. `created_at` (timestamp)
- **Strictly forbidden:** Never store, log, or transmit names, phone numbers, emails, IP addresses, device IDs, cookies/fingerprints on audience phones, or raw `User-Agent` strings.
- **Rate limiter hygiene:** `express-rate-limit` runs in server memory only for abuse protection and must never persist IP addresses to disk, MySQL, or logs.

---

## 4. Security Rules
- **No secrets in code:** `MYSQL_URL`, `ADMIN_PIN`, and `ADMIN_SESSION_SECRET` live only in Railway / local `.env` environment variables. Never hardcode fallback PINs or credentials. Never commit `.env`.
- **Parameterized SQL only:** Every `mysql2/promise` query must use `?` placeholders. Never interpolate variables into SQL strings.
- **Server-side validation & computation:** Validate every incoming `POST /api/answers` field against exact allow-lists from `src/shared/questions.js`. Always compute `matched_schemes` on the server—ignore any client-sent match results.
- **Timing-safe admin PIN check:** Compare `ADMIN_PIN` using `crypto.timingSafeEqual` on hashed buffers, and authenticate subsequent admin actions via `HttpOnly`, `SameSite=Strict` signed cookies.
- **CSV safety:** Escape formula-triggering prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`) in `export.csv`.

---

## 5. UI & Accessibility Rules
- **Mobile-first from `320×568`:** Every phone screen, card, overlay, and button must fit cleanly at `320px` width and `568px` height with zero horizontal scrolling and zero clipped controls.
- **Minimum `48×48 px` tap targets:** Every interactive button, list item, back control, and card toggle on `/` and `/admin` must be at least `48px` tall/wide.
- **Colour + Label always:** Never communicate scheme identity or status by colour alone—always pair colours with the scheme name, icon, and explicit text status.
- **Contrast:** Meet WCAG AA contrast (≥ 4.5:1 for normal text, ≥ 3:1 for large text/UI graphics) across both dark (`/screen`) and light (`/`) themes.
- **Reduced motion:** Honour `@media (prefers-reduced-motion: reduce)` everywhere.

---

## 6. Animation Rules
- **Required on every page:** Implement all interactive, touch, scroll-driven, and projector animations specified in `design.md`.
- **GPU-composited properties only:** Animate **only** `transform` and `opacity` (plus SVG `stroke-dashoffset` where lightweight and non-layout-triggering). Never animate `width`, `height`, `top`, `left`, `margin`, or `padding` on scroll or per-frame loops (use `transform: scaleX(...)` for progress/live bars!).
- **Scroll triggers:** Use `IntersectionObserver` (and CSS `animation-timeline: view()` only as progressive enhancement where appropriate) for scroll reveals on `/`. Never attach heavy calculations to `window.onscroll`.
- **Never hide or block:** Content must remain readable and interactive even if an animation has not run or JS is slow; animations must never trap taps, obscure text, or drop below 60 fps on low-end Android phones.
- **Reduced-motion fallback:** Every animation in `design.md` must have an explicit `prefers-reduced-motion: reduce` counterpart (instant reveal or gentle opacity-only fade, no confetti burst, no pulsing/floating loops).

---

## 7. Hard Rules from Main Subsidy360 Bugs (Must Never Repeat)
1. **Never show an eligibility result without answers.** Do not compute, preview, or display `"You may qualify"` or a match percentage before all 8 questions are answered and submitted.
2. **Never trap users on small screens (`320×568`).** Every overlay, card, and navigation button must fit inside `320×568` and always leave a visible Back / Close / Next path.
3. **Never show fake trust badges.** Only display `"Official source"` links when the real `sourceUrl` is present, and never show a `"Last verified"` badge without a real verified date (`verified: true`).
4. **Never present placeholder content as real data.** Only show actual scheme content from `src/shared/schemes.js`.
5. **Never silently truncate lists.** Render all 36 States & Union Territories in the Q1 searchable list—no `.slice(0, ...)` limits.

---

## 8. Process Rules
- **One phase at a time:** Complete tasks in `phases.md` sequentially. Do not jump ahead to future phases prematurely.
- **Verify before claiming done:** Run relevant unit tests, build checks, or live smoke tests after edits and confirm they pass before marking a phase complete.
- **Update `memory.md` at the end of every phase:** Record what was completed, any new decisions, known issues, and the next phase.
- **Confirm before stack/dependency changes:** Never swap the stack or add heavy libraries without user approval.
- **Never commit `.env`:** Verify `.gitignore` excludes `.env` before staging or committing anything.
