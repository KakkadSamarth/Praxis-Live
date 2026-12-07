# Step-by-Step Guide: Subsidy360 Live @ Praxis

Welcome! This guide walks you through everything—from running the app on your Windows laptop to putting it live on the internet for Praxis, testing 300 simulated phones, printing QR codes, running event day smoothly, and backing up your data afterwards.

You do **not** need a computer science background. Just copy and paste the commands in the boxes into **PowerShell** (press the Windows key, type `PowerShell`, and open **Windows PowerShell**).

> **Important Windows tip:** In PowerShell, always type **`npm.cmd`** instead of `npm` if PowerShell blocks `npm.ps1` scripts. All commands below already use `npm.cmd`.

---

## 1. What We Built

Your app has three pages served from one website:

1. **Audience Phone Flow (`/`):** Attendees scan a QR code, answer 8 tap-only questions in ~30 seconds (no login, no name, no phone number), and scroll through a personalised 4-scheme result story showing **Possible support** split into **Per year**, **One-time**, and **Cover (not cash)**.
2. **Hall Projector Screen (`/screen`):** A dark-mode live scoreboard for the 1920×1080 projector. It shows how many people have answered, live percentages for the 4 schemes, an anonymous hall feed (*"A farmer from Gujarat just joined"*), milestone confetti, an idle spotlight, and a corner QR code.
3. **Organiser Admin (`/admin`):** A PIN-protected page where your team starts, pauses, resets, and downloads anonymised CSV data for each poll session.

### What each main file does

- `server.js` — Starts the web server, connects to MySQL, loads live totals, and sends 15-second SSE heartbeats.
- `server/app.js` — Wires security headers, rate limits, API routes, and the built React website together.
- `server/db.js` — Talks to MySQL using safe parameterized queries (`?`) to save answers and rebuild stats on restart.
- `server/state/pollState.js` — Keeps live room totals in memory and pushes instant updates to `/screen`.
- `server/routes/public.js` — Handles `/api/health`, `/api/session/current`, `/api/answers`, `/api/stats`, and `/api/stream`.
- `server/routes/admin.js` — Handles `/api/admin/login`, starting/stopping/resetting sessions, and CSV download.
- `server/middleware/adminAuth.js` — Checks your `ADMIN_PIN` safely and manages signed `HttpOnly` admin cookies.
- `server/middleware/rateLimit.js` — Prevents spam while allowing 300 submissions/min per IP for shared college Wi-Fi.
- `server/middleware/security.js` — Adds browser security headers (`X-Frame-Options`, CSP, etc.).
- `server/utils/validate.js` — Rejects invalid answers and strips any unexpected fields before saving.
- `server/utils/csv.js` — Converts saved rows into an Excel-safe CSV file.
- `src/shared/schemes.js` — Single source of truth for the 4 schemes, rupee amounts, official links, and `verified` flags.
- `src/shared/questions.js` — All 36 States/UTs, areas, occupations, income bands, and home types.
- `src/shared/eligibility.js` — Exact matching rules shared identically by the server and the phone UI.
- `src/pages/PhoneFlow.jsx` — The welcome screen and 8-tap question flow on `/`.
- `src/components/PhoneResultStory.jsx` — The scroll story with split **Possible support** totals and `"Why"` cards.
- `src/pages/ProjectorScreen.jsx` — The `/screen` projector dashboard, attract spotlight, and room breakdown.
- `src/pages/AdminPage.jsx` — The `/admin` organiser dashboard.
- `src/components/QrCorner.jsx` — Draws the high-contrast corner QR code on `/screen`.
- `src/hooks/usePollStream.js` — Connects `/screen` to live SSE and automatically falls back to 3-second polling if Wi-Fi blips.
- `scripts/dbInit.js` — Safely creates the `sessions` and `responses` MySQL tables (`npm.cmd run db:init`).
- `scripts/loadTest.js` — Simulates 300 people submitting at once against your live server.
- `tests/*.test.js` — Automated unit, validation, API, load, and MySQL integration tests.

---

## 2. What You Need First

Before you start, check that these four things are ready:

1. **Node.js (version 20.12 or newer, or 22 LTS)**
2. **Git**
3. **A free GitHub account** (at `github.com`)
4. **A Railway account** (at `railway.com` — sign in with your GitHub account)

### Check what is already installed on Windows

Open **Windows PowerShell** and run:

```powershell
node -v
npm.cmd -v
git --version
```

**What you should see:**
- `node -v` prints something like `v20.18.0` or `v22.12.0` (if it says "not recognized" or is below `v20.12`, download the **LTS** installer from `https://nodejs.org` and restart PowerShell).
- `npm.cmd -v` prints a number like `10.x.x`.
- `git --version` prints something like `git version 2.4x.x` (if missing, install from `https://git-scm.com/download/win`).

---

## 3. Run It on Your Laptop

### Step 1: Go to the project folder and install packages

```powershell
cd D:\Praxis-Live\Praxis-Live
npm.cmd install
```

**What you should see:** A line at the end like `added ... packages` (or `up to date`) with zero errors.

### Step 2: Create your `.env` file

`.env` holds your secret settings on your laptop and is **never** uploaded to GitHub.

```powershell
Copy-Item .env.example .env
```

Now generate a strong random `ADMIN_SESSION_SECRET` using Node.js:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**What you should see:** A 64-character random string like `9f3a...` (copy this output).

Open `.env` in Notepad:

```powershell
notepad .env
```

Edit the values so `.env` looks like this:

```ini
MYSQL_URL=mysql://root:YOUR_MYSQL_PASSWORD@127.0.0.1:3306/subsidy360_live
ADMIN_PIN=ChooseAStrongPin2026!
ADMIN_SESSION_SECRET=PASTE_THE_64_CHARACTER_RANDOM_STRING_HERE
PORT=3000
NODE_ENV=development
```

- **How to pick `ADMIN_PIN`:** Choose 8+ characters with letters and numbers (avoid `1234` or `admin`). Keep it in a private team note—never paste it into AI chats or commit it to Git.
- Save and close Notepad (`Ctrl + S`).

### Step 3: Get a MySQL database for testing

Pick **either** Option A or Option B:

#### Option A: Local MySQL on your laptop
1. Install **MySQL Community Server** (or **XAMPP** and start its MySQL module).
2. Open MySQL Command Line Client (or phpMyAdmin) and create the empty database once:
   ```sql
   CREATE DATABASE IF NOT EXISTS subsidy360_live;
   ```
3. Make sure `MYSQL_URL` in `.env` has your local MySQL username, password, port (`3306`), and database name `subsidy360_live`.

#### Option B: Use Railway MySQL's public URL just for laptop testing
1. On `railway.com`, create a new project and click **+ Create → Database → Add MySQL**.
2. Click the **MySQL** service → **Variables** tab → find `MYSQL_PUBLIC_URL` (click the eye icon to view it).
3. Copy that `mysql://...` URL and paste it as `MYSQL_URL=...` in your laptop's `.env` file.
   *(Later, when we deploy on Railway, the live Railway app will use the **private** `MYSQL_URL` automatically—never the public one.)*

### Step 4: Initialize the database tables, run tests, and start the app

1. Create the `sessions` and `responses` tables (safe to run multiple times):
   ```powershell
   npm.cmd run db:init
   ```
   **What you should see:** `MySQL schema verified: sessions and responses tables are ready.`

2. Run the standard test suite + the real MySQL integration test:
   ```powershell
   npm.cmd test
   npm.cmd run test:mysql
   ```
   **What you should see:** All tests pass (`fail 0`) and `Real MySQL integration` passes when `MYSQL_URL` is set in `.env`.

3. Build and start the app for local + phone testing:
   ```powershell
   npm.cmd run build
   npm.cmd start
   ```
   **What you should see:**
   `MySQL connected. Active/display session: none (0 responses).`
   `Subsidy360 Live @ Praxis server listening on http://localhost:3000`

*(Tip: If you are editing React code and want instant auto-refresh on your laptop, use `npm.cmd run dev` instead and open `http://localhost:5173`.)*

### Step 5: Open all 3 pages and test with your phone on the same Wi-Fi

1. On your laptop browser:
   - Open `http://localhost:3000/admin`, enter your `ADMIN_PIN`, type `TESTLOCAL`, and click **Start Session**.
   - Open `http://localhost:3000/screen` in another tab to watch the live projector screen.
2. Find your laptop's Wi-Fi IP address in a **new** PowerShell window:
   ```powershell
   ipconfig
   ```
   Look under **Wireless LAN adapter Wi-Fi** for **IPv4 Address** (for example `192.168.1.42`).
3. Make sure your phone is on the **exact same Wi-Fi**, then open `http://192.168.1.42:3000` (replace with your IPv4 address) on your phone!
   - *(If the phone can't connect, Windows Firewall may ask to allow Node.js on Private networks—click **Allow**, or temporarily allow TCP port 3000).*
4. Tap through all 8 questions on your phone and watch `/screen` tick up to `1` immediately!

When done testing, press `Ctrl + C` in the server PowerShell window to stop it.

---

## 4. Put the Code on GitHub

Your code is already linked to `https://github.com/KakkadSamarth/Praxis-Live.git`. Whenever you make changes (or if you push to a new repo), follow these steps:

1. Check what files will be tracked—and confirm `.env` is **NOT** listed:
   ```powershell
   cd D:\Praxis-Live\Praxis-Live
   git status
   ```
   **What you should see:** `.env` must **never** appear under "Untracked files" or "Changes to be committed" (because `.gitignore` blocks it). If you ever see `.env` in `git status`, **stop immediately** and check `.gitignore`.

2. Stage, commit, and push your latest changes:
   ```powershell
   git add .
   git status
   git commit -m "feat: add verified scheme facts, split totals, db init, and step-by-step guide"
   git push origin main
   ```
   **What you should see:** `main -> main` with no errors. Visit your GitHub repo in your browser and confirm `.env` is **not** visible in the file list.

---

## 5. Deploy on Railway (Click by Click)

### Step 1: Create the Railway Project & MySQL Database
1. Log in to `https://railway.com` and click **New Project**.
2. Choose **Deploy from GitHub repo** and select your **`Praxis-Live`** repository.
3. Click **+ Create** (top right of the project canvas) → **Database** → **Add MySQL**.
   Now you should see two boxes on your Railway canvas: your app service and **`MySQL`**.

### Step 2: Set Environment Variables (Private MySQL Networking)
1. Click your **app service** box → go to the **Variables** tab.
2. Add these 4 variables:
   - `MYSQL_URL`: Click **+ New Variable** → name it `MYSQL_URL` → click **Add Reference** (or type `${{MySQL.MYSQL_URL}}`) and pick **`MySQL` → `MYSQL_URL`** (this uses Railway's **private** `mysql.railway.internal` network—fast and zero egress cost!).
   - `ADMIN_PIN`: Enter your chosen secret organiser PIN.
   - `ADMIN_SESSION_SECRET`: Paste a fresh 64-char random string from `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
   - `NODE_ENV`: Set to `production`.
3. Click **Deploy** / **Save** if prompted.

### Step 3: Set Build Command, Start Command, and 1 Replica
1. Click your **app service** → **Settings** tab.
2. Under **Build**:
   - **Build Command:** `npm run build`
3. Under **Deploy**:
   - **Start Command:** `node server.js`
   - **Replicas / Scaling:** Set strictly to **`1`** replica. *(Never use 2+ replicas—the live room counter and SSE projector streams live in Node's memory).*
   - **Healthcheck Path (optional but helpful):** `/api/health`

### Step 4: Generate Your Public Domain & Check Health
1. In your **app service** → **Settings** → **Networking** → **Public Networking**, click **Generate Domain**.
2. Railway gives you a URL like `https://praxis-live-production.up.railway.app`.
3. Open `https://<your-railway-domain>/api/health` in your browser.
   **What you should see:**
   ```json
   { "ok": true, "db": "up", "activeSession": null }
   ```
   If `"db": "up"` appears, your Railway app and private MySQL database are talking cleanly!

### Step 5: Free Plan vs Hobby ($5/month)
- **Railway Free / Trial plan:** Sleeps your app after inactivity (App Sleeping). The first person to scan the QR code after sleep waits ~5–15 seconds, and sleeping mid-event can drop the projector's SSE connection.
- **Railway Hobby ($5/month):**
  1. **When to upgrade:** Upgrade about **1 week before the event** so your rehearsal and event day run with zero sleep delays.
  2. **Disable App Sleeping:** In **Settings → Deploy** on both your `app` and `MySQL` services, ensure **App Sleeping** is turned **OFF**.
  3. **Set a Usage Limit:** Go to Railway **Account Settings → Billing / Usage Limits** and set a hard monthly spend limit (e.g., **$10**) so you never get a surprise bill.

---

## 6. Test Before the Event

### 1. Run the 300-Phone Load Test Against Railway
1. Open `https://<your-railway-domain>/admin`, unlock with your `ADMIN_PIN`, enter **`TESTLOAD`**, and click **Start Session**.
2. In PowerShell on your laptop, run:
   ```powershell
   cd D:\Praxis-Live\Praxis-Live
   node scripts/loadTest.js https://<your-railway-domain> TESTLOAD 300
   ```
   **What you should see:**
   `"okCount": 300`, `"failedCount": 0`, `"serverTotalCount": 300`, and `"sseUpdates": 300` within a few seconds.
3. Go back to `/admin`, click **Reset Session Data**, and then click **Stop Session** so `TESTLOAD` doesn't stay active.

### 2. Run a 20–30 Real-Phone Test
1. Start a practice session `TESTRUN` in `/admin`.
2. Ask 20–30 friends/volunteers (mix of Android + iPhone, on both college Wi-Fi and mobile data) to open `https://<your-railway-domain>/` and complete all 8 questions.
3. **Check a small phone (e.g. iPhone SE / 320px–375px wide):**
   - Confirm no text is cut off, no horizontal scrolling happens, all buttons are easy to tap, and the sticky **Possible support** header + `"Why"` panel + disclaimer all fit cleanly.
4. Afterwards, click **Reset Session Data** and **Stop Session** in `/admin`.

### 3. Test the Projector Screen at 1920×1080
1. On the laptop that will connect to the hall projector, open `https://<your-railway-domain>/screen`.
2. Press **`F11`** (Windows full screen) and confirm your display resolution is `1920×1080`.
3. Check that:
   - The `LIVE` green pill shows in the top-left.
   - The bottom-right QR code is sharp and scannable from 10–15 metres away.
   - The Attract Mode spotlight cycles cleanly when idle.

---

## 7. Make the QR Code

1. **Exact URL to encode:**
   Use **`https://<your-railway-domain>/`** (the root phone page!).
   - **Never** put `/screen` or `/admin` in the audience QR code.
   - Note: `/screen` also generates this same QR code automatically in its bottom-right corner.
2. **Generate a crisp print QR:**
   Run this one-liner in PowerShell to save a high-resolution `praxis-qr.png` (1000×1000 px) in your Downloads folder:
   ```powershell
   node -e "import('qrcode').then(q => q.default.toFile(process.env.USERPROFILE + '\\Downloads\\praxis-qr.png', 'https://<your-railway-domain>/', { width: 1000, margin: 2 }))"
   ```
3. **Test before printing:** Scan `praxis-qr.png` on your computer screen with both an Android camera and an iPhone camera. Confirm it opens `https://<your-railway-domain>/`.
4. **Print posters & table cards:**
   - Print the QR at least **12 cm × 12 cm** on A3/A4 hall posters and **5 cm × 5 cm** on table cards.
   - Print the short URL right underneath the QR in plain text so anyone whose camera is slow can type it.

---

## 8. Event Day

Follow the detailed checklist in [`runbook.md`](./runbook.md). Here is the short summary:

- **T–24 hours:** Check `/api/health` (`db: up`), confirm App Sleeping is **OFF**, do a quick `TESTRUN` dry run on the hall projector, then Reset + Stop.
- **T–1 hour:** Check `/api/health`, unlock `/admin`, start **`PRAXIS26`**, submit 1 quick phone test to confirm `/screen` ticks to `1`, click **Reset Session Data** so the hall starts at `0`, and put `/screen` in `F11` full screen.
- **Live:** Watch the `LIVE` pill on `/screen`. Keep `/admin` open on a backup phone/tab in case you want to pause submissions.
- **Backup if Wi-Fi or SSE fails:**
  - If college Wi-Fi drops briefly on the projector laptop, **do not panic or refresh**—`/screen` automatically switches to 3-second polling (`SYNCING`) and returns to `LIVE` when Wi-Fi recovers.
  - If college Wi-Fi blocks SSE completely, connect the **projector laptop** to a **4G/5G mobile hotspot** (audience phones can stay on mobile data or Wi-Fi).
  - If an attendee sees a connection error on Question 8, their 8 answers are still saved—ask them to wait 2 seconds and tap **Tap to retry**.

---

## 9. After the Event

1. **Export the CSV from `/admin`:**
   - Open `https://<your-railway-domain>/admin`, click **Stop Session**, then click **Download Anonymised CSV**.
   - Open `subsidy360-PRAXIS26.csv` in Excel/Google Sheets and verify all rows are present (zero personal data).
2. **Take a MySQL backup:**
   - In Railway → click **MySQL** → **Data** / **Backups** (or use `mysqldump` with `MYSQL_PUBLIC_URL` if you want a `.sql` file).
3. **Downgrade or cancel the Railway Hobby plan:**
   - Only **after** you have verified your downloaded CSV and backup, go to Railway **Billing** and downgrade/cancel Hobby (or delete the services if the event archive is complete).
4. **What to share with the team:**
   - Share `subsidy360-PRAXIS26.csv` and screenshots/photos of `/screen` in your team drive.
   - **Never** share `.env`, `MYSQL_URL`, `ADMIN_PIN`, or `ADMIN_SESSION_SECRET`.

---

## 10. Before Going Live: Double-Check These Scheme Facts (`[VERIFY]`)

In [`src/shared/schemes.js`](./src/shared/schemes.js), confirmed official facts are already marked `verified: true`. The 5 items below are still marked **`verified: false`** (`[VERIFY]`). Check each official portal link, and once you confirm the wording, tell me to switch them to `verified: true`:

| Scheme | Fact to Verify | Current Value in App | Official Link to Check |
| :--- | :--- | :--- | :--- |
| **PM Surya Ghar** (`pmsgmb`) | Free electricity aim | Up to 300 units a month (scheme's stated aim, not a guarantee) | https://pmsuryaghar.gov.in |
| **PM Surya Ghar** (`pmsgmb`) | Special-category states | North-East, hill states, island UTs may get higher subsidy *(not used in calculations yet)* | https://pmsuryaghar.gov.in |
| **Ayushman Bharat** (`ab-pmjay`) | Seniors in CGHS / ECHS / CAPF | Can choose between their existing scheme and PM-JAY *(currently secondary source only)* | https://pmjay.gov.in |
| **PM-KISAN** (`pm-kisan`) | Full exclusion list | Institutional landholders; income-tax payers; serving/retired govt employees (except Group D / Class IV / MTS); pensioners ₹10,000+/mo (same exception); MPs/MLAs/ministers/mayors/constitutional posts; registered doctors, engineers, lawyers, CAs, architects | https://pmkisan.gov.in |
| **PMAY-Gramin** (`pmay-g`) | Modified 2024 exclusions | Families with a pucca house; member earning > ₹15,000/month; income-tax payers; government employees *(only partly confirmed)* | https://pmayg.nic.in |

---

## 11. Troubleshooting (10 Most Likely Problems)

1. **`GET /api/health` returns `503 { "ok": false, "db": "down" }`**
   - **Fix:** Check Railway **Variables** on `app`. Make sure `MYSQL_URL` points to `${{MySQL.MYSQL_URL}}` (not `localhost` or `127.0.0.1`), and confirm the `MySQL` service is green/running.
2. **Projector `/screen` stops updating (`SYNCING` or `CONNECTING`)**
   - **Fix:** Wait 5 seconds—it automatically polls `/api/stats` every 3 seconds. If hall Wi-Fi blocks long connections, switch the projector laptop to a mobile hotspot and refresh `/screen`.
3. **Attendees see `"Too many submissions right now"` (`429 rate limited`) on shared college Wi-Fi**
   - **Fix:** The limit is already set high (`300` submissions/minute per IP). Ask students to wait 15–30 seconds and tap **Tap to retry**, or switch a few rows to 4G/5G mobile data. (Check Railway has `trust proxy` working—already enabled in `server/app.js`).
4. **Cannot log into `/admin` (Invalid PIN or locked out)**
   - **Fix:** Check `ADMIN_PIN` in Railway Variables (no extra spaces) and redeploy if you just changed it. If you failed 5 times in a row, `/api/admin/login` locks that IP for 15 minutes—switch to a mobile hotspot or wait 15 minutes.
5. **Railway build fails**
   - **Fix:** Open the Railway **Build Logs**. Ensure **Build Command** is `npm run build`, **Start Command** is `node server.js`, and Node version is 20+. Run `npm.cmd run build` locally to confirm there are no syntax errors.
6. **QR code opens `/screen` or `/admin` instead of the phone questions**
   - **Fix:** You encoded the wrong URL! Regenerate the QR using only `https://<your-railway-domain>/` (with nothing after the `/`).
7. **App takes 10+ seconds to load on first visit**
   - **Fix:** Railway Free plan put the container to sleep. Upgrade to **Hobby ($5/month)** and turn **App Sleeping OFF** in Settings, and visit `/api/health` 1 hour before the talk.
8. **Phones show `"Session not open yet"`**
   - **Fix:** You haven't clicked **Start Session** in `/admin` yet, or you clicked **Stop Session**. Log in to `/admin`, type `PRAXIS26`, and click **Start Session**.
9. **Testing a second time on the same phone shows the old result**
   - **Fix:** That's the one-per-session `localStorage` guard so students don't vote twice. To test again on the same phone, open a Private / Incognito browser tab, or start a new session code in `/admin`.
10. **Local `npm.cmd run db:init` says `ECONNREFUSED 127.0.0.1:3306`**
    - **Fix:** Local MySQL isn't running on your laptop. Start the MySQL service (Windows Services / XAMPP), or use Option B (`MYSQL_PUBLIC_URL` from Railway) in your local `.env`.

---

## 12. Glossary

- **SSE (Server-Sent Events):** A one-way live connection from the server to `/screen` so numbers jump instantly without refreshing.
- **Environment variable:** A secret or setting (like `ADMIN_PIN` or `MYSQL_URL`) stored outside the code in `.env` or Railway.
- **Replica:** One running copy of your server; we strictly use `1` replica because live counts live in that single server's memory.
- **Rate limit:** A cap on how many requests one IP address can send per minute to stop spam without crashing shared Wi-Fi.
- **Health check (`/api/health`):** A quick status URL that checks if both the web server and MySQL database are awake and working.
- **`.env`:** A local-only hidden file on your laptop holding passwords/URLs—never uploaded to GitHub.
- **`MYSQL_URL`:** The single connection string telling Node.js where MySQL lives and how to log in.
- **`localStorage`:** Small browser memory on a student's phone used to remember their result story so they don't submit twice.
- **NAT / Shared Wi-Fi:** How a college network puts hundreds of phones behind 1–3 shared public internet addresses.
- **DBT (Direct Benefit Transfer):** Sending government money directly into a citizen's Aadhaar-linked bank account.
- **e-KYC:** Digital identity check using Aadhaar (OTP or biometric) on an official government portal or app.
