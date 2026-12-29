# 🏠 RentMaster — ভাড়া ব্যবস্থাপনা

**RentMaster** is a modern, Bengali-first building and rental management web application built with **React 19**, **TypeScript**, **Vite 6**, **Firebase (Firestore & Auth)**, and **Google Drive** document storage. It brings together a **Public Portal**, an **Admin Portal**, and a **Tenant Portal** inside a single code-split web application.

`React 19.2` · `TypeScript 5.8` · `Vite 6.2` · `Firebase Auth & Firestore` · `Google Drive` · `Hind Siliguri` · `Vercel`

---

## Table of Contents

- [Overview](#overview)
- [System Architecture](#system-architecture)
- [Key Features](#key-features)
- [Tenant Lifecycle & Balance Logic](#tenant-lifecycle--balance-logic)
- [Firestore Data Model](#firestore-data-model)
- [Tech Stack & Typography](#tech-stack--typography)
- [Performance & Bundle Optimization](#performance--bundle-optimization)
- [Project Structure](#project-structure)
- [Local Setup](#local-setup)
- [Environment Variables](#environment-variables)
- [Deployment to Vercel](#deployment-to-vercel)
- [Security & Architecture Notes](#security--architecture-notes)
- [Developer](#developer)
- [License](#license)

---

## Overview

**RentMaster** streamlines day-to-day rental operations for residential buildings in Bangladesh with a clear Bengali interface and familiar English technical/billing terminology:

- **Public Portal** — Vacant flats, building notices, ordered house rules, landlord contact (with postal code & WhatsApp inquiry), and public rent receipt search.
- **Admin Portal** — Google Sign-In protected workspace for building settings, tenant directory & full lifecycle management, monthly billing calculator, digital receipt generation/export, complaints, notices, vacant flat sync, and profile update approvals.
- **Tenant Portal** — Self-service portal for current and former tenants to view receipts, live balance/refund status, submit complaints, request profile updates, and sync identity documents to Google Drive.

---

## System Architecture

```mermaid
flowchart TB
    subgraph Users["User Roles"]
        P["Public Visitor"]
        T["Tenant (Current / Former)"]
        A["Admin / Landlord"]
    end

    subgraph SPA["RentMaster SPA (React 19 + TypeScript + Vite 6)"]
        MP["MainPage.tsx<br/>(Router Shell + Suspense + Lazy Views)"]
        PUB["Public Views<br/>(Search, Notices, Vacant, Rules, Contact)"]
        TEN["TenantPortalView<br/>(Bills, Receipts, Complaints, Profile, Docs)"]
        ADM["Admin Views<br/>(Dashboard, Directory, Calculator, History,<br/>Settings, Vacant, Notices, Complaints)"]
        HOOKS["Hooks & State<br/>(useAuthAndData, useReceiptSearch)"]
    end

    subgraph Services["Service Layer"]
        FB["firebase.ts<br/>(Auth, Firestore CRUD, Activity Logs)"]
        PS["publicService.ts<br/>(Portal Auth, Sync, Requests, Complaints)"]
        DS["driveService.ts<br/>(Upload / Delete via Apps Script)"]
    end

    subgraph Cloud["External Backend & Storage"]
        AUTH["Firebase Authentication<br/>(Google Sign-In + Allowlist)"]
        FS["Cloud Firestore<br/>(NoSQL Database)"]
        GAS["Google Apps Script Web App"]
        GD["Google Drive<br/>(Photos, NID, Other Docs)"]
        LS["Browser localStorage<br/>(Tenant Session & Guest Mode)"]
    end

    P --> MP
    T --> MP
    A --> MP

    MP --> PUB
    MP --> TEN
    MP --> ADM
    MP --> HOOKS

    HOOKS --> FB
    PUB --> PS
    TEN --> PS
    TEN --> DS
    ADM --> FB
    ADM --> PS
    ADM --> DS

    FB --> AUTH
    FB --> FS
    PS --> FS
    DS --> GAS
    GAS --> GD
    HOOKS -. "Guest / Offline cache" .-> LS
    TEN -. "Session persistence" .-> LS
```

---

## Key Features

### Public Portal
- Browse available **vacant flats** (deduplicated by normalized flat number and synced automatically on Move Out / Move In).
- Read published **building notices**, including pinned notices.
- View ordered **building rules**.
- Access **building and landlord contact info** (including house no., address, and post code).
- Send prefilled Bengali **WhatsApp inquiries** with one click.
- Search **rent receipts** by flat number, tenant name, phone, month, house name, or landlord details.

### Admin Portal
- **Google Sign-In** restricted by an administrator email allowlist.
- **Dashboard & Analytics** — Accurate active flat count (preventing double-counting moved-out tenants and vacant flats), total due KPI, pending requests, open complaints, and recent receipts with `পাওনা` / `ফেরত পাবে` / `হিসাব সমান` status.
- **Building Profile & Defaults** — Configure house name, number, address, post code, default gas, garbage, water, electricity rate, and Google Apps Script upload URL.
- **Tenant Lifecycle Management** — Add, edit, delete, **Move Out** (with final due/refund settlement), **Re-admit** former tenants, and view full **Tenancy History**.
- **Duplicate Flat Protection** — Live occupied-flat warnings and save validation prevent assigning two active tenants to the same flat.
- **Unified Confirmation Dialogs** — Portal-rendered `ConfirmModal` (matching the Logout modal design, with Escape key close and scroll lock) protects destructive actions like Move Out, Delete, and Logout.
- **Billing Calculator & Digital Receipts** — Calculate monthly rent, utilities, previous due/advance credit, and paid amount; save or update receipts using strict `tenantId` matching; export high-resolution JPG receipt cards via `html-to-image`.
- **Billing History** — Filter and review all receipts, including receipts from moved-out tenants clearly badged as `প্রাক্তন`.
- **View as Tenant** — Preview any tenant's portal directly from the admin workspace with a clear high-contrast preview banner and quick return button.
- **Notices, Vacant Flats, Rules & Complaints** — Full CRUD management and complaint workflow (`pending` → `in_progress` → `resolved`).
- **Profile Update Approvals** — Review, approve, or reject tenant name/mobile/document update requests.
- **Document Management** — Upload and manage tenant profile photos, NID/identity files, and unlimited sequential **Other Documents** synced via Google Drive.

### Tenant Portal
- **Flexible Login** — Verify using flat number + mobile number against saved Firestore receipts, with a `tenant_docs` fallback so newly added tenants without a first receipt can also log in.
- **Session Revalidation** — Automatically revalidates the stored browser session against the latest Firestore data.
- **Billing Summary & Refund Clarity** — Shows latest month status, total paid, and live balance displayed accurately as `পাওনা` (due), `ফেরত পাবে` (refundable credit, shown as absolute amount), or `হিসাব সমান` (settled).
- **Receipt Viewing & Export** — Inspect and download itemized rent receipts.
- **Complaints & Profile Requests** — Submit complaints, track resolution status, and request name/mobile changes for admin approval.
- **Google Drive Document Sync** — Single-file **Profile Photo**, single-file **NID/Identity** slot, and unlimited **Other Documents** list (up to 10 MB per file).

---

## Tenant Lifecycle & Balance Logic

```mermaid
flowchart LR
    A["New Tenant<br/>(status: active)"] --> B["Active Tenancy<br/>(Flat Occupied)"]
    B --> C["Monthly Billing<br/>(Calculator & Receipts)"]
    C --> D{"Remaining Due<br/>Check"}
    D -- "> 0" --> D1["পাওনা<br/>(Tenant Owes)"]
    D -- "< 0" --> D2["ফেরত পাবে<br/>(Refundable Credit)"]
    D -- "= 0" --> D3["হিসাব সমান<br/>(Settled)"]
    D1 --> E["Move Out Modal"]
    D2 --> E
    D3 --> E
    E --> F{"ConfirmModal<br/>(settleDue?)"}
    F -- "Yes (true)" --> G["tenancy_history<br/>finalDue = 0"]
    F -- "No (false)" --> H["tenancy_history<br/>finalDue = original balance<br/>(negative preserved)"]
    G --> I["Tenant status: moved_out<br/>Auto-added to vacant_flats"]
    H --> I
    I --> J["Re-admit Tenant<br/>(New Tenancy Record)"]
    J --> B
```

### Balance Calculation Semantics

| `remainingDue` value | Stored in DB | Displayed Label | Displayed Amount | Color Cue |
| --- | --- | --- | --- | --- |
| Positive (e.g., `500`) | `500` | **পাওনা** | `৳500.00` | Rose (`text-rose-600`) |
| Negative (e.g., `-500`) | `-500` | **ফেরত পাবে** | `৳500.00` (`Math.abs`) | Sky (`text-sky-700`) |
| Zero (`0`) | `0` | **হিসাব সমান** | `৳0.00` | Emerald (`text-[#059669]`) |

> **Important:** Negative balances are **never** clamped to `0` on move-out (unless the admin explicitly chooses to settle) or in individual tenant/receipt displays. `Math.abs()` is used purely for display so stored financial history remains exact. The only intentional `Math.max(0, ...)` on `remainingDue` is the building-wide **total due** KPI in `AdminDashboard` so one tenant's refundable credit does not mask another tenant's unpaid rent.

---

## Firestore Data Model

```mermaid
erDiagram
    USERS {
        string uid PK
        string houseName
        string houseNo
        string name
        string mobile
        string address
        string postCode
        number defaultGasBill
        number defaultGarbageBill
        number defaultWaterBill
        number defaultElectricityRate
        string driveUploadScriptUrl
    }

    TENANTS {
        string docId PK
        number id
        string name
        string phone
        string flatNo
        string status "active | moved_out"
        string tenancyId
        string moveInDate
        string moveOutDate
        number fixedRent
        number fixedWifi
        string photoUrl
        string nidUrl
        array otherDocUrls
    }

    RECEIPTS {
        string id PK
        string ownerId
        number tenantId
        string tenancyId
        string flatNo
        string rentMonth
        number totalBill
        number paidAmount
        number remainingDue "positive=due, negative=credit"
        boolean isLatePaid
    }

    TENANCY_HISTORY {
        string id PK
        string tenancyId
        number tenantId
        string flatNo
        string tenantName
        number monthlyRent
        number remainingDue "original balance preserved"
        string status "active | closed"
        string moveInDate
        string moveOutDate
    }

    ACTIVITY_LOGS {
        string id PK
        string action
        string adminId
        number tenantId
        string flatNo
        string description
        timestamp createdAt
    }

    TENANT_DOCS {
        string tenantDocId PK "ownerId_..."
        string ownerId
        string flatNo
        string tenantName
        string phone
        string photoUrl
        string nidUrl
        array otherDocUrls
    }

    NOTICES {
        string id PK
        string title
        string description
        string category
        boolean isPinned
    }

    VACANT_FLATS {
        string id PK
        string flatNo
        string floor
        number rentAmount
        boolean isAvailable
    }

    USERS ||--o{ TENANTS : "owns"
    USERS ||--o{ RECEIPTS : "issues"
    USERS ||--o{ TENANCY_HISTORY : "tracks"
    USERS ||--o{ ACTIVITY_LOGS : "records"
    TENANTS ||--o{ RECEIPTS : "billed via tenantId"
    TENANTS ||--o{ TENANCY_HISTORY : "lifecycle"
    USERS ||--o{ TENANT_DOCS : "syncs docs"
```

All Firestore writes pass through `stripUndefinedDeep` (for receipts) or undefined-field stripping (for tenants) to prevent Firestore serialization errors.

---

## Tech Stack & Typography

| Layer | Technology | Version / Notes |
| --- | --- | --- |
| **UI Library** | React (`react`, `react-dom`) | `^19.2.3` |
| **Language** | TypeScript | `~5.8.2` |
| **Build Tool** | Vite (`@vitejs/plugin-react`) | `^6.2.0` / `^5.0.0` |
| **Animations** | Framer Motion | `^12.38.0` |
| **Icons** | Lucide React | `^1.85.0` |
| **Receipt Export** | `html-to-image` | `^1.11.13` (JPG download) |
| **Authentication** | Firebase Auth | Google Sign-In + admin allowlist |
| **Database** | Cloud Firestore | Real-time NoSQL database |
| **File Storage** | Google Drive | Via Google Apps Script web app |
| **Styling** | Tailwind CSS (CDN) + Custom CSS | Responsive utility design |
| **Typography** | Google Fonts | `Inter`, **`Hind Siliguri`** (primary Bengali), `Noto Sans Bengali`, `sans-serif` |
| **Hosting** | Vercel | SPA rewrite rules in `vercel.json` |

---

## Performance & Bundle Optimization

`MainPage.tsx` uses **`React.lazy()` + `<Suspense>`** to split 14 non-initial views out of the entry bundle while keeping shared shell chrome (`Header`, `Footer`, `ConfirmModal`, `ReceiptModal`, `ProfileWarningBanner`) eager. `vite.config.ts` additionally configures `build.rollupOptions.output.manualChunks` for `vendor-firebase`, `vendor-react`, `vendor-motion`, `vendor-icons`, and `vendor-image`.

| Metric | Before Optimization | After Optimization | Change |
| --- | --- | --- | --- |
| Main entry chunk (`index-*.js`) | `1,172.09 kB` (gzip `297.66 kB`) | `100.72 kB` (gzip `28.96 kB`) | **−91.4%** |
| Largest single chunk | `1,172.09 kB` (`index`) | `473.30 kB` (`vendor-firebase`, gzip `110.84 kB`) | **−59.6%** |
| Production build time | `34.77 s` | `22.49 s` | **−35.3%** |
| Vite `> 500 kB` chunk warnings | `1 warning` | `0 warnings` | **Resolved** |

---

## Project Structure

```text
RentMaster/
├── api/                                  # Reserved directory (currently empty)
├── public/
│   ├── favicon.ico
│   └── image/
│       ├── bg-hero.jpg
│       ├── logo.png
│       └── logo1.jpg
├── src/
│   ├── components/
│   │   ├── admin/
│   │   │   ├── AdminComplaintsManager.tsx
│   │   │   ├── AdminDashboard.tsx
│   │   │   ├── AdminSidebar.tsx
│   │   │   ├── FeedbackBanner.tsx
│   │   │   ├── NoticesManager.tsx
│   │   │   ├── RulesManager.tsx
│   │   │   └── VacantFlatsManager.tsx
│   │   ├── common/
│   │   │   ├── ConfirmModal.tsx          # Portal-based Logout/Delete/Move Out confirmation
│   │   │   ├── CustomPickers.tsx
│   │   │   ├── DocumentUploadCard.tsx
│   │   │   └── InputGroup.tsx
│   │   ├── dashboard/
│   │   │   ├── AdminRestrictedCard.tsx
│   │   │   └── ProfileWarningBanner.tsx
│   │   ├── layout/
│   │   │   ├── Footer.tsx
│   │   │   └── Header.tsx
│   │   ├── public/
│   │   │   ├── ContactView.tsx
│   │   │   ├── NoticesView.tsx
│   │   │   ├── RulesView.tsx
│   │   │   └── VacantFlatsView.tsx
│   │   ├── receipts/
│   │   │   ├── BillingCalculator.tsx
│   │   │   ├── BillingHistory.tsx
│   │   │   ├── ReceiptCard.tsx
│   │   │   └── ReceiptModal.tsx
│   │   ├── tenant/
│   │   │   └── TenantPortalView.tsx
│   │   └── tenants/
│   │       ├── MoveOutModal.tsx
│   │       ├── ReadmitTenantModal.tsx
│   │       ├── TenantDirectory.tsx
│   │       ├── TenantFormModal.tsx
│   │       └── TenantHistoryModal.tsx
│   ├── hooks/
│   │   ├── useAuthAndData.ts
│   │   └── useReceiptSearch.ts
│   ├── pages/
│   │   ├── LandlordProfilePage.tsx
│   │   ├── MainPage.tsx                  # Route orchestrator + lazy/Suspense views
│   │   └── SearchPage.tsx
│   ├── services/
│   │   ├── driveService.ts
│   │   ├── firebase.ts
│   │   └── publicService.ts
│   ├── types/
│   │   └── index.ts
│   ├── utils/
│   │   ├── adminEmails.ts
│   │   ├── constants.ts
│   │   ├── formatters.ts
│   │   └── searchHelpers.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── vite-env.d.ts
├── firebase-applet-config.json
├── firebase-blueprint.json
├── firestore.rules
├── index.html                            # Google Fonts (Inter, Hind Siliguri, Noto Sans Bengali)
├── metadata.json
├── package.json
├── tsconfig.json
├── vercel.json
└── vite.config.ts                        # Manual vendor chunking & dev server config
```

---

## Local Setup

### Prerequisites
- Node.js & npm
- A Firebase project with **Google Authentication** and **Cloud Firestore** enabled
- A deployed **Google Apps Script** web app for Google Drive document uploads

### 1. Install dependencies
```bash
npm install
```

### 2. Configure Firebase
1. Create or select a Firebase project and enable **Google** under Sign-in providers.
2. Add `localhost` to Firebase Authentication **Authorized domains**.
3. Update `firebase-applet-config.json` with your Firebase web app config (`projectId`, `apiKey`, `authDomain`, `firestoreDatabaseId`, `storageBucket`, `messagingSenderId`, `appId`, `measurementId`).
4. Update administrator Gmail addresses in both `src/utils/adminEmails.ts` and `firestore.rules`.
5. Deploy `firestore.rules` to your Firestore database.

### 3. Configure Google Drive Upload Script
1. Deploy the Google Apps Script web app expected by `src/services/driveService.ts` with upload and delete handlers for your target Drive folder.
2. Set the `/exec` URL in the Admin **Building Profile** settings (or update `DEFAULT_DRIVE_SCRIPT_URL` in `src/services/driveService.ts`).
3. Ensure uploaded file sharing permissions allow viewing links from the portal.

> Upload limit is **10 MB per file**. Empty URL strings are guarded against overwriting already-saved Google Drive links during tenant profile saves.

### 4. Run & verify
```bash
npm run dev       # Starts Vite dev server on port 3000
npx tsc --noEmit  # Type-check without emitting files
npm run build     # Production build into dist/
npm run preview   # Preview production build locally
```

---

## Environment Variables

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Optional build-time alias loaded by `vite.config.ts` and mapped to `process.env.API_KEY` / `process.env.GEMINI_API_KEY`. Not required for runtime features currently used by the app. |

> Never put privileged server secrets in Vite client environment variables, because all Vite-defined variables are bundled into browser code.

---

## Deployment to Vercel

1. Push the repository to GitHub (or another Git provider).
2. Import the project into **Vercel** with these build settings:
   - **Framework preset:** `Vite`
   - **Install command:** `npm install`
   - **Build command:** `npm run build`
   - **Output directory:** `dist`
3. Deploy via the dashboard or CLI:
   ```bash
   npx vercel --prod
   ```
4. Add your Vercel production and preview domains to Firebase Authentication **Authorized domains**.
5. Deploy the matching `firestore.rules` to the same Firebase project.

`vercel.json` handles SPA client-side route rewrites to `index.html` and cache revalidation headers for images and `favicon.ico`.

---

## Security & Architecture Notes

- **Admin Auth:** Protected by Firebase Google Sign-In combined with an email allowlist in `src/utils/adminEmails.ts` and `firestore.rules` (`isOwner(userId)`).
- **Firestore Rules Coverage:** The repository's `firestore.rules` explicitly secures:
  - `users/{userId}` and subcollections `tenants`, `receipts` (public read), `tenancy_history`, and append-only `activity_logs`
  - Top-level `tenant_docs` (public read, owner-prefixed doc ID validation on write), `notices`, and `vacant_flats`
  - Collection-group `/{path=**}/receipts/{receiptId}` (public read)
  - Catch-all deny rule for everything else
- **Additional Rules Needed for Production:** Workflows referencing `building_profile`, `building_rules`, `tenant_update_requests`, and `complaints` require matching Firestore rules to be deployed before full production enforcement.
- **Tenant Sessions:** Tenants authenticate via flat number + mobile number against Firestore receipts (with a `tenant_docs` fallback for newly added tenants without receipts). Verified sessions are cached in `localStorage` and revalidated against Firestore. There is **no** server-side password/PIN hashing service in this repository.
- **Guest Mode:** When not signed in as admin, tenant and receipt changes stay local to `localStorage` and are not synced to Firestore.

---

## Developer

**Md. Ruhul Amin**

- **GitHub:** `@ruhulamin18`
- **Repository:** `ruhulamin18/RentMaster`
- **WhatsApp:** +880 1816-648095
- **Email:** mdruhulaminridoy18@gmail.com

---

## License

**Proprietary — All Rights Reserved**  
© 2026 Md. Ruhul Amin. Unauthorized copying, distribution, or commercial use of this software without explicit permission is strictly prohibited.
