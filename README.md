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

## Key Features

### Public Portal

- Browse vacant flats and their availability.
- Read published building notices, including pinned notices.
- Read building rules ordered by the admin.
- View building and landlord contact information.
- Send direct WhatsApp inquiries through a prefilled Bengali message.
- Search rent receipts by flat, tenant, phone, month, receipt, house, or building information.

### Admin Portal

- Sign in with Google using an administrator email allowlist.
- Manage building profile settings and default gas, garbage, water, and electricity values.
- Add, update, and remove tenants.
- Use **View as Tenant** to open a selected tenant's portal as a preview and return to the admin workspace.
- Calculate monthly rent and utility bills, save receipts, update existing records, and settle earlier unpaid balances.
- Generate and download digital rent receipt/memo images with **Paid**, **Due**, or **Advance** status.
- Review and approve or reject tenant profile update requests.
- Review tenant complaints and change their status between pending, in progress, and resolved.
- Publish, edit, pin, and delete notices.
- Manage vacant flat availability and building rules.
- Manage tenant photos, NID/identity images or PDFs, and unlimited **Other Documents** through Google Drive.

> **Credential status:** server-backed password/PIN management and server-side salted password hashing are **not implemented** in this repository. The current tenant portal verifies a flat number together with the tenant mobile number recorded in saved receipt data.

### Tenant Portal

- Log in by matching a flat number and mobile number against Firestore rent receipts.
- Revalidate the browser session against the latest matching receipt data.
- View rent receipts and billing summaries, including due, paid, partial, and late-paid status.
- Submit profile name/mobile update requests for admin approval.
- Submit complaints and track their status.
- Manage documents synced through Google Apps Script and Google Drive:
  - A **single-file Profile photo** slot.
  - A **single-file NID/identity document** slot.
  - An unlimited, sequentially numbered **Other Documents** list.

## Actual Tech Stack

### Application and Build

| Technology                 | Package / Version                        |
| -------------------------- | ---------------------------------------- |
| React                      | `react` `^19.2.3`, `react-dom` `^19.2.3` |
| TypeScript                 | `~5.8.2`                                 |
| Vite                       | `^6.2.0`                                 |
| React integration for Vite | `@vitejs/plugin-react` `^5.0.0`          |
| Framer Motion              | `framer-motion` `^12.38.0`               |
| Icons                      | `lucide-react` `^1.85.0`                 |
| Receipt image export       | `html-to-image` `^1.11.13`               |
| Node type definitions      | `@types/node` `^22.14.0`                 |

### Services and UI

| Area                   | Implementation                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------ |
| Authentication         | Firebase Authentication with Google sign-in                                                |
| Database               | Cloud Firestore                                                                            |
| Document storage       | Google Drive through a Google Apps Script web app                                          |
| Styling                | Tailwind CSS loaded through the CDN in `index.html`, plus component and page CSS utilities |
| Fonts                  | Google Fonts: Inter and Hind Siliguri                                                      |
| Receipt/export support | `html-to-image` (JPG export)                                                               |
| Hosting SPA routing    | Vite on local development; Vercel rewrites in `vercel.json`                                |

The project does **not** use Firebase Storage or a separate SQL database. The `api/` directory exists but contains no API implementation.

## Project Structure

```text
RentMaster/
├── api/                                  # Present in the workspace; currently empty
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
│   │       ├── TenantDirectory.tsx
│   │       └── TenantFormModal.tsx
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

## Environment Variables Setup

Only one environment variable name is referenced by repository code:

| Variable         | Purpose                                                                                                                                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GEMINI_API_KEY` | Loaded by `vite.config.ts` with `loadEnv` and exposed to build-time `process.env.API_KEY` and `process.env.GEMINI_API_KEY` aliases. No Gemini runtime integration is currently used by the application. |

Create a local `.env.local` only if you intentionally use this build-time alias:

```env
GEMINI_API_KEY=replace_with_your_key
```

Do not place privileged credentials in a Vite browser variable. Because Vite variables and build-time definitions are delivered to browser code, only public/non-sensitive values should be used.

Firebase configuration is not read from `.env` variables in the current source. `src/services/firebase.ts` imports `firebase-applet-config.json`, using fields such as `projectId`, `apiKey`, `authDomain`, `firestoreDatabaseId`, `storageBucket`, `messagingSenderId`, `appId`, and `measurementId`. Firebase client configuration should remain public; authorization must be enforced through Firebase Authentication and Firestore Security Rules.

Google Drive settings are also currently configured in source data:

- `src/services/driveService.ts` contains the default Apps Script URL and Drive folder ID.
- `LandlordInfo.driveUploadScriptUrl` allows an admin-configured Apps Script URL in the building settings UI.

## Local Setup

### Prerequisites

- Node.js and npm
- A Firebase project
- Google Authentication enabled in Firebase
- A Firestore database
- A deployed Google Apps Script web app for Google Drive uploads

### 1. Install dependencies

```bash
npm install
```

### 2. Configure Firebase

1. Create or select a Firebase project.
2. Enable **Google** in Firebase Authentication's Sign-in providers.
3. Add `localhost` and your intended local hostnames to Firebase Authentication Authorized domains.
4. Create/update `firebase-applet-config.json` with the Firebase web app configuration for the project:
   - `projectId`
   - `apiKey`
   - `authDomain`
   - `firestoreDatabaseId`
   - `storageBucket`
   - `messagingSenderId`
   - `appId`
   - `measurementId`
5. Update `src/utils/adminEmails.ts` and `firestore.rules` with the exact administrator Gmail addresses.
6. Deploy `firestore.rules` to the configured Firestore database.

Firebase client configuration identifies the backend but is not a substitute for security rules.

### 3. Configure Google Drive

1. Deploy the Google Apps Script web app expected by `src/services/driveService.ts`.
2. Configure the script to accept upload and delete requests and access the target Drive folder.
3. Set the Apps Script `/exec` URL in the admin Building Profile settings, or update `DEFAULT_DRIVE_SCRIPT_URL`.
4. Verify Drive sharing and file permissions for the desired deployment.

Uploaded files are limited to 10 MB in `uploadFileToDrive`. Profile photo and NID are one-file slots; other documents append sequentially.

### 4. Run locally

```bash
npm run dev
```

The Vite server uses host `0.0.0.0` and port `3000`.

Create and preview a production build:

```bash
npm run build
npm run preview
```

## Deployment to Vercel

1. Push the repository to GitHub or another Git provider.
2. Import the repository into Vercel.
3. Use these build settings:

   ```text
   Framework preset: Vite
   Install command: npm install
   Build command: npm run build
   Output directory: dist
   ```

4. Add `GEMINI_API_KEY` in Vercel Environment Variables only if you intentionally use that optional build-time alias.
5. Deploy from the dashboard or with the CLI:

   ```bash
   npx vercel
   npx vercel --prod
   ```

6. Add Vercel production and preview domains to Firebase Authentication Authorized domains.
7. Deploy the matching `firestore.rules` to the same Firebase project and database.

`vercel.json` rewrites all paths to `index.html` for the React single-page application and applies cache revalidation headers to images and `favicon.ico`.

## Security and Architecture Highlights

- **Admin authentication:** Google sign-in is combined with an email allowlist in `src/utils/constants.ts` and `src/utils/adminEmails.ts`, while `firestore.rules` separately requires a signed-in user with an allowlisted email and matching owner UID.
- **Firestore access:** public reads are enabled for published receipts, notices, and `tenant_docs`. Receipt and tenant subcollections are owner-controlled. `tenant_docs` writes validate required `ownerId` and `flatNo` fields and require the document ID to follow the `${ownerId}_...` pattern. The catch-all rule denies reads and writes not covered explicitly.
- **Rules coverage:** the included rules do not explicitly allow `building_profile`, `vacant_flats`, `building_rules`, `tenant_update_requests`, or `complaints`. Those workflows require matching Firestore rules to be deployed before production use.
- **Password/PIN handling:** there is no server API, password or PIN collection, password hash/salt storage, or server-backed credential service in the repository.
- **Tenant sessions:** portal login is verified with flat number plus mobile number, and the browser stores the verified session in `localStorage`. Session validation is re-run against Firestore receipts.
- **Cross-environment persistence:** tenants and receipts are stored in the shared Firestore project/database, so environments use the same data when they are configured with the same Firebase backend. Guest-mode tenants and receipts use `localStorage` and are not cloud-synchronized.
- **Document persistence:** document metadata and links are stored in Firestore or tenant state, while uploaded file bytes are sent through Apps Script to Google Drive.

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
