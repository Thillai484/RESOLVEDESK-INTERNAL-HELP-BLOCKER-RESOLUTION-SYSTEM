<div align="center">

# ResolveDesk

**Multi-Company Corporate Request & Blocker Resolution Platform**

[![Live Demo](https://img.shields.io/badge/Live%20App-Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](https://resolvedesk-app.netlify.app)
[![Backend API](https://img.shields.io/badge/Backend%20API-Railway-0B0D0E?style=for-the-badge&logo=railway&logoColor=white)](https://resolvedesk-backend-production.up.railway.app/api)
[![Java 25](https://img.shields.io/badge/Java-25-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)](https://adoptium.net/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.1-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![React 18](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)

[Live Demo](https://resolvedesk-app.netlify.app) · [Login](https://resolvedesk-app.netlify.app/login) · [Register Company](https://resolvedesk-app.netlify.app/register/admin) · [Employee Invite](https://resolvedesk-app.netlify.app/invite) · [User Guide](USER_GUIDE.md)

</div>

---

## Overview

**ResolveDesk** is a full-stack, multi-tenant enterprise support and blocker resolution platform built for organizations that need strict role isolation, accountable SLA tracking, rich multimedia evidence, and verified resolution reporting.

Each company operates inside its own isolated workspace with four independent role experiences — **System Administrator**, **Manager**, **Support Agent**, and **Employee** — wrapped in a polished **Royal Enterprise** UI supporting both **Midnight Navy** (dark) and **Warm Ivory** (light) themes.

---

## Live Links

| Resource | URL |
|---|---|
| **Live Application** | https://resolvedesk-app.netlify.app |
| **Sign In** | https://resolvedesk-app.netlify.app/login |
| **Company / Admin Registration** | https://resolvedesk-app.netlify.app/register/admin |
| **Join via Employee Invitation** | https://resolvedesk-app.netlify.app/invite |
| **Backend API Base URL** | `https://resolvedesk-backend-production.up.railway.app/api` |

---

## Screenshots

| Login Experience | Admin Command Center |
| :---: | :---: |
| ![ResolveDesk Login](docs/screenshots/login.jpg) | ![ResolveDesk Admin Dashboard](docs/screenshots/admin-dashboard.jpg) |

| Request Detail, SLA & Voice Notes | Analytics & Reports |
| :---: | :---: |
| ![ResolveDesk Request Detail](docs/screenshots/request-detail.png) | ![ResolveDesk Analytics](docs/screenshots/analytics.png) |

---

## Key Features

- **Multi-Company Tenant Isolation** — Self-serve company onboarding automatically provisions departments, request categories, and SLA policies. Every query and file path is strictly company-scoped.
- **Role-Based Access Control (4 Independent Workspaces)** — Dedicated dashboards, sidebars, and backend authorization for Admin, Manager, Support Agent, and Employee.
- **One-Step Request & Blocker Submission** — Attach images, PDFs, or office documents and record browser voice messages directly while creating a request or reporting a blocker.
- **Direct "Send To" Routing** — Employees can route requests and blockers directly to a **Support Agent** or **Manager**, or leave them unassigned for the Admin to assign.
- **Voice Messages + AI Transcription** — Browser `MediaRecorder` capture with interactive waveform playback (pause/resume/seek) and automatic asynchronous speech-to-text via **Smallest.ai Pulse**.
- **Mandatory Proof-of-Resolution PDF & Cost Tracking** — Support Agents and Managers must upload a **Resolution Report PDF** (plus optional **Resolution Amount / Cost in ₹**) before marking any request or blocker **Completed**.
- **Admin View-Only Monitoring** — Admins manage company settings, employees, departments (with clickable member rosters), SLA policies, and audit logs — while reviewing all uploaded media, uploader role tags, resolution PDFs, and costs in read-only mode.
- **Invitation-Only Onboarding** — Secure token-based invitations delivered via **Brevo / Resend HTTPS email APIs** (with SMTP fallback) plus copyable invite links and full invitation history.
- **SLA Monitoring & Escalations** — Automated scheduled SLA breach detection, priority targets, internal staff notes, and push notifications via Firebase Cloud Messaging.

---

## Role Matrix

| Role | Responsibilities |
|---|---|
| **Administrator** | Registers the company, invites employees, manages departments & SLA policies, monitors all requests/blockers/media/costs (view-only), assigns requests, views analytics & audit logs |
| **Manager** | Oversees managed department(s) and **My Team**, monitors blockers & SLA compliance, resolves requests/blockers with Resolution Report PDF & amount |
| **Support Agent** | Works on assigned requests, updates status, records internal notes, resolves requests/blockers with mandatory Resolution Report PDF & amount |
| **Employee** | Creates requests & reports blockers with proof files + voice notes, selects **Send To** resolver, tracks updates, views completed resolution reports, and reopens resolved requests |

---

## Architecture

```mermaid
flowchart LR
    User["Browser (4 Roles)"] --> Netlify["Frontend: React 18 + Vite 5<br/>(Netlify)"]
    Netlify -->|"HTTPS + Firebase Bearer Token"| Railway["Backend: Java 25 + Spring Boot 4.1<br/>(Railway Docker)"]
    Railway --> Supabase["Supabase PostgreSQL<br/>(19 Tables, Multi-Tenant)"]
    Railway --> Volume["Persistent Volume<br/>(/data/uploads · HMAC-Signed URLs)"]
    User --> FirebaseAuth["Firebase Auth<br/>(Google OAuth + Email/Password)"]
    Railway --> FirebaseAuth
    Railway --> Brevo["Brevo / Resend HTTPS API<br/>(Invitation Emails)"]
    Railway --> SmallestAI["Smallest.ai Pulse<br/>(Voice Transcription)"]
```

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18.3, Vite 5.4, React Router DOM 6, Axios, Lucide React, Recharts, CSS Modules |
| **Backend** | Java 25, Spring Boot 4.1.1, Spring Security, Spring Data JPA, Hibernate 7, Maven 3.9+ |
| **Database** | Supabase (PostgreSQL 17) |
| **Auth & Push** | Firebase Authentication (Google Sign-In & Email/Password), Firebase Cloud Messaging |
| **File & Voice Storage** | Server-side persistent disk (`/data/uploads`) with HMAC-signed URLs and HTTP `Range` seeking |
| **Email Delivery** | Brevo & Resend HTTPS REST APIs (port 443) with SMTP fallback |
| **Speech-to-Text** | Browser `MediaRecorder` API + Smallest.ai Pulse |
| **Deployment** | Netlify (Frontend SPA) · Railway (Dockerized Java 25 Backend + Persistent Volume) |

---

## Project Structure

```text
ResolveDesk/
├── frontend/                  # React 18 + Vite 5 SPA (deployed on Netlify)
│   ├── public/                # _redirects (SPA routing), firebase-messaging-sw.js
│   ├── src/
│   │   ├── components/        # Layout, dashboard shell, media upload/playback, ResolutionModal
│   │   ├── context/           # AuthContext, ThemeContext
│   │   ├── layouts/           # MainLayout with animated sidebar & transitions
│   │   ├── pages/             # Role dashboards, requests, blockers, admin, auth
│   │   ├── services/          # Axios API client, file upload API, Firebase setup
│   │   └── styles/            # Royal Enterprise design tokens & global styles
│   └── .env.example
├── backend/                   # Java 25 + Spring Boot 4.1 API (deployed on Railway)
│   ├── src/main/java/com/resolvedesk/backend/
│   │   ├── config/            # Security, CORS, Firebase initialization
│   │   ├── controller/        # REST controllers (auth, requests, blockers, files, admin, directory)
│   │   ├── exception/         # Global JSON error handling
│   │   ├── model/             # JPA entities, DTOs, enums
│   │   ├── repository/        # Spring Data JPA repositories
│   │   ├── security/          # Firebase ID token verification filter
│   │   └── service/           # Business logic, Brevo/Resend/SMTP mail, STT, HMAC storage, SLA
│   ├── Dockerfile             # Multi-stage Maven + Eclipse Temurin 25 JRE build
│   └── .env.example
├── database/
│   └── schema.sql             # Full PostgreSQL schema (19 tables)
├── netlify.toml               # Netlify build & SPA redirect configuration
├── USER_GUIDE.md              # End-user walkthrough guide
└── README.md
```

---

## Local Development

### Prerequisites
- **Node.js** 20+ & npm
- **Java JDK 25** & **Maven 3.9+**
- **Supabase** PostgreSQL database (initialized with [`database/schema.sql`](database/schema.sql))
- **Firebase** project (Authentication + Service Account JSON)
- Optional: **Brevo** / **Resend** API key (or SMTP), **Smallest.ai** API key

### 1. Backend
```bash
cd backend
# Configure environment variables from backend/.env.example
# (or create gitignored src/main/resources/application-local.properties)
mvn spring-boot:run
```
API runs at `http://localhost:8080/api`.

### 2. Frontend
```bash
cd frontend
cp .env.example .env    # Fill in VITE_FIREBASE_* and VITE_API_BASE_URL
npm install
npm run dev
```
App runs at `http://localhost:5173`.

### 3. Production Builds
```bash
# Frontend
cd frontend && npm run build

# Backend (Docker)
docker build -t resolvedesk-backend ./backend
```

---

## Environment Variables

Templates are provided without secrets:
- **Backend:** [`backend/.env.example`](backend/.env.example) (`SUPABASE_DB_*`, `FIREBASE_SERVICE_ACCOUNT_JSON`, `FIREBASE_PROJECT_ID`, `BREVO_API_KEY` / `RESEND_API_KEY`, `SMALLESTAI_API_KEY`, `APP_FILE_SECRET`, `APP_UPLOAD_DIR`, `APP_BASE_URL`, `CORS_ALLOWED_ORIGINS`)
- **Frontend:** [`frontend/.env.example`](frontend/.env.example) (`VITE_API_BASE_URL`, `VITE_FIREBASE_*`)

> **Security:** Never commit `.env`, `application-local.properties`, `firebase-service-account.json`, or API keys to Git.

---

## Author

**Thillai Maheshwaran R** — [@Thillai484](https://github.com/Thillai484)

---

## License

Private — All rights reserved.
