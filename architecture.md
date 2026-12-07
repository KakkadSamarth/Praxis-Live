# Architecture: Subsidy360 Live @ Praxis

## 1. High-Level System Diagram

```mermaid
flowchart LR
    Phones["Audience Phones (/)<br/>HTTPS POST /api/answers"] --> Express["Express + Static Vite App<br/>Single Node.js Service (1 Replica)"]
    Admin["Organiser (/admin)<br/>HTTPS + HttpOnly Cookie"] --> Express
    Express -->|"Parameterized SQL<br/>(mysql2/promise)"| MySQL[("Railway MySQL<br/>Private Network (MYSQL_URL)")]
    Express -->|"In-Memory Aggregates<br/>Rebuilt on Startup"| Cache["Session Totals &<br/>Recent Feed Buffer"]
    Cache -->|"SSE (GET /api/stream)<br/>+ 15s Heartbeat"| Screen["Hall Projector (/screen)<br/>EventSource + 3s Poll Fallback"]
```

### Why This Architecture
- **One Node.js service** serves both the Vite-built React bundle (`dist/`) and `/api/*`, eliminating CORS headaches and keeping Railway hosting within a single app container.
- **Phones hold zero persistent connections.** A phone makes at most 2 quick HTTP calls (`GET /api/session/current`, `POST /api/answers`), keeping concurrency cheap for 300+ phones.
- **Only `/screen` holds an SSE stream** (typically 1–3 browser tabs). Updates are pushed from server memory in sub-millisecond time without polling MySQL on every tick.

---

## 2. Repository Folder Structure

```text
polling/
├── .env.example                  # Template env vars (MYSQL_URL, ADMIN_PIN, etc.)
├── .gitignore                    # Excludes .env, node_modules, dist, logs
├── package.json                  # Scripts: dev, build, start, test
├── vite.config.js                # Vite config + dev proxy to Express
├── index.html                    # Root HTML shell with Google Fonts
├── server.js                     # Express entrypoint (API, SSE, static dist/)
├── server/
│   ├── db.js                     # mysql2 pool, schema init, startup aggregation
│   ├── middleware/
│   │   ├── rateLimit.js          # Per-route express-rate-limiters
│   │   ├── adminAuth.js          # Signed HttpOnly cookie verification for /admin
│   │   └── security.js           # Security headers & error handler
│   ├── routes/
│   │   ├── public.js             # health, session/current, answers, stats, stream
│   │   └── admin.js              # login, session start/stop/reset, export.csv
│   ├── state/
│   │   └── pollState.js          # In-memory totals, recent feed, SSE client registry
│   └── utils/
│       ├── validate.js           # Strict allow-list validation for POST /api/answers
│       └── csv.js                # Safe CSV serialization (formula-injection guard)
├── src/
│   ├── main.jsx                  # React router setup (/, /screen, /admin)
│   ├── index.css                 # Design tokens, base styles, keyframes, reduced-motion
│   ├── shared/
│   │   ├── schemes.js            # Single source of truth for the 4 schemes & sources
│   │   ├── eligibility.js        # Deterministic rules shared by server & client
│   │   └── questions.js          # States/UTs (all 36), occupations, income bands, Qs
│   ├── components/
│   │   ├── ErrorBoundary.jsx
│   │   ├── ProgressBar.jsx
│   │   ├── SchemeIcon.jsx        # Animated SVGs (solar, heart, crop, house)
│   │   └── QrCorner.jsx          # Reusable QR + short URL overlay for /screen
│   ├── pages/
│   │   ├── PhoneFlow.jsx         # / — Welcome, 8-tap flow, Scroll Result Story
│   │   ├── ProjectorScreen.jsx   # /screen — Live bars, counter, feed, confetti, attract
│   │   └── AdminPage.jsx         # /admin — PIN login, session controls, CSV download
│   └── hooks/
│       ├── usePollStream.js      # SSE client + automatic 3s GET /api/stats fallback
│       └── useInView.js          # Lightweight IntersectionObserver hook
├── tests/
│   ├── eligibility.test.js       # Unit tests for every scheme rule & edge case
│   ├── validate.test.js          # Input validation & rejection tests
│   └── api.test.js               # Integration smoke tests for API endpoints
├── project-requirement-document.md
├── architecture.md
├── rules.md
├── phases.md
├── design.md
└── memory.md
```

---

## 3. API Specification

All API routes live under `/api/*`. Responses use `application/json` (except SSE and CSV).

| Method & Path | Auth | Rate Limit | Request Body / Query | Success Response | Error Responses |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /api/health` | Public | None (or generous 120/min) | — | `200 { "ok": true, "db": "up", "activeSession": "PRAXIS26" \| null }` | `503 { "ok": false, "db": "down" }` |
| `GET /api/session/current` | Public | 60/min/IP | — | `200 { "active": true, "code": "PRAXIS26" }` or `{ "active": false, "code": null }` | `500` on DB error |
| `POST /api/answers` | Public | 15/min/IP | `{ sessionCode, state, area, occupation, incomeBand, answers: { cultivableLand, taxOrGovt, homeType, senior70Plus } }` | `201 { "ok": true, "sessionCode": "PRAXIS26", "results": [...], "totalCount": 248 }` | `400` invalid field;<br>`409` session inactive/mismatch;<br>`429` rate-limited |
| `GET /api/stats` | Public | 60/min/IP | Optional `?session=CODE` (defaults to active or latest session) | `200 { "sessionCode": "PRAXIS26", "isActive": true, "totalCount": 248, "schemeCounts": { "pmsgmb": 90, ... }, "areaCounts": { "rural": 110, "urban": 138 }, "occupationCounts": { ... }, "recentFeed": [...] }` | `404` if no session exists |
| `GET /api/stream` | Public | 10/min/IP | — | `200 text/event-stream`: initial `snapshot` event, then `update` events on new answers & `session` events on start/stop/reset | `503` if max stream cap reached |
| `POST /api/admin/login` | Public | 5/15min/IP | `{ "pin": "..." }` | `200 { "ok": true }` + `Set-Cookie: admin_token=...; HttpOnly; SameSite=Strict; Path=/api/admin` | `401 { "error": "Invalid PIN" }`; `429` locked out |
| `POST /api/admin/session/start` | Admin cookie | 20/min | `{ "code": "PRAXIS26" }` | `200 { "ok": true, "code": "PRAXIS26", "isActive": true }` | `400` bad code; `401` unauth |
| `POST /api/admin/session/stop` | Admin cookie | 20/min | `{}` | `200 { "ok": true, "isActive": false }` | `401` unauth; `404` no active session |
| `POST /api/admin/session/reset` | Admin cookie | 10/min | `{ "code": "PRAXIS26" }` (optional, defaults to current) | `200 { "ok": true, "deletedCount": 42 }` | `401` unauth; `404` session not found |
| `GET /api/admin/export.csv` | Admin cookie | 10/min | Optional `?code=PRAXIS26` | `200 text/csv; attachment; filename="subsidy360-PRAXIS26.csv"` | `401` unauth; `404` no session |

> **Note:** `POST /api/answers` returns the attendee's server-computed `results` array directly in the `201` response so the phone never relies on client-side matching for authority, and `GET /api/stats` **never** returns raw `responses` rows.

---

## 4. Database Schema & Startup Rebuild

### Tables (MySQL 8+)

```sql
CREATE TABLE IF NOT EXISTS sessions (
  code VARCHAR(20) PRIMARY KEY,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS responses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  session_code VARCHAR(20) NOT NULL,
  state VARCHAR(40) NOT NULL,
  area ENUM('rural','urban') NOT NULL,
  occupation VARCHAR(20) NOT NULL,
  income_band VARCHAR(20) NOT NULL,
  answers JSON NOT NULL,
  matched_schemes JSON NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_responses_session (session_code),
  CONSTRAINT fk_responses_session
    FOREIGN KEY (session_code) REFERENCES sessions(code)
    ON DELETE CASCADE
);
```

### In-Memory Totals Rebuild on Startup
On boot (`server/db.js` → `rebuildPollState()`):
1. Query `sessions` for `is_active = TRUE` (fallback to most recently created session if none is active so `/screen` still displays the last session's scoreboard after a restart).
2. Run aggregated `GROUP BY` queries for that `session_code`:
   - `COUNT(*)` for `totalCount`
   - `SELECT area, COUNT(*) AS cnt FROM responses WHERE session_code = ? GROUP BY area`
   - `SELECT occupation, COUNT(*) AS cnt FROM responses WHERE session_code = ? GROUP BY occupation`
   - Scheme counts via `JSON_TABLE` (MySQL 8) or a single lightweight scan of `matched_schemes` column only (`SELECT matched_schemes FROM responses WHERE session_code = ?`)—for 500–2,000 rows, scanning one JSON column on boot takes <15 ms and works across all MySQL 5.7/8.0 variants without version-specific `JSON_TABLE` quirks.
   - `SELECT occupation, state, created_at FROM responses WHERE session_code = ? ORDER BY id DESC LIMIT 12` to pre-populate the projector's anonymous recent feed.
3. Store the resulting object in `pollState`. Every subsequent `POST /api/answers` inserts into MySQL first; only after the `INSERT` commits does `pollState` increment in memory and broadcast via SSE.

---

## 5. Server-Sent Events (SSE) & Fallback Design

- **Headers:** `Content-Type: text/event-stream`, `Cache-Control: no-cache, no-transform`, `Connection: keep-alive`, `X-Accel-Buffering: no` (prevents reverse-proxy buffering on Railway).
- **Initial Payload:** Immediately upon `GET /api/stream` connection, send `event: snapshot\ndata: <full stats JSON>\n\n`.
- **Incremental Updates:** On every accepted `POST /api/answers`, broadcast `event: update\ndata: { totalCount, schemeCounts, areaCounts, occupationCounts, feedItem }\n\n` to all connected clients.
- **Session Control Events:** When `/admin` starts, stops, or resets a session, broadcast `event: snapshot\ndata: <fresh stats JSON>\n\n` so `/screen` immediately reflects the new state.
- **Heartbeat:** Every **15 seconds**, send `: heartbeat\n\n` (SSE comment) to keep Railway's proxy connection alive and detect dead sockets.
- **Client Reconnect & Polling Fallback:**
  - `EventSource` natively reconnects when dropped.
  - In `usePollStream.js`, if `EventSource` enters `onerror` / `CONNECTING` for more than 2 seconds, start a `setInterval` polling `GET /api/stats` every **3 seconds** until the SSE stream emits a fresh `open` / `snapshot` event, then stop polling.
- **Connection Cap:** Cap SSE connections at e.g. 25 simultaneous listeners (`503` beyond that) so accidental misbehaving tabs cannot exhaust file descriptors.

---

## 6. Railway Deployment Setup

- **Services:** Two services in one Railway project:
  1. `app` (Node.js connected to the GitHub repo for auto-deploy)
  2. `mysql` (Railway one-click MySQL template)
- **Private Networking:** `app` reads `MYSQL_URL` injected from the `mysql` service's private Railway URL (`mysql://...railway.internal:3306/...`) to avoid public egress latency and costs.
- **Build & Start:**
  - Build command: `npm run build` (runs `vite build` → outputs to `dist/`)
  - Start command: `node server.js`
  - **Replicas:** Strictly **1 replica** (required because `pollState` and SSE client sockets live in process memory).
- **Environment Variables:**
  - `MYSQL_URL` — Railway private MySQL connection string
  - `ADMIN_PIN` — Organiser PIN checked server-side
  - `ADMIN_SESSION_SECRET` — Random 32+ byte secret for signing admin cookies (falls back to HMAC derived from `ADMIN_PIN` + boot salt if omitted, though explicit secret is recommended)
  - `PORT` — Injected by Railway (default `3000` locally)
  - `NODE_ENV` — `production` on Railway
- **Plan & Sleep Behaviour:**
  - Development: Railway Free / Trial plan.
  - Event month: Railway **Hobby ($5/month)** plan with **App Sleeping disabled** (or always-on) for the `app` and `mysql` services on event day so the first QR scan never hits a cold-start delay.

---

## 7. Security Design

1. **Allow-list Input Validation:** `POST /api/answers` rejects any request whose `state`, `area`, `occupation`, `incomeBand`, or `answers.*` values are not exact matches in `src/shared/questions.js`. Unknown keys are ignored; invalid types return `400`.
2. **SQL Injection Prevention:** `mysql2/promise` with `?` parameterized placeholders everywhere. Zero string concatenation in SQL.
3. **Server-Side Eligibility:** Client cannot submit `matched_schemes`; the server always computes matches from validated answers.
4. **Rate Limiting (`express-rate-limit`):**
   - `POST /api/answers`: 15 requests/minute per IP (generous enough for shared college Wi-Fi NAT where dozens of phones share 1 public IP! Wait—important check: at a college event, **200+ phones may share 1–3 college Wi-Fi NAT IPs**! So `POST /api/answers` rate limit MUST account for shared hall Wi-Fi NAT: either set a higher per-IP burst limit like `300/min` OR tune `express-rate-limit` + payload validation + admin kill switch. Let's make sure `trust proxy` is configured properly on Railway AND the per-IP limit for `POST /api/answers` is calibrated for shared hall NAT, e.g. `120 requests / 10 seconds` or `300 requests / minute`, while `POST /api/admin/login` stays strict at `5 attempts / 15 minutes`!).
5. **Admin Auth:** PIN verified using `crypto.timingSafeEqual` against `process.env.ADMIN_PIN`. Signed `HttpOnly`, `SameSite=Strict`, `Secure` (in production) cookie authenticates subsequent `/api/admin/*` calls.
6. **Headers & CORS:** Same-origin serving means CORS isn't needed in production; set `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and a tight Content-Security-Policy allowing `'self'` + Google Fonts.
7. **CSV Export Safety:** Prefix any cell starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'` before quoting so Excel/Sheets cannot execute formulas.

---

## 8. Failure Modes & Mitigations

| Failure Mode | Impact | System Behaviour & Mitigation |
| :--- | :--- | :--- |
| **Server restarts mid-event** | Brief ~2–5s blip; SSE disconnects | MySQL keeps all rows. On boot, `rebuildPollState()` restores exact counts via `GROUP BY`. `/screen` auto-reconnects SSE (and polls `/api/stats` every 3s during the blip). |
| **MySQL asleep or slow** | `POST /api/answers` latency spikes | Railway Hobby disables sleep; `GET /api/health` is pinged 1 hour before event to warm pool. `mysql2` pool uses `connectionLimit: 10` and `connectTimeout: 5000`; UI shows gentle retry button on 5xx. |
| **Hall Wi-Fi drops on a phone** | Phone fails to submit Q8 | Answers stay in component state; phone displays *"Couldn't reach the server — tap to retry"* without losing the user's 8 answers. |
| **Hall Wi-Fi drops on projector** | SSE stream freezes | `usePollStream` switches to 3s polling fallback and shows a subtle non-intrusive status dot in a corner until SSE reconnects. |
| **Shared College Wi-Fi NAT** | 200 phones appear from 1–2 public IPs | Express sets `app.set('trust proxy', 1)` and `POST /api/answers` rate limit is tuned for shared NAT bursts (e.g., 300/min/IP) while keeping strict body validation and `5/15min` limit on `/admin/login`. |
| **Spam / Bot flooding** | Skewed counts | Strict schema validation, `localStorage` soft guard on normal phones, rate limit ceiling, and `/admin` can stop/reset session in 1 click. |
