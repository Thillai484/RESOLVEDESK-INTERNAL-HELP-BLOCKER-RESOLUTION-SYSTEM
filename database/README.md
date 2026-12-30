# Database Migrations

All migrations use plain SQL and are numbered sequentially. Run them in order against your Supabase PostgreSQL database.

## Order

| File | Description |
|---|---|
| V1 | companies |
| V2 | departments (without manager FK) |
| V3 | profiles |
| V4 | departments.manager_id FK (after profiles) |
| V5 | user_departments |
| V6 | invitations |
| V7 | request_categories |
| V8 | requests |
| V9 | request_assignments |
| V10 | request_comments |
| V11 | request_history |
| V12 | attachments |
| V13 | voice_recordings |
| V14 | sla_policies |
| V15 | escalations |
| V16 | notifications |
| V17 | audit_logs |
| V18 | blocker_impacts |
| V19 | device_tokens |
| V20 | seed default data |

## How to Run

1. Open your Supabase project → SQL Editor
2. Run each file in order (V1 → V20)
3. Or run all at once using the Supabase CLI:

```bash
supabase db push
```

## Notes
- All tables use UUID primary keys
- `uuid-ossp` extension is enabled in V1
- Custom ENUM types are created alongside their first table
- V20 seeds one default company, SLA policies, departments and categories
