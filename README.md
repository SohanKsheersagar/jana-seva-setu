# ಜನಸೇವಾ ಸೇತು (JanaSeva Setu)

**A Kannada-first workflow web application for Karnataka Revenue Department (ಕಂದಾಯ ಇಲಾಖೆ — ನಾಡಕಚೇರಿ / ಅಟಲ್‌ಜಿ ಜನಸ್ನೇಹಿ ಕೇಂದ್ರ) officers to process citizen certificate applications under Sakala SLAs.**

> **Live Deployment (Vercel):** [https://jana-seva-setu.vercel.app](https://jana-seva-setu.vercel.app)  
> **Demo Credentials:** Pre-filled on the login card (`Password: seva2026` for all 3 officer roles, plus an in-header **Role Switcher** so evaluators can test every step without logging out).
>
> **[Narrated demo video (MP4)](https://github.com/SohanKsheersagar/jana-seva-setu/releases/download/demo-walkthrough/JanaSeva-Setu-Walkthrough.mp4)** · 1 min 43 sec

---

## 1. The Problem Chosen & Who It Affects

Karnataka’s Nadakacheri centres handle income, caste and income (Form F), and residence certificates. I chose income certificates for the walkthrough because the application moves through document scrutiny, a field visit, and a signing decision. [Government of Karnataka service and Sakala schedule](https://kla.kar.nic.in/council/Replies/unstarred/05072023/usq142%2805072023%29.pdf#page=8)

District Tumakuru describes an operator routing the case to a Village Accountant or Revenue Inspector for physical verification, then a caseworker passing the returned report to the relevant signing officer. JanaSeva Setu combines the routing and caseworker checks into three stages for the demo. The **Tahsildar** role represents the signing stage. The official signing authority can vary by service. [District Tumakuru income certificate procedure](https://tumkur.nic.in/en/service/apply-for-income-certificate/)

The operator needs a record of which documents were checked. The Village Accountant needs a quick way to capture observations in Kannada during a visit. The signing officer needs to see the evidence and the reason for any missing or conflicting details. The application keeps the queue, notes and handoffs together. Evaluators can switch to English from the header.

---

## 2. What the Application Does & Workflow Steps

### Unified Service Coverage
| Service | Kannada Label | Sakala SLA |
|---|---|---|
| **Income Certificate** | ಆದಾಯ ಪ್ರಮಾಣ ಪತ್ರ | **21 days** |
| **Caste & Income Certificate (Form F)** | ಜಾತಿ ಮತ್ತು ಆದಾಯ ಪ್ರಮಾಣ ಪತ್ರ | **21 days** |
| **Residence Certificate** | ವಾಸಸ್ಥಳ ಪ್ರಮಾಣ ಪತ್ರ | **14 days** |

### Priority Dashboard (Overview)
- **Top KPI Cards:**
  - **Urgent SLA (ತುರ್ತು ಸಕಾಲ ಗಡುವು):** Applications with `≤ 2 days` remaining or flagged discrepancies.
  - **Pending My Action (ನನ್ನ ಹಂತದಲ್ಲಿ ಬಾಕಿ):** Dynamically counts pending files waiting at the active officer's step.
  - **Completed Today (ಇಂದು ಪೂರ್ಣಗೊಂಡವು):** Files decided today.
- **Urgency Sorting & Multi-Facet Filtering:** Pending applications sort by Sakala SLA urgency (red badge for `2 ದಿನ ಬಾಕಿ / 2d left`, amber for `3–5d`, green for `On Track`), filterable by **Certificate Type**, **Current Step (1–3)**, **Status (`Pending`, `Returned`, `Approved`, `Rejected`)**, and searchable by RD number (`RD0038...`), Sakala ID, applicant name, village, or taluk.

### End-to-End 3-Step Pipeline

```mermaid
flowchart LR
    C["Citizen Submission\n(RD Number + Dynamic Checklist)"] --> S1["Step 1: Document Scrutiny\nCaseworker (ವಿಷಯ ನಿರ್ವಾಹಕರು)\n+ AI Document Check"]
    S1 -->|Forward to VA| S2["Step 2: Field Verification\nVillage Accountant (VA)\n+ Kannada Voice-to-Report & Cross-Check"]
    S1 -->|Return for Fix| RET["Returned to Citizen\n(Specific Kannada Notice)"]
    S2 -->|Submit Field Report| S3["Step 3: Final Decision\nTahsildar (ತಹಶೀಲ್ದಾರ್)\n+ 3-Bullet AI Decision Brief"]
    S3 -->|Approve| APP["Approved\nCertificate Number Issued"]
    S3 -->|Return| RET
    S3 -->|Reject| REJ["Rejected\nEditable Kannada Notice"]
```

1. **Step 1 — Document Scrutiny (`CASEWORKER` / ವಿಷಯ ನಿರ್ವಾಹಕರು):**
   Dynamic checklist tailored to `certificateType` (Masked Aadhaar, Ration Card, Income Proof/RTC, School TC, Utility Bill/House Tax Receipt). Officers mark each document `Verified`, `Mismatch`, or `Unclear`, record per-document notes, run **AI ದಾಖಲೆ ಪರಿಶೀಲನೆ (AI Document Check)**, and either **Forward to VA** or **Return to Citizen**.
2. **Step 2 — Field Verification (`VA` / ಗ್ರಾಮ ಆಡಳಿತಾಧಿಕಾರಿ):**
   Mobile-friendly field verification screen with visit date, GPS capture, local witness details, observed household income/status, and **Kannada Voice-to-Report** (Web Speech API `kn-IN` microphone + text fallback). AI turns rough Kannada/Kanglish notes into a formal Kannada **ಸ್ಥಳ ಪರಿಶೀಲನಾ ವರದಿ** and cross-checks it against Step 1 findings.
3. **Step 3 — Final Decision & Sign-Off (`TAHSILDAR` / ತಹಶೀಲ್ದಾರ್):**
   Reads full file context + Step 1 flags + Step 2 VA report + `AuditLog` history to generate a **3-bullet Kannada ನಿರ್ಣಯ ಸಾರಾಂಶ (Decision Brief)**. The Tahsildar makes the final human call: **Approve (ಅನುಮೋದಿಸಿ)**, **Return for Correction (ತಿದ್ದುಪಡಿಗೆ ಹಿಂತಿರುಗಿಸಿ)**, or **Reject (ತಿರಸ್ಕರಿಸಿ)**, with AI auto-drafting an editable, polite, specific Kannada notice when returning or rejecting.
4. **Persistent Audit History (`AuditLog`):**
   Every stage transition, AI-assisted output (`AI ನೆರವು` badge), officer name/role, timestamp, and final decision is stored in PostgreSQL and displayed as a chronological timeline.

---

## 3. Where AI Helps & Why (Human-in-the-Loop)

AI acts strictly as an **advisory copilot** with full cross-step memory (every call to `/api/ai` receives the complete `Application`, `DocumentCheck[]`, and chronological `AuditLog[]` records):

| Step | AI Capability | Why It Helps | Human Call |
|---|---|---|---|
| **Step 1 (Caseworker)** | **AI Document Scrutiny** | Spots spelling mismatches (e.g., Ration Card vs School TC) or income conflicts in Kannada and recommends `Forward to VA` or `Return`. | Caseworker inspects originals and clicks Forward or Return. |
| **Step 2 (VA)** | **Kannada Voice-to-Report + Step 1 Cross-Check** | Eliminates slow mobile typing by turning `kn-IN` speech or rough Kanglish notes into formal administrative Kannada and flagging contradictions with Step 1. | VA edits the formal report and submits to Tahsildar. |
| **Step 3 (Tahsildar)** | **3-Bullet Decision Brief & Notice Drafter** | Surfaces material differences (e.g., declared ₹90,000 vs field-observed ₹2,40,000) and drafts an editable Kannada return or rejection notice. | Tahsildar reviews, edits the notice if needed, and clicks Approve / Return / Reject. |

---

## 4. How We Measure Impact & Why It Will Work

Compare a small pilot with the existing process using comparable case types. Record the baseline first and report the sample size.

| Metric | Pilot measurement |
|---|---|
| On-time decisions | Share of final decisions on or before the recorded `dueDate`, plus the number of open overdue cases. |
| Repeat returns | Share of returned cases that receive another return after correction, measured from the audit trail. |
| VA report preparation time | Observe elapsed time from starting the report to submission. Compare medians before and after introducing the Kannada formatter. |
| Signing officer review time | Observe elapsed time from opening the case to a decision. Also track how often officers have to revise AI drafts or request missing evidence. |

The queue helps workers select a case, Kannada capture reduces retyping in the field, and shared evidence helps signing officers make a decision without reconstructing the preceding steps. These are hypotheses to test in a pilot.

---

## 5. Main Technical Decisions

1. **Next.js App Router + TypeScript + Tailwind CSS:** Unified fullstack codebase with responsive mobile-first layouts for Village Accountants in the field and crisp multi-column review workspaces for Tahsildars.
2. **Prisma ORM + Serverless PostgreSQL (Neon on Vercel):**
   - Models `User`, `Application`, `DocumentCheck`, and `AuditLog` in `prisma/schema.prisma` using `DATABASE_URL` (pooled) and `DIRECT_URL` (direct migrations).
   - Serverless-safe Prisma singleton (`src/lib/prisma.ts`) and `"postinstall": "prisma generate"` in `package.json` to generate Prisma Client at install time.
   - Idempotent seeding (`prisma/seed.ts` + auto-seed check + **Reset Demo Data** button) pre-populating **7 realistic Karnataka sample cases** across Bengaluru Rural, Mysuru, Mandya, and Bengaluru Urban taluks — with pending cases ready at every step (`Step 1` Caseworker, `Step 2` VA, and `Step 3` Tahsildar) out of the box.
3. **Structured JSON i18n (`src/messages/kn.json` & `src/messages/en.json`):**
   - Built Kannada-first using `Noto Sans Kannada` + `Plus Jakarta Sans` via `next/font/google`, backed by structured locale dictionaries (`src/messages/kn.json` as primary administrative Kannada, `src/messages/en.json` for evaluators), a type-safe `useTranslations()` React Context with `localStorage` persistence (`src/i18n/I18nProvider.tsx`), `Intl.NumberFormat`/`Intl.DateTimeFormat` formatting, and seeded transliteration mappings (`src/lib/localeDisplay.ts`).
   - No URL-prefix routing middleware is needed, keeping `?app=<id>` deep links intact while making expansion to additional Indian states or languages (e.g., `hi.json`, `te.json`, `ta.json`, `mr.json`) as simple as adding a new JSON file in `src/messages/`.
4. **Server-Side Gemini AI (`@google/genai`) with Full Audit Context & Fallback:** Calls `gemini-3.5-flash-lite` via `/api/ai` passing the entire `AuditLog` timeline, with a second Gemini model available on retry. When the key is absent or Gemini is unavailable, the same workflow uses a rule-based Kannada draft.
5. **Evaluator-Friendly Signed Cookie Auth + Role Switcher:** HMAC-SHA256 signed HTTP-only cookies (`AUTH_SECRET`) backed by the `User` table, paired with pre-filled demo credentials and an instant header Role Switcher.

---

## 6. How to Run Locally & Live Demo Credentials

### Demo Officer Accounts (Live & Local)
All demo accounts use password **`seva2026`** (pre-filled on the login screen + 1-click buttons + in-header Role Switcher):

| Role | Kannada Title | Email | Owns |
|---|---|---|---|
| **Caseworker / Operator** | ವಿಷಯ ನಿರ್ವಾಹಕರು | `caseworker@nadakacheri.gov.in` | Step 1: Document Scrutiny |
| **Village Accountant (VA)** | ಗ್ರಾಮ ಆಡಳಿತಾಧಿಕಾರಿ | `va@nadakacheri.gov.in` | Step 2: Field Verification |
| **Tahsildar** | ತಹಶೀಲ್ದಾರ್ | `tahsildar@nadakacheri.gov.in` | Step 3: Final Decision & Sign-off |

### Environment Variables (`.env.example`)
```bash
DATABASE_URL="postgresql://user:password@ep-example-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require"
DIRECT_URL="postgresql://user:password@ep-example.us-east-1.aws.neon.tech/neondb?sslmode=require"
GEMINI_API_KEY=""          # Optional: Google AI Studio free key (falls back cleanly if unset)
GEMINI_MODEL="gemini-3.5-flash-lite"
AUTH_SECRET="replace-with-a-random-32-byte-secret"
```

### Local Setup Commands
```bash
git clone https://github.com/SohanKsheersagar/jana-seva-setu.git
cd jana-seva-setu
npm install
cp .env.example .env       # Fill in DATABASE_URL, DIRECT_URL, AUTH_SECRET, and optional GEMINI_API_KEY
npx prisma db push
npx prisma db seed
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

For an existing database, run `npm run db:push` before deploying this version to add the optional `step2ServiceFields` column.

### Field verification demo

- Enter document references during intake and record per-document notes during scrutiny. The intake form accepts only the last four Aadhaar digits.
- Dictate in Kannada or Indian English, or type rough notes. The inline formatter fills blank fields and creates an editable Kannada report tailored to the service. The offline formatter recognizes explicit values such as `Witness: Anita`, `Annual income: ₹90,000`, and `Years of residence: 10`.
- After approval, preview the demo certificate or Mahajar and use the browser’s print dialog to save a PDF. Use synthetic records on the shared demo.
