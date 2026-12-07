# Project Memory: Subsidy360 Live @ Praxis

## 1. Project Summary
**Subsidy360 Live @ Praxis** is a standalone, no-sign-in web app built for a college economics event (**Praxis**). Attendees scan a QR code on `/`, answer 8 tap-only questions in ~30 seconds, and see a personalised scroll story covering 4 flagship Indian government schemes (`pmsgmb`, `ab-pmjay`, `pm-kisan`, `pmay-g`). Meanwhile, the hall projector (`/screen`) displays live aggregated percentages, an anonymous activity feed, and milestone confetti via Server-Sent Events (SSE). An `/admin` route lets organisers start, stop, reset, and export sessions as CSV without storing any personal data.

---

## 2. Key Decisions Made (and Why)
- **Single Repo & Single Node.js Service (`Express + Vite`):** Serving built static files (`dist/`) and `/api/*` from `server.js` eliminates CORS issues and fits cleanly on one Railway container.
- **SSE + 3-Second `/api/stats` Fallback (Projector Only):** Only `/screen` holds persistent SSE connections; phones only make short HTTP requests, keeping 300+ concurrent users lightweight.
- **Single Replica (`1 replica`):** In-memory totals (`pollState`) and SSE client sockets live in Node memory for instant updates and are rebuilt from MySQL `GROUP BY` queries on restart.
- **Railway MySQL (Private Networking):** Uses `mysql2/promise` with parameterized queries via `MYSQL_URL` for zero public egress cost. Railway Hobby ($5/mo, sleep disabled) recommended for event month.
- **Pure CSS + `IntersectionObserver` Animations:** Avoids heavy JS animation bundles (`transform` & `opacity` only) for 60 fps performance on budget Android phones; scroll progress uses native CSS `animation-timeline: scroll()` with a `requestAnimationFrame` fallback.
- **Shared College Wi-Fi NAT Consideration:** `trust proxy` enabled and `POST /api/answers` rate limit set to 300/min/IP so 200+ phones behind 1–3 college NAT IPs are not blocked, while `/api/admin/login` stays locked at 5 attempts/15min.
- **Dependency-Injected `createApp({ db })`:** Lets `server.js` run against real MySQL in production while `node --test` verifies every API route, SSE stream, CSV export, and 300-phone load burst locally against an in-memory mock DB.

---

## 3. Current Phase & Status
- **Current Phase:** Phases 1–6 & 8 implemented locally; Phase 7 local 300-phone load test implemented; awaiting Railway deployment, live MySQL verification, and user confirmation of scheme figures.
- **Status:** Application code, production Vite build, automated test suite, and `runbook.md` are ready.

---

## 4. What Is Done & What Is Next
- **Done:**
  - Phase 0: All 6 root documentation files.
  - Phase 1: `package.json`, `.gitignore`, `.env.example`, `vite.config.js`, `server.js`, `server/db.js`, `server/middleware/security.js`.
  - Phase 2: `src/shared/schemes.js`, `src/shared/questions.js` (all 36 States/UTs), `src/shared/eligibility.js`, `server/utils/validate.js`, `server/utils/csv.js`, `server/state/pollState.js`, `server/routes/public.js`, unit & integration tests.
  - Phase 3: Mobile-first `/` flow (`PhoneFlow.jsx`, `PhoneResultStory.jsx`, `SchemeIcon.jsx`, `ProgressBar.jsx`, `useInView.js`) with welcome orbs, directional slide & swipe-back, touch feedback + vibrate, scroll-driven story washes, counting total, tap-to-expand "Why" + portal link, `localStorage` one-per-session guard.
  - Phase 4: Projector `/screen` (`ProjectorScreen.jsx`, `usePollStream.js`, `RollingCounter.jsx`, `ConfettiBurst.jsx`, `QrCorner.jsx`) with SSE + 3s polling fallback, 15s heartbeats, milestone confetti, 20s idle attract mode, and pause toggle.
  - Phase 5: Organiser `/admin` (`AdminPage.jsx`, `server/middleware/adminAuth.js`, `server/routes/admin.js`) with timing-safe PIN auth, signed `HttpOnly` cookies, start/stop/reset, and formula-safe CSV export.
  - Phase 6 & 8: `ErrorBoundary.jsx`, per-route `<title>`, double-submit guard, responsive QR corner, `scripts/loadTest.js`, `tests/load.test.js`, and `runbook.md`.
- **Next:**
  1. Connect your local MySQL / Railway MySQL (`MYSQL_URL`) and configure `ADMIN_PIN` + `ADMIN_SESSION_SECRET`.
  2. Verify the 4 scheme figures below so `verified: false` can be updated to `true` in `src/shared/schemes.js`.
  3. Deploy to Railway (`app` + `mysql`, 1 replica) and run `node scripts/loadTest.js <live-url> TESTLOAD 300`, then follow `runbook.md` on event day.

---

## 5. Open Questions & Verification Tracker

### Scheme Figures Verification (`verified: false` until user confirms)
| Scheme ID | Claimed Benefit / Rule | Source URL | Status |
| :--- | :--- | :--- | :--- |
| `pm-kisan` | ₹6,000/yr in 3 instalments of ₹2,000; excludes income-tax payers & many govt employees | `https://pmkisan.gov.in` | `verified: false` |
| `ab-pmjay` | Health cover up to ₹5 lakh/family/yr; deprivation criteria + extended to all citizens aged 70+ | `https://pmjay.gov.in` | `verified: false` |
| `pmay-g` | ~₹1.2 lakh (plain) / ₹1.3 lakh (hilly/difficult) for rural houseless or kutcha/dilapidated houses | `https://pmayg.nic.in` | `verified: false` |
| `pmsgmb` | ~₹30,000/kW for first 2 kW + ₹18,000 for 3rd kW, up to ~₹78,000 (own roof + electricity) | `https://pmsuryaghar.gov.in` | `verified: false` |

### Open Questions for User
1. Exact **Praxis event date** and expected **audience size** (e.g., 200–400)?
2. Confirm the **5 yearly income bands** (`Below ₹2.5L`, `₹2.5–₹5L`, `₹5–₹8L`, `Above ₹8L`, `Prefer not to say`)?
3. Confirm combining house type + electricity into **Q7 (4 options, 8 taps total)** vs splitting into 2 separate questions (9 taps)?
4. Confirm/verify the **4 scheme figures** above?
5. Preferred default **session code** (e.g., `PRAXIS26`)?

---

## 6. Known Issues & Workarounds
- Local `npm test` uses a mocked DB repository (`tests/*.test.js`) because no `MYSQL_URL` credentials are configured in this workspace; real MySQL queries in `server/db.js` should be smoke-tested once `MYSQL_URL` is set in `.env` or Railway.

---

## 7. Environment Variables Needed (Names Only)
- `MYSQL_URL`
- `ADMIN_PIN`
- `ADMIN_SESSION_SECRET`
- `PORT`
- `NODE_ENV`

---

## 8. Change Log
- **2026-12-07:** Phase 0 completed — authored all 6 root documentation files.
- **2026-12-07:** Phases 1–6 & 8 implemented, plus local 300-phone burst load test (`scripts/loadTest.js`, `tests/load.test.js`) and `runbook.md`.
