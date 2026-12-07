# Design System & Interaction Spec: Subsidy360 Live @ Praxis

## 1. Visual Concept
- **Projector (`/screen`):** *"Live Stadium Scoreboard"* — deep obsidian night canvas with luminous neon-accented scheme bars, crisp tabular numerals, high-contrast labels readable from 25 metres away in a dimly lit auditorium.
- **Audience Phone (`/`):** *"Warm, Daylight Companion"* — shares the exact 4 scheme identities and crisp typography on a clean, friendly light surface (`#F8FAFC`) that transforms into subtle scheme-tinted washes as the attendee scrolls through their personal story.
- **Organiser Admin (`/admin`):** *"Calm Control Room"* — clean neutral slate UI with deliberate spacing, clear destructive confirmations, and zero visual noise.

---

## 2. Colour Tokens & Contrast Verification

### Projector Dark Theme (`/screen`)
| Token | Hex | Usage | Contrast Check |
| :--- | :--- | :--- | :--- |
| `--bg-dark` | `#070B14` | Root canvas | — |
| `--surface-dark` | `#111827` | Cards, feed panel, QR corner | — |
| `--surface-dark-2` | `#1E293B` | Bar tracks, borders | — |
| `--text-dark-primary` | `#F8FAFC` | Headings, counter, scheme names | **17.4:1** on `#111827` (AAA) |
| `--text-dark-muted` | `#CBD5E1` | Subtitles, axis labels, feed timestamps | **11.5:1** on `#111827` (AAA) |

### Phone & Admin Light Theme (`/`, `/admin`)
| Token | Hex | Usage | Contrast Check |
| :--- | :--- | :--- | :--- |
| `--bg-light` | `#F8FAFC` | Root mobile canvas | — |
| `--surface-light` | `#FFFFFF` | Question buttons, scheme cards | — |
| `--border-light` | `#E2E8F0` | Card & input borders | — |
| `--text-light-primary` | `#0F172A` | Headings, button labels | **17.9:1** on `#FFFFFF` (AAA) |
| `--text-light-muted` | `#475569` | Helper text, disclaimers | **7.5:1** on `#FFFFFF` (AAA) |
| `--accent-primary` | `#0F172A` | Primary CTA background (white text `#FFFFFF`) | **17.9:1** (AAA) |

### The 4 Scheme Colours
Each scheme has a **Neon** tone (used on dark `/screen` fills & glows) and a **Readable Text / Tint** tone (used for WCAG AA text and soft washes on light `/`):

| Scheme ID | Name | Neon Fill (Dark `/screen` & Badges) | Text / Accent on Light (`#FFFFFF`) | Soft Wash (Phone Scroll BG) | Contrast (Text on `#FFFFFF`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `pmsgmb` | PM Surya Ghar | `#FF8A00` (Orange / Saffron) | `#B45309` | `#FFF7ED` | **5.0:1** (AA) |
| `ab-pmjay` | Ayushman Bharat PM-JAY | `#FF3B7F` (Pink-Red) | `#BE185D` | `#FDF2F8` | **6.1:1** (AA) |
| `pm-kisan` | PM-KISAN | `#10E58B` (Bright Green) | `#047857` | `#ECFDF5` | **5.5:1** (AA) |
| `pmay-g` | PMAY-Gramin | `#7C5CFF` (Electric Blue / Purple) | `#5B21B6` | `#F5F3FF` | **8.4:1** (AAA) |

> **Accessibility Rule:** On `/screen`, bar percentage text (`#FFFFFF` or `#070B14`) sits on high-contrast pill badges or directly on `#111827`, never relying on bright neon text over bright neon fill. Every scheme is always identified by **Name + Icon + Colour**.

---

## 3. Typography & Type Scale

**Google Fonts:**
- **Display & Headings:** `Plus Jakarta Sans` (Weights 600, 700, 800) — warm, modern geometric sans.
- **Body & UI:** `Inter` (Weights 400, 500, 600) — crisp legibility at small mobile sizes.
- **Counters & Percentages:** `JetBrains Mono` (Weights 600, 700) with `font-variant-numeric: tabular-nums` so rolling numbers never jitter horizontally.

### Scale: Phone (`/`, `320px+`)
- Hero Title: `clamp(1.75rem, 6vw, 2.25rem)` (28px–36px), weight 800, line-height 1.15
- Question Heading: `clamp(1.375rem, 5vw, 1.625rem)` (22px–26px), weight 700
- Tap Option Label: `1.0625rem` (17px), weight 600
- Body / Reason: `1rem` (16px), line-height 1.5
- Disclaimer / Caption: `0.875rem` (14px), line-height 1.45

### Scale: Projector (`/screen`, `1920×1080`)
- Live Counter Number: `7.5rem` (120px), weight 800, tabular numerals
- Counter Subtitle (`"people have answered"`): `2.25rem` (36px), weight 600
- Scheme Name on Bar: `2.125rem` (34px), weight 700
- Scheme Percentage: `2.5rem` (40px), weight 700
- Body / Feed Items / Split Labels: `1.75rem` (28px minimum at 1080p)
- Corner QR Caption: `1.5rem` (24px), weight 600

---

## 4. Wireframes

### 4.1 Phone Screens (`/`, `320×568` safe)

#### Screen 0: Welcome
```text
+----------------------------------+
|  [Floating 4-colour ambient bg]  |
|                                  |
|   Subsidy360 Live @ Praxis       |
|                                  |
|   One Family,                    |
|   Four Schemes                   |
|                                  |
|   [☀️]  [❤️]  [🌾]  [🏠]         |
|                                  |
|   Find out in 30 seconds which   |
|   central schemes may help       |
|   your family.                   |
|                                  |
|   • No sign-in                   |
|   • No name or phone number      |
|                                  |
|  +----------------------------+  |
|  |     Start (30 seconds)     |  |  <- >= 52px tall, soft pulse
|  +----------------------------+  |
+----------------------------------+
```

#### Screens Q1–Q8: Tap Questions (e.g., Q1 & Q5)
```text
+----------------------------------+
| [<- Back]               1 of 8   |
| [====------------------------]   |  <- smooth scaleX progress bar
|                                  |
| Which State or Union Territory   |
| is your family from?             |
|                                  |
| +------------------------------+ |
| | 🔍 Search state or UT...     | |
| +------------------------------+ |
| +------------------------------+ |
| | Andhra Pradesh               | |  <- >= 48px tap rows
| +------------------------------+ |
| | Arunachal Pradesh            | |  <- ALL 36 rendered (no slice)
| +------------------------------+ |
| | Assam                        | |
| +------------------------------+ |
|   ...                            |
+----------------------------------+

+----------------------------------+
| [<- Back]               5 of 8   |
| [=================-----------]   |
|                                  |
| Does your family own             |
| cultivable agricultural land?    |
|                                  |
|                                  |
| +------------------------------+ |
| |  Yes                     [✓] | |  <- press scale + fill + pop
| +------------------------------+ |
|                                  |
| +------------------------------+ |
| |  No                          | |
| +------------------------------+ |
+----------------------------------+
```

#### Screen 9: Scroll-Driven Result Story (`/`)
```text
+----------------------------------+
| [==== scroll progress bar =====] |  <- sticky thin top bar
| Potential support: ₹ 6,000 / yr  |  <- sticky animated counter
+----------------------------------+
|  (Full-height section, 1/scheme) |
|  [Soft scheme tint background]   |
|                                  |
|         [Animated Icon]          |
|         PM-KISAN                 |
|     [ You may qualify ]          |
|                                  |
|   ₹6,000 per year in 3 equal     |
|   instalments of ₹2,000          |
|                                  |
|   [ Tap card for "Why" & link ]  |
|     -> expands/flips to show:    |
|     "Your family owns land..."   |
|     "Official portal ->"         |
|                                  |
|         Scroll for next ↓        |
+----------------------------------+
  ... repeats for all 4 schemes ...
+----------------------------------+
|  You are 1 of 247 people here    |
|  today at Praxis!                |
|                                  |
|  +----------------------------+  |
|  | Explore all 4,670 schemes  |  |
|  |     on Subsidy360 ->       |  |
|  +----------------------------+  |
|                                  |
|  Disclaimer: This is an          |
|  awareness tool, not an official |
|  eligibility check. Final        |
|  eligibility is decided by the   |
|  government department.          |
+----------------------------------+
```

### 4.2 Projector Screen (`/screen`, `1920×1080`)
```text
+-----------------------------------------------------------------------+
| SUBSIDY360 LIVE @ PRAXIS          [LIVE ●]           Session: PRAXIS26 |
+------------------------------------+----------------------------------+
|                                    |                                  |
|   247                              |  LIVE ACTIVITY                   |
|   people have answered             |  +----------------------------+  |
|                                    |  | 🌾 A farmer from Gujarat   |  |
|  MAY QUALIFY IN THIS ROOM          |  |    just joined             |  |
|                                    |  +----------------------------+  |
|  ☀️ PM Surya Ghar            64%   |  | 🎓 A student from Bihar    |  |
|  [█████████████████░░░░░░░░░]      |  |    just joined             |  |
|                                    |  +----------------------------+  |
|  ❤️ Ayushman Bharat PM-JAY   41%   |  | 💼 Self-employed from MH   |  |
|  [███████████░░░░░░░░░░░░░░░]      |  |    just joined             |  |
|                                    |  +----------------------------+  |
|  🌾 PM-KISAN                 28%   |                                  |
|  [███████░░░░░░░░░░░░░░░░░░░]      |  ROOM BREAKDOWN                   |
|                                    |  Rural 44%  |  Urban 56%         |
|  🏠 PMAY-Gramin              15%   |  [███████████|██████████████]    |
|  [████░░░░░░░░░░░░░░░░░░░░░░]      |                                  |
|                                    |  Top: Student 48%, Salaried 22%  |
|                                    |                                  |
|                                    |             +------------------+ |
|                                    |             | [QR] Scan to     | |
|                                    |             |      join!       | |
|                                    |             |   .../praxis     | |
+------------------------------------+-------------+------------------+
```

### 4.3 Admin Page (`/admin`)
```text
+---------------------------------------------------+
|  Subsidy360 Live — Organiser Admin                |
+---------------------------------------------------+
|  [ PIN Login Card (when unauthenticated) ]        |
|  Enter Organiser PIN: [ •••••• ]   [ Unlock ]     |
+---------------------------------------------------+
|  [ Dashboard (when unlocked) ]                    |
|  Active Session: PRAXIS26   Status: ● LIVE        |
|  Total Responses: 247                             |
|                                                   |
|  Start / Switch Session:                          |
|  [ PRAXIS26        ]  [ Start Session ]           |
|                                                   |
|  Controls:                                        |
|  [ Stop Session ]   [ Reset Session Data ]        |
|                                                   |
|  Export:                                          |
|  [ Download Anonymised CSV ]                      |
+---------------------------------------------------+
```

---

## 5. Components
- **`ProgressBar`:** Uses `transform: scaleX(progress)` from `transform-origin: left`, never animating `width`.
- **`TapOptionButton`:** Full-width (`min-height: 52px`), left-aligned label, right checkmark indicator, active press animation.
- **`SchemeResultCard`:** Full-height scroll section (`min-height: calc(100svh - 72px)`, capped safely so nothing overflows `568px` height), status pill (`You may qualify` / `Probably not` / `Check on the portal`), animated icon, plain-language benefit, tap-to-flip/expand detail drawer with `"Why"` + verified/official portal link.
- **`LiveSchemeBar` (`/screen`):** Full-width track (`#1E293B`) with GPU-scaled fill bar (`transform: scaleX(pct)`), neon glow pulse when value increments.
- **`RollingCounter` (`/screen`):** Renders each digit in a fixed-height masked column that translates vertically (`translateY`) as digits change.
- **`FeedList` (`/screen`):** Fixed max 5 visible anonymous cards; newest slides down at top while oldest fades out.
- **`QrCorner` (`/screen`):** High-contrast white card in bottom-right containing crisp SVG QR code + short domain URL.

---

## 6. Motion & Interactive/Scroll Animations Specification

### Technique & Bundle Budget
- **Pure CSS transitions/keyframes + `IntersectionObserver`** (plus CSS `animation-timeline: view()` as optional progressive enhancement).
- **No heavy JS animation library** (skipping Framer Motion saves ~35–45 KB gzipped and avoids JS main-thread layout work on budget phones).
- **Only `transform` and `opacity`** are animated across all continuous/scroll/interactive effects.
- **Confetti on `/screen`:** Lightweight `<canvas>` burst (under ~80 lines, zero external dependency) triggered only at milestones `50`, `100`, `200`, `500`.

### Per-Page Animation Matrix

| Page & Element | What Moves | Trigger | Duration & Easing | Reduced-Motion Version |
| :--- | :--- | :--- | :--- | :--- |
| **`/` Welcome: Title, list, icons** | `translateY(18px) -> 0`, `opacity: 0 -> 1` (staggered 80ms apart) | Mount | `450ms cubic-bezier(0.22, 1, 0.36, 1)` | Instant visible (`opacity: 1`, no translate) |
| **`/` Welcome: Ambient background** | 4 soft blurred colour orbs drift gently (`translate3d`) | Continuous loop | `14s ease-in-out infinite alternate` | Static subtle gradient |
| **`/` Welcome: Start button** | Soft outer ring `scale(1 -> 1.04)` + `opacity` | Continuous loop | `2.2s ease-in-out infinite` | Static button (no pulse) |
| **`/` Questions: Slide transition** | Current exits `translateX(-24px)`, `opacity: 0`; Next enters `translateX(24px) -> 0`, `opacity: 1` (reversed on Back/swipe-right) | Answer tap / Back / horizontal swipe (`> 50px`) | `260ms cubic-bezier(0.22, 1, 0.36, 1)` | Instant swap or `120ms` opacity fade |
| **`/` Questions: Tap button** | `scale(0.97)` press, background fill tint, checkmark `scale(0.5 -> 1)` pop + `navigator.vibrate?.(12)` | Touch / click | `160ms ease-out` | Instant colour change, no scale/vibrate |
| **`/` Questions: Progress bar** | `scaleX(step / 8)` | Step change | `300ms cubic-bezier(0.22, 1, 0.36, 1)` | Instant width/scale jump |
| **`/` Result Story: Scroll progress bar** | `scaleX(scrollRatio)` | Scroll (throttled via `requestAnimationFrame`) | Continuous | Hidden or static step indicator |
| **`/` Result Story: Scheme section & wash** | Card `translateY(28px) -> 0`, `opacity: 0 -> 1`; background wash `opacity: 0 -> 1` | `IntersectionObserver` (`threshold: 0.35`) | `500ms cubic-bezier(0.22, 1, 0.36, 1)` | Always visible (`opacity: 1`, `translateY(0)`) |
| **`/` Result Story: Scheme SVG icons** | `pmsgmb`: sun rises (`translateY`); `ab-pmjay`: heartbeat pulse (`scale`); `pm-kisan`: crop grows (`scaleY`); `pmay-g`: roof/walls rise (`translateY`/`opacity`) | Section enters view (`IntersectionObserver`) | `700ms–1100ms ease-out` (1 cycle or calm settle) | Static icon |
| **`/` Result Story: Running yearly total** | Counts up smoothly (`requestAnimationFrame` over `500ms`) as each qualifying card enters view | Qualifying scheme enters view | `500ms ease-out` | Updates immediately to new sum |
| **`/` Result Story: Card tap expand** | Card detail panel expands (`opacity` + `translateY`) or flips (`rotateY` / clean crossfade) | Tap card | `280ms ease-out` | Instant expand, no 3D flip |
| **`/` Desktop hover (`@media (hover: hover)`)** | Buttons & cards lift `translateY(-2px)` + subtle shadow/glow | Pointer hover | `180ms ease-out` | Colour border change only |
| **`/screen` Background gradient** | Slow subtle shift (`transform: translate3d` on oversized gradient layer) | Continuous | `24s ease-in-out infinite alternate` | Static dark gradient |
| **`/screen` Live bars** | `scaleX(pct)` + brief glow (`opacity` halo pulse) when scheme count increases | SSE `update` | `550ms cubic-bezier(0.22, 1, 0.36, 1)` | Immediate `scaleX` jump, no glow pulse |
| **`/screen` Rolling counter** | Digit columns slide vertically (`translateY(-N * 1em)`) | SSE `update` | `450ms cubic-bezier(0.22, 1, 0.36, 1)` | Instant digit update |
| **`/screen` Feed items** | New card enters `translateY(-20px) -> 0`, `opacity: 0 -> 1`; 6th item fades out | SSE `update` | `350ms ease-out` | Instant list prepend |
| **`/screen` Milestone confetti** | Canvas burst from left/right edges | `totalCount` crosses `50, 100, 200, 500` | `2.8s` particle fall | Subtle static milestone banner for 3s (no confetti) |
| **`/screen` Attract Mode** | Spotlight card cycles through the 4 schemes every 5s + `"Scan to join!"` pulse | 20s with no new answers | `450ms` crossfade | Still banner `"Scan QR to join"` without cycling motion |
| **`/admin` Controls** | Button press `scale(0.98)`, green checkmark fade on save, count pop | Click / API success | `180ms ease-out` | Instant text badge |

---

## 7. Exact Copy (Simple English)

- **Welcome Headline:** `One Family, Four Schemes`
- **Welcome Subhead:** `Find out in 30 seconds which central government schemes may help your family.`
- **Welcome Privacy Bullets:** `No sign-in · No name · No phone number`
- **Welcome CTA:** `Start (30 seconds)`
- **Questions:**
  1. `Which State or Union Territory is your family from?` (Search placeholder: `Type to filter state or UT...`)
  2. `Where does your family mainly live?` (`Rural (Village)` / `Urban (Town or City)`)
  3. `What is the main occupation of your family?` (`Farmer` / `Worker or labourer` / `Student` / `Business or self-employed` / `Salaried` / `Homemaker` / `Other`)
  4. `What is your family's approximate yearly income?` (`Below ₹2.5 lakh` / `₹2.5 – ₹5 lakh` / `₹5 – ₹8 lakh` / `Above ₹8 lakh` / `Prefer not to say`)
  5. `Does your family own cultivable agricultural land?` (`Yes` / `No`)
  6. `Is anyone in your family an income-tax payer or regular government employee?` (`Yes` / `No`)
  7. `Which best describes your family's home?` (`Own pucca house with roof & electricity` / `Own pucca house without electricity` / `Kutcha or dilapidated house` / `Rented home or no own house`)
  8. `Is anyone in your family aged 70 or above?` (`Yes` / `No`)
- **Result Status Labels:**
  - `You may qualify`
  - `Probably not`
  - `Check on the portal`
- **Mandatory Result Disclaimer:**
  `This is an awareness tool, not an official eligibility check. Final eligibility is decided by the government department.`
- **End CTA:** `Explore all 4,670 schemes on Subsidy360 →`
- **Projector Headings:**
  - Header: `Subsidy360 Live @ Praxis`
  - Counter suffix: `people have answered`
  - Bars title: `Room Eligibility Snapshot`
  - Feed title: `Live from the Hall`
  - Attract mode banner: `Scan the QR code to see your family's 4 schemes!`
