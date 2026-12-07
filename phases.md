# Implementation Phases: Subsidy360 Live @ Praxis

Work through one phase at a time. At the end of every phase, verify all "Definition of Done" items, run the listed tests, and update `memory.md`.

---

## Phase 0: Documentation (Current Phase)
**Goal:** Establish clear requirements, architecture, rules, design system, phased plan, and project memory before writing any code.

- [x] Create `project-requirement-document.md`
- [x] Create `architecture.md`
- [x] Create `rules.md`
- [x] Create `phases.md`
- [x] Create `design.md`
- [x] Create `memory.md`

**Definition of Done:** All 6 Markdown files exist at the project root, are internally consistent, and open questions are listed for user review.
**How to Test:** Manual review of all 6 files against the build prompt; wait for `"approved, start Phase 1"`.

---

## Phase 1: Project Setup & Skeleton
**Goal:** Set up a single unified Vite + React + Express repository with MySQL connectivity, environment configuration, and a working health endpoint.

- [x] Initialise `package.json` (`"type": "module"`, `dev`, `build`, `start`, `test` scripts)
- [x] Install core dependencies (`express`, `mysql2`, `express-rate-limit`, `qrcode`, `react`, `react-dom`, `vite`, `@vitejs/plugin-react`, plus `scripts/dev.js` with zero extra dev dependencies)
- [x] Create `.gitignore` (excluding `.env`, `node_modules`, `dist`, logs) and `.env.example` (`MYSQL_URL`, `ADMIN_PIN`, `ADMIN_SESSION_SECRET`, `PORT`, `NODE_ENV`)
- [x] Create `server.js` serving `dist/` in production and exposing `GET /api/health`
- [x] Create `server/db.js` with `mysql2/promise` pool, startup schema creation (`sessions`, `responses`), and graceful DB health check
- [x] Create `vite.config.js` with `/api` proxy to Express and minimal placeholder routes in `src/main.jsx` for `/`, `/screen`, `/admin`

**Definition of Done:** `npm run build` succeeds cleanly; `node server.js` starts on `PORT`, connects to MySQL (local or Railway), creates both tables if missing, and serves `GET /api/health` returning `200 { ok: true, db: "up" }`.
**How to Test:** Run `npm run build` and `node server.js`; curl `http://localhost:3000/api/health`; open `/`, `/screen`, `/admin` in browser to confirm routing renders without console errors.

---

## Phase 2: Database, Eligibility Logic & Answers API
**Goal:** Build the shared scheme data, deterministic eligibility engine, strict input validation, in-memory poll state with startup rebuild, and core public APIs.

- [x] Create `src/shared/schemes.js` with all 4 schemes (`pmsgmb`, `ab-pmjay`, `pm-kisan`, `pmay-g`), official URLs, `verified: false` flags, and plain-language benefits
- [x] Create `src/shared/questions.js` with all 36 States/UTs, occupations, income bands, and Q5–Q8 options
- [x] Create `src/shared/eligibility.js` returning `"may_qualify" | "probably_not" | "check_portal"` + one-line reason for each scheme
- [x] Write comprehensive unit tests in `tests/eligibility.test.js` covering every scheme rule, boundary condition, and exclusion (using Node's built-in `node --test`)
- [x] Build `server/utils/validate.js` and unit tests in `tests/validate.test.js`
- [x] Build `server/state/pollState.js` and `rebuildPollState()` in `server/db.js` using `GROUP BY` queries
- [x] Implement `GET /api/session/current`, `POST /api/answers`, and `GET /api/stats` in `server/routes/public.js`

**Definition of Done:** All unit tests in `tests/eligibility.test.js` and `tests/validate.test.js` pass; `POST /api/answers` validates inputs, computes matches server-side, stores a PII-free row in MySQL, updates `pollState`, and returns `201` with results; restarting the server rebuilds identical totals from MySQL.
**How to Test:** Run `npm test`; test `POST /api/answers` with valid and invalid payloads via script/curl; restart `node server.js` and verify `GET /api/stats` matches MySQL counts.

---

## Phase 3: Phone Flow (`/`) & Scroll-Driven Result Story
**Goal:** Build the mobile-first audience experience with all interactive, touch, and scroll-driven animations.

- [x] Add design tokens, typography (`Plus Jakarta Sans`, `Inter`, `JetBrains Mono`), and keyframe/reduced-motion CSS in `src/index.css`
- [x] Build Welcome screen with staggered rise-and-fade entrance, floating 4-colour ambient background, and soft-pulsing Start CTA
- [x] Build Q1–Q8 screens (one question per screen, searchable full 36-item State/UT list, `48px+` tap targets, horizontal slide transitions, swipe-back gesture + Back button, press-down scale + colour fill + checkmark pop + `navigator.vibrate`, smooth `scaleX` progress bar)
- [x] Implement session check (`GET /api/session/current`), friendly "waiting for session" screen, `localStorage` once-per-session persistence, and network retry state on submit failure
- [x] Build the scroll-driven **"One Family, Four Schemes"** result story:
  - Sticky top scroll-progress bar + animated counting yearly total
  - 4 full-viewport scheme sections triggered via `IntersectionObserver` (background colour wash, card slide/fade, animated SVG icons: rising sun, heartbeat, growing crop, building house)
  - Tap-to-flip / expand card revealing the one-line "Why" + official portal link
  - Final room summary section (`"You are one of X people here"`), mandatory disclaimer, and `"Explore all 4,670 schemes on Subsidy360 →"` button
- [x] Add subtle hover lift/glow styles for desktop visitors (`@media (hover: hover)`)

**Definition of Done:** Complete 8-tap flow works end-to-end against `POST /api/answers`; every screen fits cleanly inside `320×568` with zero clipping or horizontal scroll; `prefers-reduced-motion` disables movement cleanly; zero eligibility shown prior to submission.
**How to Test:** Test in browser DevTools at `320×568` (iPhone SE), `390×844`, and desktop `1280×800`; verify State search shows all 36 entries; test `prefers-reduced-motion: reduce`; verify `localStorage` restores saved story on refresh.

---

## Phase 4: Projector Screen (`/screen`) & Live SSE
**Goal:** Build the `1920×1080` dark "live stadium scoreboard" projector view connected via SSE with automatic polling fallback.

- [x] Implement `GET /api/stream` in `server/routes/public.js` with `snapshot` / `update` events and 15-second heartbeats
- [x] Build `src/hooks/usePollStream.js` with `EventSource` auto-reconnect and 3-second `GET /api/stats` fallback when disconnected
- [x] Build `/screen` layout at `1920×1080`:
  - Slowly moving dark neon gradient background
  - Giant digit-rolling live counter (`"X people have answered"`)
  - 4 large `scaleX`-animated glowing scheme percentage bars (with scheme names + percentages)
  - Rural vs Urban and Occupation split charts
  - Sliding anonymous live feed (`"A farmer from Gujarat just joined 🌾"`)
  - Always-visible QR code + short join URL corner (`QrCorner.jsx`)
- [x] Implement milestone confetti at `50`, `100`, `200`, `500` answers (disabled under `prefers-reduced-motion`)
- [x] Implement ~20-second idle **Attract Mode** spotlight cycling through the 4 schemes + `"Scan to join!"`, immediately returning to live view on new answer

**Definition of Done:** Submitting an answer on `/` updates `/screen` in under 1 second via SSE; disconnecting network triggers 3s polling fallback and recovers seamlessly; attract mode activates after 20s idle and exits on new answer; legible from back of hall at `1920×1080`.
**How to Test:** Open `/screen` at `1920×1080` alongside multiple phone tabs on `/`; submit answers and trigger milestone 50 (via test seed/script); briefly stop/restart Express to verify SSE reconnect + polling fallback.

---

## Phase 5: Admin Page (`/admin`), Sessions & CSV Export
**Goal:** Build server-protected organiser controls for session lifecycle and anonymised CSV export.

- [x] Implement `POST /api/admin/login` (timing-safe `ADMIN_PIN` check, signed `HttpOnly` cookie, 5/15min rate limit) and auth middleware
- [x] Implement `POST /api/admin/session/start`, `POST /api/admin/session/stop`, `POST /api/admin/session/reset`, and `GET /api/admin/export.csv` (with CSV formula-injection escaping)
- [x] Ensure session start/stop/reset updates `pollState` and broadcasts fresh `snapshot` over SSE to `/screen`
- [x] Build `/admin` UI (`AdminPage.jsx`): calm, clean PIN login screen + session dashboard (start new code like `PRAXIS26`, stop, reset with confirmation, live count, CSV download button, subtle feedback animations)

**Definition of Done:** Wrong PIN returns `401` and locks out after 5 attempts; valid PIN unlocks dashboard; starting/stopping/resetting immediately updates `/` and `/screen`; downloaded CSV opens cleanly in Excel/Google Sheets with only allowed non-PII fields.
**How to Test:** Verify unauthenticated requests to `/api/admin/*` fail with `401`; test full start → submit answers → export CSV → reset → stop workflow in browser.

---

## Phase 6: Hardening, Accessibility & Animation Audit
**Goal:** Stress-test edge cases, security headers, slow networks, small screens, accessibility, and animation performance.

- [x] Verify rate limits (`trust proxy`, shared college Wi-Fi NAT tolerance on `/api/answers`, strict login lock), security headers, and strict allow-list rejection
- [x] Test offline / slow-3G behaviour on `/` (retry UI preserves answers; no double-submission on slow tap)
- [x] Full `320×568` audit across every screen, error banner, flipped card, and admin screen
- [x] Accessibility audit: keyboard navigation, `48px+` tap targets, contrast ratios, colour + text labels, screen-reader labels (`aria-live` where appropriate)
- [x] Animation audit: verify only `transform`/`opacity` animated, `IntersectionObserver` cleans up properly, `prefers-reduced-motion` works on `/`, `/screen`, and `/admin`, and 60 fps on throttled CPU (DevTools 4×/6× slowdown)

**Definition of Done:** Zero console errors, zero horizontal overflow on `320×568`, all unit & integration tests pass, CPU-throttled animation check stays smooth, and every rule in `rules.md` passes inspection.
**How to Test:** Chrome DevTools CPU 6× slowdown + Slow 3G network profile + `320×568` viewport + `prefers-reduced-motion` emulation + `npm test`.

---

## Phase 7: Railway Deployment & Load Test
**Goal:** Deploy both services to Railway (`app` + `mysql`) and prove stability under 300+ concurrent simulated phones.

- [ ] Connect GitHub repo to Railway (`app` service) + provision Railway `mysql` service with private `MYSQL_URL`
- [ ] Configure Railway environment variables (`MYSQL_URL`, `ADMIN_PIN`, `ADMIN_SESSION_SECRET`, `NODE_ENV=production`) and set `app` to **1 replica**
- [ ] Verify `GET /api/health` and end-to-end `/`, `/screen`, `/admin` on the live Railway URL
- [x] Write and run a local/staging load-test script simulating **300 concurrent phones** posting `POST /api/answers` bursts while `/screen` stays open on SSE (`scripts/loadTest.js` + `tests/load.test.js`)
- [ ] Verify MySQL row count === `/screen` counter === CSV export count (`300 === 300 === 300`) and reset test data afterwards

**Definition of Done:** Live Railway deployment stays responsive under 300-phone burst with 0 failed valid requests, <1s SSE projector updates, and 100% count accuracy; test data cleaned up.
**How to Test:** Run load test script against staging/Railway test session (`TESTLOAD`), watch `/screen` live, verify `GET /api/stats` and CSV row count, then reset session via `/admin`.

---

## Phase 8: Event-Day Runbook
**Goal:** Produce a concise operational checklist for Praxis so any volunteer can run the event smoothly even if Wi-Fi wobbles.

- [x] Create `runbook.md` covering T–24 hours, T–1 hour, backup plan (hotspot + SSE fallback), and post-event CSV export

**Definition of Done:** Organiser volunteer can follow the runbook step-by-step without developer assistance.
**How to Test:** Dry-run the T–1 hour checklist end-to-end with a volunteer before Praxis starts.
