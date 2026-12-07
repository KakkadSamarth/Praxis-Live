# Event-Day Runbook: Subsidy360 Live @ Praxis

Follow this checklist so any organiser can run the live poll smoothly on event day.

---

## 0. Event & Deployment Details (Fill In Before Event)

| Setting | Value | Notes |
| :--- | :--- | :--- |
| **Event Date** | `<FILL_IN_EVENT_DATE>` | e.g., `2026-12-20` |
| **Expected Audience Size** | `<FILL_IN_AUDIENCE_SIZE>` | e.g., `250–350` (helps gauge load test count) |
| **Session Code** | `PRAXIS26` | Suggested default (3–20 chars, `A–Z`, `0–9`, `-`, `_`) |
| **Public Railway URL** | `https://<FILL_IN_RAILWAY_DOMAIN>` | Used for the QR code & projector `/screen` |

---

## 1. Deployment Summary (Railway)
- **Services:** `app` (Node.js connected to GitHub repo) + `mysql` (Railway MySQL template).
- **Build Command:** `npm run build`
- **Start Command:** `node server.js`
- **Replicas:** Strictly **1 replica** (live totals and SSE streams run in process memory).
- **Environment Variables on `app` (set in Railway Dashboard — never paste secrets in chat or Git):**
  - `MYSQL_URL` → linked from Railway `mysql` private networking (`mysql.railway.internal`)
  - `ADMIN_PIN` → organiser secret PIN (8+ chars, not a common word or `1234`)
  - `ADMIN_SESSION_SECRET` → random 32+ character secret (generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
  - `NODE_ENV` → `production`
- **Plan:** Upgrade `app` + `mysql` to **Railway Hobby ($5/mo)** about 1 week before the event, disable App Sleeping so there is zero cold-start delay, and set a monthly **Usage Limit** in Railway Billing settings.

---

## 2. T–24 Hours (1 Day Before Praxis)
1. **Verify Railway Health:** Visit `https://<your-domain>/api/health` and confirm `{ "ok": true, "db": "up" }`.
2. **Verify App Sleeping is OFF** in Railway Service Settings.
3. **Dry-Run with Volunteers:**
   - Open `https://<your-domain>/admin` and unlock with `ADMIN_PIN`.
   - Start a practice session `TESTRUN`.
   - Open `https://<your-domain>/screen` on a laptop connected to a screen at `1920×1080` (`F11` full-screen).
   - Scan the QR code from 2–3 phones (Android + iPhone), complete all 8 taps, and verify the projector updates live and the result story opens cleanly.
4. **Reset Practice Data:** In `/admin`, click **Reset Session Data** and **Stop Session**.
5. **Confirm Projector URL & Short Link:** Bookmark `https://<your-domain>/screen` on the hall presentation laptop.

---

## 3. T–1 Hour (1 Hour Before Session)
1. **Wake & Check:** Open `https://<your-domain>/api/health` — verify `"ok": true, "db": "up"`.
2. **Clear Any Leftover Practice Data:** Open `/admin`, confirm count is `0` (reset if needed).
3. **Start Official Session:** In `/admin`, enter **`PRAXIS26`** and click **Start Session**.
4. **Test 1 Phone + Wipe:** Submit 1 quick test response from an organiser phone to confirm the projector ticks to `1`, then immediately click **Reset Session Data** in `/admin` so the hall starts cleanly at `0` (clear `localStorage` or use a different phone if you want to test again during the talk).
5. **Set Up Projector:**
   - Open `https://<your-domain>/screen` on the projector laptop.
   - Press `F11` for full-screen mode and verify `1920×1080` layout.
   - Confirm Attract Mode spotlights cycle and the bottom-right QR code is crisp and scannable from mid-hall.

---

## 4. During the Event & Backup Plan
- **If the projector laptop loses Wi-Fi briefly:** Do **not** refresh immediately—`ProjectorScreen` automatically switches to 3-second `/api/stats` polling (`SYNCING` pill) and resumes `LIVE` SSE once Wi-Fi returns.
- **If hall Wi-Fi blocks SSE or drops:** Switch the projector laptop onto a reliable **mobile 4G/5G hotspot**; audience phones continue posting normally on mobile data or college Wi-Fi.
- **If an attendee gets a retry screen on Q8:** Their 8 answers remain saved on screen; asking them to wait 2 seconds and tap **Tap to retry** submits cleanly without re-answering.
- **If you need to pause submissions:** Click **Stop Session** in `/admin` (the projector continues showing the collected totals).

---

## 5. Post-Event (Immediately After Session)
1. Open `https://<your-domain>/admin` and click **Stop Session**.
2. Click **Download Anonymised CSV** and verify the downloaded `subsidy360-PRAXIS26.csv` opens cleanly with all rows (`id` through `created_at`, zero PII).
3. Save a backup copy of the CSV to your team's shared drive.
4. Run `node scripts/loadTest.js` **only** against a separate `TESTLOAD` session—never during or after live data collection without exporting first.
