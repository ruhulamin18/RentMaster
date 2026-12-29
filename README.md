# 🏠 RentMaster - ভাড়া ব্যবস্থাপনা

<p>
  <strong>RentMaster</strong> is a professional building and rental management web application with a primarily Bengali interface and standard English terms for technical and billing operations.
  It provides a <strong>Public Portal</strong> for building information, an <strong>Admin Portal</strong> for rent and tenant operations, and a <strong>Tenant Portal</strong> for bills, receipts, complaints, and document management.
</p>

<p>
  <img alt="React" src="https://img.shields.io/badge/React-19-087ea4?logo=react&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.8-3178c6?logo=typescript&logoColor=white">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white">
  <img alt="Firebase" src="https://img.shields.io/badge/Firebase-Firestore%20%26%20Auth-ffca28?logo=firebase&logoColor=black">
  <img alt="Google Drive" src="https://img.shields.io/badge/Storage-Google%20Drive-4285f4?logo=googledrive&logoColor=white">
  <img alt="Status" src="https://img.shields.io/badge/status-active-success">
</p>

## Table of Contents

- [System Architecture](#system-architecture)
- [Key Features](#key-features)
- [Tenant Lifecycle & Billing Flow](#tenant-lifecycle--billing-flow)
- [Firestore Data Model](#firestore-data-model)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Environment Variables](#environment-variables)
- [Local Setup](#local-setup)
- [Deployment to Vercel](#deployment-to-vercel)
- [Security & Architecture Notes](#security--architecture-notes)
- [Developed By](#developed-by)
- [License](#license)

## System Architecture

```mermaid
flowchart TB
    subgraph Users["User Roles"]
        P["Public Visitor"]
        T["Tenant (Current / Former)"]
        A["Admin / Landlord"]
    end

    subgraph SPA["RentMaster SPA (React 19 + TypeScript + Vite 6)"]
        MP["MainPage.tsx<br/>(Router Shell + Lazy Views)"]
        PUB["Public Portal<br/>(Search, Notices, Vacant, Rules, Contact)"]
        TEN["TenantPortalView<br/>(Bills, Receipts, Complaints, Profile, Docs)"]
        ADM["Admin Workspace<br/>(Dashboard, Directory, Calculator, History,<br/>Settings, Vacant, Notices, Complaints)"]
        HOOKS["Custom Hooks<br/>(useAuthAndData, useReceiptSearch)"]
    end

    subgraph Services["Service Layer"]
        FB["firebase.ts<br/>(Auth, Firestore CRUD, Activity Logs)"]
        PS["publicService.ts<br/>(Portal Auth, Sync, Requests, Complaints)"]
        DS["driveService.ts<br/>(Upload / Delete via Apps Script)"]
    end

    subgraph Cloud["Backend & Storage"]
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
    HOOKS -. "Guest mode" .-> LS
    TEN -. "Session cache" .-> LS
```

## Key Features

### Public Portal
- Browse available vacant flats synced directly with the admin workspace.
- Read published building notices, including pinned announcements.
- View ordered building rules and guidelines.
- Access building and landlord contact details, including house number, address, and postal code.
- Send direct WhatsApp inquiries with a prefilled Bengali message.
- Search rent receipts by flat number, tenant name, phone, month, house name, or landlord details.

### Admin Portal
- Sign in with Google using an administrator email allowlist.
- Monitor building-wide KPIs from the Admin Dashboard: occupied/vacant flats, total due, pending profile requests, open complaints, and recent receipts.
- Manage building profile settings and default gas, garbage, water, and electricity rates.
- Handle the complete tenant lifecycle: add, edit, delete, **Move Out** with optional due settlement, **Re-admit** former tenants, and inspect full **Tenancy History** and **Activity Logs**.
- Guard occupied flats against duplicate active assignments during tenant creation or editing.
- Use **View as Tenant** to preview any tenant's portal and return to the admin workspace.
- Calculate monthly rent and utility bills, save or update receipts matched by `tenantId`, and settle prior unpaid balances.
- Generate and export digital rent receipt/memo JPG images with **Paid**, **Due**, **Advance/Refund**, and **Late Paid** status indicators.
- Filter full billing history including receipts for moved-out tenants (`প্রাক্তন` badge).
- Review and approve or reject tenant profile update requests.
- Manage tenant complaints (`pending` → `in_progress` → `resolved`), notices, vacant flats, and building rules.
- Protect destructive actions (Logout, Delete, Move Out) with a unified portal-rendered confirmation dialog (`ConfirmModal`).
- Manage tenant photos, NID/identity files (image or PDF), and unlimited **Other Documents** via Google Drive.

> **Credential status:** Server-backed password/PIN management and server-side salted password hashing are not implemented in this repository. The Tenant Portal verifies a flat number together with the tenant mobile number recorded in Firestore.

### Tenant Portal
- Log in by matching a flat number and mobile number against Firestore rent receipts, with a `tenant_docs` fallback for newly added tenants who do not yet have a receipt.
- Revalidate the browser session against the latest matching Firestore records.
- View billing summaries, payment history, and itemized receipts with clear balance labels (**পাওনা** for due, **ফেরত পাবে** for refundable credit, and **হিসাব সমান** for settled).
- Submit profile name/mobile update requests for admin approval.
- Submit complaints and track their resolution status.
- Manage documents synced through Google Apps Script and Google Drive:
  - A **single-file Profile photo** slot.
  - A **single-file NID/identity document** slot.
  - An unlimited, sequentially numbered **Other Documents** list (up to 10 MB per file).

## Tenant Lifecycle & Billing Flow

```mermaid
flowchart LR
    A["New Tenant<br/>(active)"] --> B["Occupied Flat<br/>(Active Tenancy)"]
    B --> C["Monthly Billing<br/>(Calculator & Receipts)"]
    C --> D{"remainingDue"}
    D -- "> 0" --> D1["পাওনা<br/>(Due)"]
    D -- "< 0" --> D2["ফেরত পাবে<br/>(Refundable Credit)"]
    D -- "= 0" --> D3["হিসাব সমান<br/>(Settled)"]
    D1 --> E["Move Out"]
    D2 --> E
    D3 --> E
    E --> F{"Settle Balance?"}
    F -- "Yes" --> G["tenancy_history<br/>finalDue = 0"]
    F -- "No" --> H["tenancy_history<br/>finalDue = remainingDue"]
    G --> I["moved_out<br/>Flat listed in vacant_flats"]
    H --> I
    I --> J["Re-admit Tenant<br/>(New Tenancy)"]
    J --> B
```

### Balance Display Reference

| `remainingDue` | Meaning | Displayed Label | Amount Format |
| --- | --- | --- | --- |
| Positive (`> 0`) | Tenant owes rent/bills | **পাওনা** | `৳amount` |
| Negative (`< 0`) | Overpaid / refundable credit | **ফেরত পাবে** | `৳abs(amount)` |
| Zero (`0`) | No outstanding balance | **হিসাব সমান** | `৳0.00` |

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
        number remainingDue
        boolean isLatePaid
    }

    TENANCY_HISTORY {
        string id PK
        string tenancyId
        number tenantId
        string flatNo
        string tenantName
        number monthlyRent
        number remainingDue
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
    TENANTS ||--o{ RECEIPTS : "linked by tenantId"
    TENANTS ||--o{ TENANCY_HISTORY : "tracks stays"
    USERS ||--o{ TENANT_DOCS : "syncs docs"
```

## Tech Stack

### Application and Build

| Technology | Package / Version |
| --- | --- |
| React | `react` `^19.2.3`, `react-dom` `^19.2.3` |
| TypeScript | `~5.8.2` |
| Vite | `^6.2.0` |
| React plugin for Vite | `@vitejs/plugin-react` `^5.0.0` |
| Framer Motion | `framer-motion` `^12.38.0` |
| Icons | `lucide-react` `^1.85.0` |
| Receipt image export | `html-to-image` `^1.11.13` |
| Node type definitions | `@types/node` `^22.14.0` |

### Services, Styling, and Architecture

| Area | Implementation |
| --- | --- |
| Authentication | Firebase Authentication with Google sign-in |
| Database | Cloud Firestore |
| Document storage | Google Drive through a Google Apps Script web app |
| Styling | Tailwind CSS (CDN in `index.html`) plus component/page CSS |
| Typography | Google Fonts: `Inter`, `Hind Siliguri`, `Noto Sans Bengali`, `sans-serif` |
| Code splitting | Route/tab-level `React.lazy()` + `Suspense` with vendor `manualChunks` in `vite.config.ts` |
| Hosting & SPA routing | Vite in development; Vercel rewrites in `vercel.json` |

The project does **not** use Firebase Storage or a separate SQL database. The `api/` directory exists in the workspace but contains no API implementation.

## Project Structure

```text
RentMaster/
├── api/                                  # Present in workspace; currently empty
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
│   │   │   ├── ConfirmModal.tsx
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
│   │   ├── MainPage.tsx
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
├── index.html
├── metadata.json
├── package.json
├── package-lock.json
├── README.md
├── tsconfig.json
├── vercel.json
└── vite.config.ts
```

## Environment Variables

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Optional build-time alias loaded by `vite.config.ts` with `loadEnv` and exposed to `process.env.API_KEY` and `process.env.GEMINI_API_KEY`. No Gemini runtime integration is currently used by the application. |

Create a local `.env.local` only if you intentionally use this build-time alias:

```env
GEMINI_API_KEY=replace_with_your_key
```

Do not place privileged credentials in a Vite browser variable. Because Vite variables and build-time definitions are delivered to browser code, only public/non-sensitive values should be used.

Firebase client configuration is read from `firebase-applet-config.json` (`projectId`, `apiKey`, `authDomain`, `firestoreDatabaseId`, `storageBucket`, `messagingSenderId`, `appId`, `measurementId`). Authorization must always be enforced via Firebase Authentication and Firestore Security Rules.

Google Drive settings are configured in `src/services/driveService.ts` (`DEFAULT_DRIVE_SCRIPT_URL`) and can be overridden in the admin Building Profile via `LandlordInfo.driveUploadScriptUrl`.

## Local Setup

### Prerequisites
- Node.js and npm
- A Firebase project with **Google Authentication** and **Cloud Firestore** enabled
- A deployed **Google Apps Script** web app for Google Drive uploads

### 1. Install dependencies
```bash
npm install
```

### 2. Configure Firebase
1. Create or select a Firebase project.
2. Enable **Google** under Firebase Authentication Sign-in providers.
3. Add `localhost` and your local hostnames to Authorized domains.
4. Update `firebase-applet-config.json` with your Firebase web app configuration.
5. Update `src/utils/adminEmails.ts` and `firestore.rules` with the exact administrator Gmail addresses.
6. Deploy `firestore.rules` to your Firestore database.

### 3. Configure Google Drive
1. Deploy the Google Apps Script web app expected by `src/services/driveService.ts`.
2. Configure upload and delete handlers for the target Drive folder.
3. Set the Apps Script `/exec` URL in the admin Building Profile settings or update `DEFAULT_DRIVE_SCRIPT_URL`.
4. Confirm Drive file sharing permissions match your portal requirements.

Uploaded files are limited to **10 MB** in `uploadFileToDrive`.

### 4. Run locally
```bash
npm run dev
```

The Vite dev server runs on host `0.0.0.0` and port `3000`.

Type-check, build, and preview:

```bash
npx tsc --noEmit
npm run build
npm run preview
```

## Deployment to Vercel

1. Push the repository to GitHub or another Git provider.
2. Import the repository into Vercel with these build settings:

   ```text
   Framework preset: Vite
   Install command: npm install
   Build command: npm run build
   Output directory: dist
   ```

3. Add `GEMINI_API_KEY` only if you intentionally use that optional build-time alias.
4. Deploy from the dashboard or CLI:

   ```bash
   npx vercel
   npx vercel --prod
   ```

5. Add Vercel production and preview domains to Firebase Authentication Authorized domains.
6. Deploy the matching `firestore.rules` to the same Firebase project and database.

`vercel.json` rewrites all paths to `index.html` for SPA routing and applies cache revalidation headers to images and `favicon.ico`.

## Security & Architecture Notes

- **Admin authentication:** Google sign-in combined with an email allowlist in `src/utils/constants.ts` and `src/utils/adminEmails.ts`, enforced server-side in `firestore.rules` (`isAdmin()` / `isOwner(userId)`).
- **Firestore rules coverage:** Explicitly secures `users/{userId}`, `tenants`, `receipts` (public read), `tenancy_history`, append-only `activity_logs`, `tenant_docs` (public read, owner-prefixed doc ID validation on write), `notices`, `vacant_flats`, and collection-group `receipts` reads, with a catch-all deny rule.
- **Additional rules for production:** Workflows referencing `building_profile`, `building_rules`, `tenant_update_requests`, and `complaints` require matching Firestore rules to be deployed before production use.
- **Tenant sessions:** Verified using flat number plus mobile number against Firestore receipts (with a `tenant_docs` fallback when no receipt exists yet). Sessions are stored in `localStorage` and revalidated against Firestore.
- **Cross-environment persistence:** Tenants and receipts live in Cloud Firestore. Guest-mode entries use `localStorage` and are not cloud-synchronized.
- **Document persistence:** Document metadata and URLs are stored in Firestore/tenant state, while file bytes are sent through Apps Script to Google Drive.

## 👨‍💻 Developed By

**Ruhul Amin**

- **GitHub:** [@ruhulamin18](https://github.com/ruhulamin18)
- **Repository:** [ruhulamin18/RentMaster](https://github.com/ruhulamin18/RentMaster)
- **WhatsApp:** [+880 1816-648095](https://wa.me/8801816648095)
- **Email:** [mdruhulaminridoy18@gmail.com](mailto:mdruhulaminridoy18@gmail.com)

---

## 📄 License

**Proprietary — All Rights Reserved**  
© 2026 Md. Ruhul Amin. Unauthorized copying, distribution, or commercial use of this software without explicit permission is strictly prohibited.
