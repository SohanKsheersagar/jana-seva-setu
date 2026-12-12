# ಜನಸೇವಾ ಸೇತು (JanaSeva Setu)

**A Kannada-first workflow application for Karnataka Revenue Department field officers (Village Accountants, Revenue Inspectors, and Tahsildars) to process Income, Caste, and Domicile certificates.**

---

## 1. The Problem & Who It Affects

In Karnataka, millions of citizens apply every year for **Income (ಆದಾಯ), Caste (ಜಾತಿ), and Domicile (ನಿವಾಸ)** certificates through **Nadakacheri / Grama One / Karnataka One** under the **Sakala Services Act** (7-day SLA for Income/Domicile, 21-day SLA for Caste).

On the ground, the bottleneck sits with field-level extension workers—specifically the **Village Accountant (ಗ್ರಾಮ ಲೆಕ್ಕಾಧಿಕಾರಿ - VA)** and **Revenue Inspector (ಕಂದಾಯ ನಿರೀಕ್ಷಕರು - RI)**:
- **Poor triage:** Pending files are mixed together without highlighting which Sakala SLA deadline expires today or which file has a document mismatch.
- **Mobile-hostile legacy portals:** Field workers visit households in villages, scribble rough *Mahajar* (ಸ್ಥಳ ಪರಿಶೀಲನೆ) notes on paper, and later re-type formal Kannada reports on slow office desktops.
- **Vague rejections/returns:** Citizens often receive generic rejections without clear Kannada instructions on which document needs correction, causing repeated visits to Grama One centers.

**JanaSeva Setu** is designed for the field worker first: 100% natural administrative Kannada UI, large touch targets, Sakala SLA priority triage, and step-by-step AI assistance where the officer always makes the final call.

---

## 2. What the Application Does & Workflow Steps

### Priority Dashboard (ಮೊದಲು ಗಮನಿಸಬೇಕಾದ ಅರ್ಜಿಗಳು)
- **KPI Overview:** Pending/Active, Urgent (SLA ≤ 1 day or document mismatch), Returned, and Approved counts.
- **"Needs Attention First" Strip:** Automatically surfaces applications expiring today or flagged with document discrepancies.
- **Search & Filter:** Filter by certificate type (ಆದಾಯ / ಜಾತಿ / ನಿವಾಸ), status, or search by Sakala ID (`SAK-...`), applicant name, or village.
- **Bilingual Helper Toggle (`EN ಸಹಾಯ`):** Primary UI is 100% Kannada; evaluators can toggle English helper subtitles from the header.

### 4-Step Verification Workflow
1. **ಹಂತ 1 — ಅರ್ಜಿ ಮತ್ತು ದಾಖಲೆ ಪರಿಶೀಲನೆ (Application & Document Check | VA):**
   Review Aadhaar, Ration Card, School TC, RTC, or Salary Slip; mark each document as `ಸರಿ ಇದೆ` (Verified), `ವ್ಯತ್ಯಾಸ` (Mismatch), or `ಅಸ್ಪಷ್ಟ` (Missing/Unclear); record remarks.
2. **ಹಂತ 2 — ಸ್ಥಳ ಪರಿಶೀಲನೆ ಮತ್ತು ಮಹಜರ್ (Field Inspection & Mahajar | VA):**
   Record visit date, GPS/location tag, local neighbor/Panchayat witness (*Mahajar* witness), rough field notes, observed household reality, and the formal Kannada Mahajar report.
3. **ಹಂತ 3 — ಕಂದಾಯ ನಿರೀಕ್ಷಕರ ಶಿಫಾರಸು (RI Review & Recommendation | RI):**
   Verify statutory eligibility (e.g., EWS/OBC ₹8L income threshold, BPL ₹1.20L, 3+ years domicile), choose recommendation (`ಅನುಮೋದನೆಗೆ ಶಿಫಾರಸು`, `VA ಮರುಪರಿಶೀಲನೆಗೆ ಕಳುಹಿಸಿ`, or `ತಿರಸ್ಕರಿಸಲು ಶಿಫಾರಸು`), and add RI remarks.
4. **ಹಂತ 4 — ಅಂತಿಮ ಆದೇಶ (Final Decision | Tahsildar):**
   The officer makes the explicit final call:
   - **ಅನುಮೋದಿಸಿ (Approve):** Issues a certificate reference number (e.g., `RD00384920...`).
   - **ತಿದ್ದುಪಡಿಗಾಗಿ ಹಿಂತಿರುಗಿಸಿ (Return):** Sends back with structured checklist reasons so the citizen knows what to fix.
   - **ತಿರಸ್ಕರಿಸಿ (Reject):** Records mandatory factual/legal reason.

### Complete Audit History (ಅರ್ಜಿಯ ಇತಿಹಾಸ)
Every action—document checks, AI-assisted drafts, field visits, RI recommendations, returns, and approvals—is logged chronologically with officer name, role, timestamp, and an `AI ನೆರವು` badge when AI assistance was used.

---

## 3. Where AI Helps & Why (Human-in-the-Loop)

AI is embedded as an **optional Copilot** at every step, never making autonomous decisions:
- **Step 1 (Document Mismatch Analyzer):** Compares declared form values (e.g., ₹85,000 declared income) against extracted document summaries (e.g., Ration Card showing ₹1,35,000) and highlights discrepancies in plain Kannada.
- **Step 2 (Field Mahajar Drafter):** Converts shorthand field notes (e.g., *"ಮನೆ ಭೇಟಿ, 2 ಎಕರೆ ಜಮೀನು, ನೆರೆಹೊರೆಯವರು ದೃಢಪಡಿಸಿದ್ದಾರೆ"*) into a formal, grammatically accurate Kannada **ಸ್ಥಳ ಮಹಜರ್ ವರದಿ** that the VA can one-click insert and edit.
- **Step 3 (Policy & Eligibility Cross-Check):** Summarizes statutory thresholds (income limits, residence duration, Step 1 flags) so the RI doesn't miss edge cases.
- **Step 4 (Citizen SMS & Order Drafter):** Drafts a polite, clear Kannada SMS explaining the exact approval, return reasons, or rejection to reduce citizen confusion.

---

## 4. Measuring Impact & Why It Will Work

| Metric | Baseline (Current) | Target Impact | How We Measure |
|---|---|---|---|
| **Sakala SLA Breach Rate** | High due to unprioritized queues | **-40% reduction** | % of applications decided within 7/21 days |
| **Field Mahajar Drafting Time** | 15–20 min/case (paper → desktop) | **< 3 min/case** | Time from Step 2 open to Mahajar submit |
| **Repeat Citizen Rejections** | Vague rejection reasons | **-30% repeat visits** | % of returned apps resolved on first resubmission |
| **AI Draft Adoption Rate** | N/A | **> 70% helpfulness** | Audit log `aiAssisted` flag + edit distance |

**Why it will work:** It respects how Karnataka Revenue officers actually work on the ground (Sakala deadlines, *Mahajar* witness culture, VA → RI → Tahsildar hierarchy) and removes typing friction in Kannada rather than forcing workers to learn a complex English-heavy ERP.

---

## 5. Main Technical Decisions

1. **Next.js (App Router) + TypeScript + Tailwind CSS:** Fast, single-repo fullstack architecture with responsive mobile-first UI for field workers on smartphones and desktop support for Tahsildars.
2. **Kannada-First Typography (`Noto Sans Kannada`):** Loaded via `next/font/google` for crisp, legible Devanagari/Kannada rendering on all devices.
3. **Dual-Mode AI Engine (`src/lib/aiEngine.ts`):** Uses `GEMINI_API_KEY` (Gemini 2.5 Flash) when configured, with a deterministic context-aware Kannada rule engine fallback so the live demo works reliably with zero external API failures.
4. **Zero-Config Persistence (`src/lib/store.ts`):** Uses `/tmp/janaseva-setu-store.json` + in-memory cache seeded with realistic Mandya/K.R. Pete applications (`src/data/seedApplications.ts`), allowing full CRUD, step transitions, and demo reset out of the box on Vercel.

---

## 6. Demo Credentials & Running Locally

### Demo Login Credentials (on Live Link)
All accounts use password: **`seva2026`** (one-click login buttons are also provided on the login screen):
- **Village Accountant (VA):** `va@nadakacheri.gov.in`
- **Revenue Inspector (RI):** `ri@nadakacheri.gov.in`
- **Tahsildar (Full Access):** `tahsildar@nadakacheri.gov.in`

### Run Locally
```bash
git clone <repo-url>
cd jana-seva-setu
npm install
# Optional: add GEMINI_API_KEY=your_key in .env.local for live Gemini AI
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).
