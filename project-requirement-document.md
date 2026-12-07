# Project Requirement Document (PRD): Subsidy360 Live @ Praxis

## 1. Overview, Problem & Goal

### Background
**Subsidy360** (`https://d45171211-web.github.io/SUBSIDY360new/`) is a React + Vite site built by our college team that catalogues 4,670 Indian government schemes. While comprehensive, 4,670 schemes are far too many to walk an audience through during a live college economics event (**Praxis**).

### Problem
In a live hall with 200–400 attendees, passive slides about government schemes feel distant and abstract. Attendees rarely know which flagship schemes actually apply to their own families, and speakers have no real-time visibility into the demographics or scheme relevance of the room.

### Goal & The "Wow" Moment
**Subsidy360 Live @ Praxis** is a standalone, zero-sign-in web app designed for a single shared "wow" moment during the Praxis session:
1. A **QR code** displayed on the hall projector lets attendees join on their phones in under 5 seconds—no app download, no sign-in, no name, no phone number.
2. Each attendee taps through **8 quick questions** (~30 seconds) and lands on a personalised, scroll-driven **"One Family, Four Schemes"** story showing how 4 flagship central schemes relate to their family.
3. Simultaneously, the **hall projector (`/screen`)** updates live like a stadium scoreboard—animated neon bars slide smoothly, a giant counter rolls up (`"247 people have answered"`), anonymous feed items glide in (`"A farmer from Gujarat just joined 🌾"`), and confetti celebrates room milestones (`50`, `100`, `200`, `500` responses).
4. At the end of their personal story, attendees can tap **"Explore all 4,670 schemes on Subsidy360 →"** to jump to the main site.

This app is **completely separate** from the main Subsidy360 repository and **must never modify the main site**.

---

## 2. Target Schemes (Focus Set)

These 4 schemes use the exact same `id` values as the main Subsidy360 site so links and future integrations align cleanly:

| Scheme | Short ID | Projector / Card Colour | Core Benefit (Unverified — see §9) |
| :--- | :--- | :--- | :--- |
| **PM Surya Ghar: Muft Bijli Yojana** (rooftop solar) | `pmsgmb` | Orange / Saffron | Subsidy for rooftop solar (~₹30,000/kW up to 2 kW + ₹18,000 for 3rd kW, up to ~₹78,000) |
| **Ayushman Bharat PM-JAY** (health cover) | `ab-pmjay` | Pink-Red | Health cover up to ₹5 lakh per family per year for secondary/tertiary hospital care |
| **PM-KISAN** (income support for farmers) | `pm-kisan` | Bright Green | ₹6,000/year to eligible landholding farmer families in 3 instalments of ₹2,000 |
| **PMAY-Gramin** (rural housing) | `pmay-g` | Electric Blue / Purple | Financial help to build a pucca house (~₹1.2L plain / ₹1.3L hilly areas) |

> **Important:** Every figure above carries `verified: false` until confirmed by the project owner against the official portals.

---

## 3. Users & Personas

| User | Device & Route | Goal |
| :--- | :--- | :--- |
| **Audience Member** | Mobile phone (`320px+`), `/` | Scan QR, answer 8 tap-only questions in ~30 seconds, see a clear personal story for their family, and optionally explore all 4,670 schemes. |
| **Projector Viewer** | Hall projector (`1920×1080`), `/screen` | See the entire room's live aggregate results from the back of the auditorium with high-contrast dark visuals, live feed, and an always-visible QR code. |
| **Organiser / Admin** | Laptop / tablet, `/admin` | Unlock with server-verified PIN, start/stop/reset event sessions (e.g., `PRAXIS26`), monitor total count, and export anonymised CSV results. |

---

## 4. User Stories & Acceptance Criteria

### 4.1 Audience Flow (`/`)
- **US-1 (Join without friction):** As an audience member, I can scan the QR code and land on a welcome screen that explains the 30-second experience and privacy guarantee ("no sign-in, no name, no phone number"), so I feel safe participating.
  - *AC:* Welcome screen loads cleanly on `320×568` (iPhone SE) without clipping or horizontal scroll; Start button is ≥48px tall and immediately tappable.
- **US-2 (Tap-only questionnaire):** As an audience member, I can answer 8 single-screen questions with large tap targets, a smooth progress bar, and swipe/tap-back navigation, so I never have to fight tiny form controls.
  - *AC:* Every question screen fits on `320×568`; State/UT list is searchable and shows **all** States & UTs (never silently truncated); tap targets ≥48px; pressing Back preserves previous selection.
- **US-3 (Personalised result story):** As an audience member, after submitting my answers, I see a personalised "One Family, Four Schemes" scroll story showing each scheme's status (`You may qualify`, `Probably not`, or `Check on the portal`), plain-language benefit, one-line reason, official portal link, running potential yearly support total, and the mandatory disclaimer.
  - *AC:* No eligibility result is ever shown before all questions are submitted to `POST /api/answers`. Result comes from server-computed `matched_schemes` + shared deterministic rules.
- **US-4 (Room connection & onward journey):** As an audience member, at the end of my result story I see how many people in the room have participated and a prominent button linking to `https://d45171211-web.github.io/SUBSIDY360new/`.
  - *AC:* Button opens main site in a new tab (`rel="noopener noreferrer"`).
- **US-5 (One submission per phone per session):** As an event organiser, I want each phone to submit once per active session so poll results aren't skewed by accidental double-taps.
  - *AC:* After successful submission, `localStorage` stores `{ sessionCode, submitted: true, lastResult }` so refreshing `/` shows the attendee's saved result story rather than letting them re-submit in the same session. Resetting or starting a new session code lets them participate again.
- **US-6 (No active session state):** As an audience member visiting `/` before the organiser starts a session (or after it stops), I see a friendly waiting/closed message instead of a broken form.
  - *AC:* When `GET /api/session/current` returns no active session, `/` shows an informative screen with a retry button (and if the user already has a saved result for the last session, allows viewing it).

### 4.2 Projector Screen (`/screen`)
- **US-7 (Live room scoreboard):** As a viewer in the back of the hall, I can clearly read the 4 scheme percentage bars, live participant counter, and demographic breakdowns at `1920×1080`.
  - *AC:* Minimum ~28px body text at `1920×1080`; every scheme bar shows both colour and scheme name/label; bars animate smoothly as SSE updates arrive.
- **US-8 (Live anonymous feed & milestones):** As a viewer, I see an anonymous real-time feed (e.g., `"A farmer from Gujarat just joined 🌾"`) and celebratory confetti at `50`, `100`, `200`, and `500` responses.
  - *AC:* Feed uses only `occupation`, `state`, and an emoji—never personal data. Confetti triggers once per milestone per session and honours `prefers-reduced-motion`.
- **US-9 (Always-visible QR & attract mode):** As a latecomer, I can always scan the QR code in the corner; when the room is idle for ~20 seconds, an attract mode highlights each scheme and reminds people `"Scan to join!"`.
  - *AC:* QR corner never overlaps primary charts; attract mode automatically yields back to the live view as soon as a new answer arrives.
- **US-10 (Resilience on hall Wi-Fi):** As an organiser, if the SSE stream drops briefly, the screen recovers automatically without losing counts or requiring a manual page reload.
  - *AC:* Client auto-reconnects SSE with backoff and polls `GET /api/stats` every 3 seconds whenever SSE is disconnected.

### 4.3 Organiser Admin (`/admin`)
- **US-11 (Server-verified PIN auth):** As an organiser, I enter a PIN on `/admin` to unlock controls; the PIN is checked against `ADMIN_PIN` on the server and never bundled into frontend code.
  - *AC:* Invalid PIN returns `401` (rate-limited); valid PIN issues an `HttpOnly` signed session cookie.
- **US-12 (Session lifecycle):** As an organiser, I can start a new session with a custom code (e.g., `PRAXIS26`), stop the active session, reset/clear the current session's responses, and see the live response count.
  - *AC:* Only one session can be `is_active = TRUE` at a time. Starting or resetting updates in-memory totals and notifies `/screen` via SSE.
- **US-13 (CSV Export):** As an organiser, I can download all responses for a session as a clean CSV containing only the anonymised stored fields.
  - *AC:* CSV contains `id, session_code, state, area, occupation, income_band, answers_json, matched_schemes, created_at` (or flattened columns for each answer) with no PII and safe CSV formula-injection escaping.

---

## 5. Detailed Phone Flow (`/`)

Total interaction: **Welcome + 8 single-question screens (8 taps) + Result Story**.

| Screen | Prompt | Input Type & Options | Notes |
| :--- | :--- | :--- | :--- |
| **0. Welcome** | *"One Family, Four Schemes"* | Single primary button: **Start (takes 30 sec)** | Lists privacy promise ("No sign-in, no name, no phone number") and scheme icons. |
| **Q1. State / UT** | *"Which State or Union Territory is your family from?"* | Searchable full list of all **28 States + 8 Union Territories** (36 entries, alphabetically sorted, zero truncation). | Quick search input at top + large tappable rows (≥48px). |
| **Q2. Area** | *"Where does your family mainly live?"* | 2 large cards: **Rural (Village / Gram Panchayat)** · **Urban (Town / City)** | Needed for `pmay-g` (rural housing). |
| **Q3. Occupation** | *"What is the main occupation of your family?"* | 7 large tap buttons: **Farmer** · **Worker / Labourer** · **Student** · **Business / Self-employed** · **Salaried** · **Homemaker** · **Other** | Used for `pm-kisan` context and live projector feed. |
| **Q4. Yearly Family Income** | *"What is your family's approximate yearly income?"* | 5 clear bands: **Below ₹2.5 lakh** · **₹2.5 – ₹5 lakh** · **₹5 – ₹8 lakh** · **Above ₹8 lakh** · **Not sure / Prefer not to say** | Gives context for tax/deprivation criteria (exact band thresholds to be confirmed in §9). |
| **Q5. Cultivable Land** | *"Does your family own cultivable agricultural land?"* | **Yes** · **No** | Primary criterion for `pm-kisan`. |
| **Q6. Tax / Govt Employee** | *"Is anyone in your family an income-tax payer or regular government employee?"* | **Yes** · **No** | Key exclusion rule for `pm-kisan` (and context for `ab-pmjay` / `pmay-g`). |
| **Q7. Home & Roof** | *"Which best describes your family's home?"* | 4 tap options:<br>• **Own pucca house with roof & electricity**<br>• **Own pucca house without electricity**<br>• **Kutcha or dilapidated house**<br>• **Rented home / no own house** | Single tap captures both `pmay-g` (kutcha/houseless) and `pmsgmb` (own roof + electricity) without adding an extra screen. |
| **Q8. Senior Citizen (70+)** | *"Is anyone in your family aged 70 or above?"* | **Yes** · **No** | Directly checks the universal 70+ expansion of `ab-pmjay`. |
| **Result Story** | *"Your Family & These 4 Schemes"* | Scroll-driven story: running total header → 4 full-viewport scheme sections (tap card to flip/expand "Why" + official portal link) → Room live count + **"Explore all 4,670 schemes on Subsidy360 →"** + disclaimer. | Submitting Q8 sends `POST /api/answers` and shows loading state until server responds. |

---

## 6. Functional & Non-Functional Requirements

### Functional Requirements
1. **Server-side authority:** Answers are validated against strict allow-lists on the server; eligibility (`You may qualify`, `Probably not`, `Check on the portal`) and `matched_schemes` are computed on the server using the shared module `src/shared/eligibility.js`.
2. **Real-time broadcast:** Each valid `POST /api/answers` updates in-memory aggregates and immediately pushes a `stats` + `feed` event over SSE to all connected `/screen` clients.
3. **Startup recovery:** On server start or restart, in-memory aggregates for the active session are rebuilt from MySQL using `GROUP BY` queries.
4. **Result statuses:** Every scheme card on `/` displays one of 3 statuses (`You may qualify`, `Probably not`, `Check on the portal`), a plain-language benefit, a one-line reason, and the official portal URL.

### Non-Functional Requirements
- **Concurrency & Performance:** Support **300+ concurrent phones** submitting within a 2–5 minute window during the talk while keeping `/screen` latency under ~500 ms on a single Railway Node instance.
- **Mobile-first:** Fully usable from `320×568` upward with zero horizontal overflow, zero clipped modals/cards, and smooth 60 fps animations (`transform`/`opacity` only) even on budget Android devices over 4G.
- **Accessibility:** Minimum `48×48 px` tap targets; colour is never the sole indicator (scheme names + status badges always shown); WCAG AA contrast on text; full `prefers-reduced-motion` support.
- **Privacy:** Zero PII stored in MySQL, logs, or analytics. No names, phone numbers, emails, IP addresses, or device IDs are saved.
- **Data Honesty:** Unverified figures carry `verified: false`; mandatory disclaimer on every result screen: *"This is an awareness tool, not an official eligibility check. Final eligibility is decided by the government department."*

---

## 7. Explicitly Out of Scope
- User accounts, login, OTP, or saving profiles for audience members.
- Storing any personally identifiable information (names, phone numbers, emails, IPs, device fingerprints).
- Issuing official government eligibility decisions or submitting scheme applications.
- Modifying, deploying, or linking data back into the main Subsidy360 GitHub Pages codebase (`SUBSIDY360new`).
- Multilingual UI (Hindi toggle is noted as a potential post-MVP enhancement, not in initial build unless requested).

---

## 8. Event Success Metrics
- **Participation:** ≥ 60% of the room (e.g., 150–250+ submissions out of 200–400 attendees) completes all 8 questions during the live segment.
- **Completion time:** Median flow duration under 45 seconds from QR scan to result story.
- **Reliability:** Zero server crashes or dropped counts on `/screen` throughout the session; 100% of `POST /api/answers` requests succeed (excluding rate-limited spam).
- **Onward engagement:** Measurable outbound clicks on *"Explore all 4,670 schemes on Subsidy360 →"* (can be tracked as a simple anonymous counter or via UTM parameter on the link if desired—no PII).

---

## 9. Open Questions for You
1. **Event Date & Audience Size:** What is the exact date of **Praxis**, and what expected audience size should we size our load test for (e.g., 200–400 people)?
2. **Income Bands:** Are the 5 income bands proposed in §5 (`Below ₹2.5L`, `₹2.5–₹5L`, `₹5–₹8L`, `Above ₹8L`, `Prefer not to say`) right for your audience, or do you want different thresholds (e.g., matching EWS/ration-card slabs like `< ₹1.5L`, `₹1.5–₹3L`, `₹3–₹8L`, `> ₹8L`)?
3. **Q7 Home & Electricity Question:** Is combining house type + roof/electricity into 4 clear options on Q7 (8 taps total) good, or would you prefer splitting it into 2 separate questions (9 taps total)?
4. **Scheme Figures Verification:** Please confirm or correct the 4 scheme figures and eligibility rules in §2 before we lock Phase 2 (`pm-kisan`: ₹6,000/yr; `ab-pmjay`: ₹5L/yr + age 70+; `pmay-g`: ₹1.2L plain / ₹1.3L hilly; `pmsgmb`: ₹30k/kW up to 2 kW + ₹18k for 3rd kW, max ₹78k).
5. **Session Code & Admin PIN:** Do you have a preferred default session code (e.g., `PRAXIS26`) and are there multiple organisers sharing `/admin`?
6. **Hindi Toggle:** Should we keep the initial build English-only (faster, cleaner before the event) or reserve space for a Hindi toggle later?
