# Database Design

PostgreSQL, three tables. The full SQL is in [`server/src/db/schema.sql`](../server/src/db/schema.sql).

```mermaid
erDiagram
    USERS ||--o{ APPLICATIONS : "owns"
    APPLICATIONS ||--o{ APPLICATION_EVENTS : "has history"

    USERS {
        int id PK
        varchar full_name
        varchar email UK
        varchar password_hash
        int weekly_goal
        timestamptz created_at
    }

    APPLICATIONS {
        int id PK
        int user_id FK
        varchar company_name
        varchar job_title
        enum status
        enum priority
        text job_url
        varchar salary_range
        varchar location
        enum work_mode
        date applied_date
        timestamptz next_interview_date
        date follow_up_date
        varchar contact_name
        varchar contact_email
        text resume_url
        text cover_letter_url
        text notes
        jsonb checklist
        timestamptz created_at
        timestamptz updated_at
    }

    APPLICATION_EVENTS {
        int id PK
        int application_id FK
        enum from_status
        enum to_status
        timestamptz created_at
    }
```

## Design decisions (useful for the presentation)

| Decision | Why |
| -------- | --- |
| **One user → many applications** (`user_id` foreign key) | Every query filters by `user_id`, which is how "users can only see their own records" is enforced. |
| **`ON DELETE CASCADE`** | Deleting a user deletes their applications; deleting an application deletes its history. No orphan rows. |
| **Postgres `ENUM` types** for status, priority, work mode | The database itself refuses invalid values like `"Hired"`, even if a bug slips past the API. |
| **Separate `application_events` table** | Powers the timeline on the detail page and "recent activity" on the dashboard. Storing history in its own table is normal relational design (one row per change). |
| **`checklist` as `JSONB`** | A small list that is always read and written together with its application, so a separate table would add joins without benefit. |
| **`email UNIQUE`** | Two accounts cannot share an email. Emails are lowercased before saving. |
| **Indexes on `user_id` and `(user_id, status)`** | The two most common lookups: "all my applications" and "my applications in this column". |
| **`DATE` vs `TIMESTAMPTZ`** | Applied/follow-up dates are calendar days (no time zone issues); interviews have a time, stored in UTC and shown in the user's local time. |

## Changes compared to the proposal

The proposal's schema is kept, with these additions:

- `priority` — the proposal asks to "filter applications by status or priority".
- `work_mode` — the proposal mentions "location/remote status".
- `follow_up_date` — for "follow-up reminders".
- `contact_name`, `contact_email` — the detail page shows "contact info".
- `resume_url`, `cover_letter_url` — the "Document & Link Repository" feature.
- `checklist` — the detail page's "interview stage checklist".
- `created_at` on applications, and the `application_events` table — the detail page's "timeline".

The proposal lists both a 4-stage board (Applied, Interviewing, Offer, Rejected) and a 5-value status enum. We went with the **5 stages from the schema**: Wishlist, Applied, Interview, Offer, Rejected (Screen 3 also describes a 5-column board).

## Useful commands

```bash
npm run db:migrate     # create / update tables (also runs automatically when the server starts)
npm run db:seed        # add the demo account with sample data
docker exec -it jobtracker-db psql -U jobtracker   # open a SQL prompt
```

Inside `psql`: `\dt` lists tables, `\d applications` shows columns, `SELECT * FROM users;` shows users.
