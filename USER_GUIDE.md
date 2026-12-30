# ResolveDesk — User Guide

ResolveDesk is your company's internal help desk and blocker-resolution platform.
It has four roles: **Employee**, **Support Agent**, **Manager**, and **System Administrator**.

---

## 1. First-Time Login

1. Open the app URL (e.g. `http://localhost:5173` in development).
2. Click **Continue with Google** and sign in with your **company Google account**.
3. Access is **invitation-only** — if your account is not registered you will see
   *"No account found. Contact your administrator for an invitation."*
4. Once signed in you are taken to your role's dashboard automatically.

> **Tip:** you stay signed in between visits. Use the profile menu (top-right) →
> **Sign Out** to log out.

---

## 2. Administrator Setup (first time)

The first admin account is created directly in the database (see `create-admin.js`
in the project, or ask your developer). After that, everything is done from the UI:

1. Sign in as **Administrator** → you land on the **Dashboard**.
2. **Departments** (sidebar) — review the seeded departments (IT Support, HR,
   Finance, Operations, Administration) or add your own with **+ New Department**.
3. **Invitations** (sidebar) — invite your team (see section 3).
4. **SLA Policies** (sidebar) — response/resolution times per priority are
   pre-configured (LOW/MEDIUM/HIGH/CRITICAL); adjust and **Save** as needed.
5. Request **categories** are pre-seeded (Hardware, Software, Network/Access,
   HR, Facilities, General). They can be managed in the database if needed.

Verify your role: profile menu (top-right) shows your role pill — it must say
**ADMIN**.

---

## 3. Onboarding Employees

1. Go to **Invitations** → **Invite Employee**.
2. Fill in **Full Name**, **Email**, **Role** and optionally a **Department**.
3. Click **Send Invitation**.
4. A link of the form `/invite?token=…` is shown — **copy and send it to the
   employee** (there is no built-in email sender).
5. The employee opens the link, clicks **Accept Invitation with Google**, and
   signs in with the **same Google account as the invited email**.
6. Their profile is created automatically with the invited role and department.

- Pending invitations can be **revoked** (trash icon) before they are used.
- Under **Employees** you can edit a person's role/department, or use the
  power icon to **activate/deactivate** their account. A deactivated user is
  blocked at login immediately.

---

## 4. Using ResolveDesk as an Employee

- **Dashboard** — your personal stats and quick actions.
- **My Requests** — all requests you created. Click **New Request** to raise one:
  title, description, department, category and priority (priority drives the SLA
  due date).
- Open a request to:
  - read the conversation and the **timeline** (every status change is logged),
  - **comment** (public) and attach **files** or **voice messages**,
  - see the **SLA status**,
  - **reopen** a request if the resolution didn't fix the problem.
- **Blockers** — report a workplace blocker that affects many people
  (e.g. office Wi-Fi down) with impact details.
- **Notifications** — never miss updates; the bell icon shows unread count.
- **My Profile** (top-right menu) — update your name and phone number.

## 5. Using ResolveDesk as a Support Agent

- **Requests** shows the queue: requests **assigned to you** plus **unassigned**
  ones.
- Open an unassigned request and click **Accept Request** to take it, or wait
  for a manager/admin to assign it.
- Update the **status** following the workflow:
  `NEW → ASSIGNED → IN_PROGRESS → RESOLVED → CLOSED`
  (with `WAITING_FOR_EMPLOYEE` and `REOPENED` as needed).
- Use **Internal note** when commenting — only staff can see internal notes.
- Attach files/voice messages and monitor the **SLA indicator** on each request.

## 6. Using ResolveDesk as a Manager

- **Dashboard** — department-wide stats: open/resolved requests, SLA breaches,
  active blockers, team size.
- **Requests** — see all company requests; use filters (status, priority,
  department) and search.
- **Analytics** — charts of requests by status, priority, department and time.
- **Blockers** — monitor blocker impact analysis.
- You can **assign requests** to agents and update statuses like an agent.

## 7. Using ResolveDesk as a System Administrator

Everything a Manager can do, plus:

- **Employees** — invite, edit roles/departments, activate/deactivate.
- **Departments** — create, edit, deactivate departments.
- **Invitations** — send and revoke invitations, copy invite links.
- **SLA Policies** — configure response/resolution times per priority.
- **Audit Logs** — every admin action (invites, role changes, account
  activation/deactivation, department changes) is recorded here.

---

## 8. Typical Workflow (end to end)

1. **Admin** invites an employee → copies the invite link → sends it.
2. **Employee** opens the link → signs in with Google → lands on dashboard.
3. **Employee** creates a request (e.g. "VPN keeps disconnecting", HIGH).
4. **Agent** sees it in the queue → **Accept Request** → status `ASSIGNED`.
5. **Agent** sets `IN_PROGRESS`, adds comments/internal notes, attaches files.
6. **Agent** sets `RESOLVED` with a comment → employee is notified.
7. **Employee** verifies; if not fixed → **Reopen Request**; if fixed → staff
   closes it (`CLOSED`).
8. **Manager** watches analytics/SLA; **Admin** reviews audit logs.

---

## 9. Troubleshooting

| Problem | Cause / Fix |
|---|---|
| "No account found" at login | Your email has no profile — ask the admin for an invitation. |
| "Account deactivated" | Admin disabled your account — ask them to reactivate it. |
| Invitation link says invalid/used | Links are single-use and expire after 7 days — ask admin for a new invite. |
| Can't see a request | Employees see only their own; agents see unassigned + their own. |
| Buttons missing | Features are role-based — check the role pill in the profile menu. |

## 10. Technical Notes

- Frontend: React + Vite (`frontend/`), backend: Spring Boot (`backend/`),
  database: Supabase PostgreSQL, auth: Firebase Google sign-in (invitation-only).
- Run locally: `cd frontend && npm run dev` and
  `cd backend && java -jar target/backend-1.0.0.jar --spring.profiles.active=local`.
- Secrets live in `backend/src/main/resources/application-local.properties`
  and `frontend/.env` — never commit them.

## 11. Multi-Company Setup & Email (SMTP)

### Provisioning a new company
Each company needs its own first admin. With the backend running, call:

```
POST /api/setup/company
{ "companyName": "Acme Corp", "domain": "acme.com",
  "adminEmail": "admin@acme.com", "adminName": "Admin Name",
  "bootstrapKey": "<APP_BOOTSTRAP_KEY>" }
```

`APP_BOOTSTRAP_KEY` is set in `application-local.properties` (dev) — set a strong
value via env var in production. The endpoint is disabled when the key is unset.
The admin then signs in with Google; the backend links the account by email.

### Email delivery for invitations
Invitations send real email via SMTP. Configure in `application-local.properties`
or environment variables:

```
# Resend (current configuration)
SMTP_HOST=smtp.resend.com
SMTP_PORT=587
SMTP_USERNAME=resend
SMTP_PASSWORD=<resend-api-key>
APP_MAIL_FROM=ResolveDesk <onboarding@resend.dev>   # or a verified domain
APP_BASE_URL=http://localhost:5173
```

If SMTP is not configured or delivery fails, invitations are still created but
marked **FAILED** in the Invitations page — use **Resend** after fixing the
configuration, or copy the invite link and share it manually (FAILED invites can
still be accepted).

NOTE (Resend): until you verify a domain at resend.com/domains, mail can only be
delivered to your own Resend account email, and `APP_MAIL_FROM` must use
`onboarding@resend.dev`. After verifying e.g. `yourdomain.com`, set
`APP_MAIL_FROM=ResolveDesk <no-reply@yourdomain.com>`.
