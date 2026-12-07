# Project Memory: Subsidy360 Live @ Praxis

## 1. Project Summary
**Subsidy360 Live @ Praxis** is a standalone, no-sign-in web app built for a college economics event (**Praxis**). Attendees scan a QR code on `/`, answer 8 tap-only questions in ~30 seconds, and see a personalised scroll story covering 4 flagship Indian government schemes (`pmsgmb`, `ab-pmjay`, `pm-kisan`, `pmay-g`). Meanwhile, the hall projector (`/screen`) displays live aggregated percentages, an anonymous activity feed, and milestone confetti via Server-Sent Events (SSE). An `/admin` route lets organisers start, stop, reset, and export sessions as CSV without storing any personal data.

---

## 2. Event & Deployment Configuration (Placeholders for User)
| Setting | Value | Notes |
| :--- | :--- | :--- |
| **Event Date** | `<FILL_IN_EVENT_DATE>` | e.g. `2026-12-20` |
| **Expected Audience Size** | `<FILL_IN_AUDIENCE_SIZE>` | e.g. `250–350` |
| **Session Code** | `PRAXIS26` (suggested default) | Confirm or replace before event |
| **Public Railway URL** | `https://<FILL_IN_RAILWAY_DOMAIN>` | Used for QR code and `/screen` |

---

## 3. Key Decisions Made (and Why)
- **Single Repo & Single Node.js Service (`Express + Vite`):** Serving built static files (`dist/`) and `/api/*` from `server.js` eliminates CORS issues and fits cleanly on one Railway container.
- **SSE + 3-Second `/api/stats` Fallback (Projector Only):** Only `/screen` holds persistent SSE connections; phones only make short HTTP requests, keeping 300+ concurrent users lightweight.
- **Single Replica (`1 replica`):** In-memory totals (`pollState`) and SSE client sockets live in Node memory for instant updates and are rebuilt from MySQL `GROUP BY` queries on restart.
- **Railway MySQL (Private Networking):** Uses `mysql2/promise` with parameterized queries via `MYSQL_URL` for zero public egress cost. Railway Hobby ($5/mo, App Sleeping OFF, usage limit set) recommended ~1 week before event.
- **Pure CSS + `IntersectionObserver` Animations:** Avoids heavy JS animation bundles (`transform` & `opacity` only) for 60 fps performance on budget Android phones; scroll progress uses native CSS `animation-timeline: scroll()` with a `requestAnimationFrame` fallback.
- **Shared College Wi-Fi NAT Consideration:** `trust proxy` enabled and `POST /api/answers` rate limit set to 300/min/IP so 200+ phones behind 1–3 college NAT IPs are not blocked, while `/api/admin/login` stays locked at 5 attempts/15min.
- **Dependency-Injected `createApp({ db })` + Real MySQL Test Path:** Standard `npm test` runs fast mocked-DB tests, while `npm run db:init` initializes MySQL tables idempotently and `npm run test:mysql` runs full API integration tests against real MySQL whenever `MYSQL_URL` is configured.
- **Fact-Level Provenance & Split Support Totals:** Every scheme fact in `src/shared/schemes.js` records `sourceUrl`, `sourceType` (`"official"` | `"secondary"`), `checkedOn: "2026-12-07"`, and `verified` (`true` only for confirmed official facts). `PhoneResultStory.jsx` splits **Possible support** into **Per year**, **One-time**, and **Cover (not cash)** so Ayushman Bharat insurance cover is never added to cash totals.
- **Kept Existing 8 Questions Unchanged:** Eligibility rules map strictly to the existing 8 questions without silently adding new questions; gaps requiring extra questions are documented in Open Questions below.

---

## 4. Current Phase & Status
- **Current Phase:** Task 1 (scheme facts, split support totals, event placeholders, `db:init` & `test:mysql`) and Task 2 (`STEP-BY-STEP-GUIDE.md`) complete locally.
- **Status:** Ready for user to verify the 5 `[VERIFY]` scheme facts, fill event/config placeholders, test with local/Railway MySQL, and deploy to Railway following `STEP-BY-STEP-GUIDE.md`.

---

## 5. What Is Done & What Is Next
- **Done:**
  - Phase 0–8 application code, production Vite build, `runbook.md`, and `scripts/loadTest.js`.
  - Updated `src/shared/schemes.js` and `src/shared/eligibility.js` with official verified facts (`checkedOn: "2026-12-07"`), `[VERIFY]` flags (`verified: false`), `calculateSuryaGharSubsidy(kw)`, `getPmaygAssistance(state)` (₹1.30L for NE/HP/UK/J&K/Ladakh; ₹1.20L otherwise), Ayushman 70+ Vay Vandana + low-income worker rule (never `probably_not`), PM-KISAN rules, and PMAY-G rules.
  - Updated `src/components/PhoneResultStory.jsx` and `src/index.css` to label **"Possible support"** and split **Per year**, **One-time**, and **Cover (not cash)**.
  - Added `scripts/dbInit.js` (`npm run db:init`) and `tests/mysql.test.js` (`npm run test:mysql`) plus expanded unit tests in `tests/eligibility.test.js`.
  - Wrote beginner-friendly Windows guide in `STEP-BY-STEP-GUIDE.md` and added event placeholders to `runbook.md` and `memory.md`.
- **Next:**
  1. User reviews the Open Questions & `[VERIFY]` items below.
  2. User follows `STEP-BY-STEP-GUIDE.md` to set up `.env` (never sharing secrets), run `db:init` and `test:mysql`, push to GitHub, deploy to Railway, run `TESTLOAD 300`, and prepare QR posters.

---

## 6. Open Questions & Verification Tracker

### Verified Official Facts vs `[VERIFY]` Items (`checkedOn: "2026-12-07"`)
| Scheme ID | Fact | Value | Source Type | `verified` |
| :--- | :--- | :--- | :--- | :--- |
| `pmsgmb` | Central subsidy | ₹30,000/kW first 2 kW; ₹18,000 additional kW up to 3 kW; capped at ₹78,000 | `official` | `true` |
| `pmsgmb` | Resulting amounts | 1 kW = ₹30,000; 2 kW = ₹60,000; 3 kW+ = ₹78,000 | `official` | `true` |
| `pmsgmb` | Suggested size by consumption | 0–150 → 1–2 kW; 150–300 → 2–3 kW; >300 → >3 kW | `official` | `true` |
| `pmsgmb` | Payment & Eligibility | DBT to bank; Indian citizen, own house/roof suitable for solar, valid electricity connection, no other solar subsidy | `official` | `true` |
| `pmsgmb` | Free electricity | Up to 300 units/month (stated aim, not a guarantee) | `official` | `false` (`[VERIFY]`) |
| `pmsgmb` | Special-category states | North-East, hill states, island UTs may get higher subsidy *(not used)* | `official` | `false` (`[VERIFY]`) |
| `ab-pmjay` | Cover & Who (general) | Up to ₹5 lakh/yr cashless secondary/tertiary hospital care; SECC 2011 & state lists (no self-certification) | `official` | `true` |
| `ab-pmjay` | Who (seniors) & Enrolment | All citizens 70+ from 29 Oct 2024 (Aadhaar age) get Ayushman Vay Vandana card; Aadhaar e-KYC via app/website | `official` | `true` |
| `ab-pmjay` | Seniors in CGHS / ECHS / CAPF | Can choose between existing scheme and PM-JAY | `secondary` | `false` (`[VERIFY]`) |
| `pm-kisan` | Benefit & Requirements | ₹6,000/yr in 3 × ₹2,000 DBT; cultivable land in family's name, e-KYC, Aadhaar-seeded bank account | `official` | `true` |
| `pm-kisan` | Post-1 Feb 2019 land | Land acquired after 1 Feb 2019 under special scrutiny | `official` | `true` |
| `pm-kisan` | Exclusions | Institutional landholders; tax payers; serving/retired govt employees (except Group D/Class IV/MTS); ₹10k+/mo pensioners; MPs/MLAs/ministers/mayors/constitutional posts; practising doctors/engineers/lawyers/CAs/architects | `official` | `false` (`[VERIFY]`) |
| `pmay-g` | Assistance, Phase & Who | ₹1.20L plain / ₹1.30L NE, hill states, J&K, Ladakh, difficult/IAP; FY 2024-25 to 2028-29 (2 crore houses); rural houseless/kutcha from Awaas+ (2024) & SECC 2011 | `official` | `true` |
| `pmay-g` | Exclusions (modified 2024) | Pucca house; member earning > ₹15,000/month; income-tax payers; govt employees | `secondary` | `false` (`[VERIFY]`) |

### Open Questions for User
1. What are the exact **Praxis event date** and **expected audience size**, and do you confirm **`PRAXIS26`** as the session code?
2. Do you confirm the **5 yearly income bands** (`Below ₹2.5L`, `₹2.5–₹5L`, `₹5–₹8L`, `Above ₹8L`, `Prefer not to say`) and keeping **Q7 combined** (4 options = 8 taps total)? *(Note: rules we don't currently ask for include prior solar subsidy & kW size for Surya Ghar, CGHS/ECHS/CAPF for 70+ Ayushman, `> ₹15,000/mo` for PMAY-G, and Group D / ₹10k+ pensioner / constitutional post / professional / post-Feb-2019 land for PM-KISAN).*
3. Once checked on the official portals, which of the **5 `[VERIFY]` items** above should be switched to `verified: true` (or edited)?
4. For urban users marked `Probably not` on PMAY-Gramin, should we leave out PMAY-Urban rupee figures (current behaviour) or provide verified PMAY-Urban details later?

---

## 7. Known Issues & Workarounds
- Local `npm test` skips `tests/mysql.test.js` cleanly when `MYSQL_URL` is not set; once the user sets `MYSQL_URL` in `.env`, running `npm.cmd run db:init` and `npm.cmd run test:mysql` verifies the live MySQL schema and queries.

---

## 8. Environment Variables Needed (Names Only)
- `MYSQL_URL`
- `ADMIN_PIN`
- `ADMIN_SESSION_SECRET` (generate locally with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
- `PORT`
- `NODE_ENV`

---

## 9. Change Log
- **2026-12-07:** Phase 0 completed — authored all 6 root documentation files.
- **2026-12-07:** Phases 1–6 & 8 implemented, plus local 300-phone burst load test (`scripts/loadTest.js`, `tests/load.test.js`) and `runbook.md`.
- **2026-12-07:** Updated `schemes.js`, `eligibility.js`, `PhoneResultStory.jsx`, `index.css`, and `eligibility.test.js` with verified official facts, `[VERIFY]` flags, and split **Possible support** totals; added `db:init` (`scripts/dbInit.js`) and `test:mysql` (`tests/mysql.test.js`); added config placeholders to `runbook.md` and `memory.md`; authored beginner-friendly `STEP-BY-STEP-GUIDE.md`.
