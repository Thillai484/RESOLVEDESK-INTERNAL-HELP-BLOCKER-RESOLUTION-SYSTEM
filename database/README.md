# Database

## schema.sql

One file contains the complete ResolveDesk database schema. Run it once against your Supabase PostgreSQL database.

### What it creates

| # | Table | Description |
|---|---|---|
| 1 | `companies` | Multi-company support |
| 2 | `departments` | Company departments |
| 3 | `profiles` | Employee accounts (linked to Firebase UID) |
| 4 | `user_departments` | Profile ↔ Department mapping |
| 5 | `invitations` | Invitation-only onboarding |
| 6 | `request_categories` | Configurable request types |
| 7 | `requests` | Core help desk requests |
| 8 | `request_assignments` | Assignment history |
| 9 | `request_comments` | Threaded comments and internal notes |
| 10 | `request_history` | Activity timeline |
| 11 | `attachments` | Firebase Storage file references |
| 12 | `voice_recordings` | Audio uploads with transcription |
| 13 | `sla_policies` | Configurable SLA per priority |
| 14 | `escalations` | Request escalation records |
| 15 | `notifications` | In-app notification history |
| 16 | `audit_logs` | Admin audit trail |
| 17 | `blocker_impacts` | Workplace blocker tracking |
| 18 | `device_tokens` | Firebase FCM push tokens |
| 19 | `roles` | Role reference/lookup table |

### Enums created
`user_role`, `invitation_status`, `priority_level`, `request_status`, `blocker_status`, `notification_type`

### Seed data included
- 1 default company
- 5 departments (IT Support, HR, Finance, Operations, Administration)
- 6 request categories
- 4 SLA policies (one per priority level)

## How to Run

1. Open your **Supabase** project → **SQL Editor**
2. Paste the entire contents of `schema.sql`
3. Click **Run**

The script is idempotent-safe for a fresh database. For an existing database, check for conflicts before running.
