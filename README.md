# ResolveDesk — Internal Help & Blocker Resolution System

ResolveDesk is a centralized corporate platform for managing employee requests, internal support issues and workplace blockers. It enables employees to raise requests, support agents to resolve them, managers to monitor department performance, and administrators to manage the entire platform.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite, React Router DOM, Axios, Lucide React, Recharts |
| **Backend** | Java 25, Spring Boot 4.1, Spring Security, Spring Data JPA, Hibernate, Maven |
| **Database** | Supabase (PostgreSQL) — cloud only |
| **Auth** | Firebase Authentication (Google login, invitation-only) |
| **Storage** | Firebase Storage (file & voice uploads) |
| **Messaging** | Firebase Cloud Messaging (push notifications) |
| **Voice** | Browser MediaRecorder API + Smallest.ai Pulse (speech-to-text) |

---

## User Roles

| Role | Capabilities |
|---|---|
| **Employee** | Create requests, report blockers, upload files/voice, track status, comment |
| **Support Agent** | View & manage assigned requests, update status, add internal notes, escalate |
| **Manager** | Department dashboard, SLA monitoring, agent workload, analytics |
| **Administrator** | Invite employees, manage accounts/roles/departments, system-wide analytics, audit logs |

---

## Project Structure

```
ResolveDesk/
├── frontend/          # React + Vite application
├── backend/           # Spring Boot application
├── database/          # SQL migration scripts
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites
- Node.js v24+, npm v11+
- Java JDK 25, Maven 3.9+
- Supabase project (PostgreSQL)
- Firebase project (Auth, Storage, FCM)
- Smallest.ai account (voice transcription)

### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Backend
```bash
cd backend
./mvnw spring-boot:run
```

### Database
Run migration scripts in order from `database/migrations/`.

---

## Configuration

Copy the example environment files and fill in your credentials:
- `frontend/.env.example` → `frontend/.env`
- `backend/src/main/resources/application.yml` (use environment variables for secrets)

**Never commit real credentials, API keys or Firebase service-account files.**

---

## License

Private — All rights reserved.
