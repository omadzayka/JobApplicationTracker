# API Reference

Base URL: `/api` (development: `http://localhost:4000/api`).
All requests and responses use JSON. Authentication uses an **HTTP-only cookie** called `token`, set by `register` and `login`. The browser sends it automatically, so the frontend never touches the token.

🔒 = must be logged in (otherwise `401`).

## Errors

Every error has the same shape:

```json
{ "error": "Validation failed", "details": { "email": "Enter a valid email address" } }
```

| Status | Meaning |
| ------ | ------- |
| 400 | Invalid input — `details` lists one message per field |
| 401 | Not logged in, or the session expired |
| 404 | Not found (also returned for another user's records, so their ids are not revealed) |
| 409 | Email already registered |
| 429 | Too many login/register attempts (max 20 per 15 minutes) |
| 500 | Server error |

---

## Auth — `/api/auth`

| Method | Path | Body | Response |
| ------ | ---- | ---- | -------- |
| POST | `/auth/register` | `{ full_name, email, password }` | `201 { user }` + cookie |
| POST | `/auth/login` | `{ email, password }` | `200 { user }` + cookie |
| POST | `/auth/logout` | — | `204` (cookie cleared) |
| GET 🔒 | `/auth/me` | — | `200 { user }` |

Rules: name ≥ 2 characters, valid email (stored lowercase), password ≥ 8 characters. Passwords are hashed with **bcrypt**; the hash is never returned.

`user` object:

```json
{ "id": 1, "full_name": "Demo Student", "email": "demo@jobtracker.dev", "weekly_goal": 5, "created_at": "2026-12-16T09:00:00.000Z" }
```

## Profile — `/api/users` 🔒

| Method | Path | Body | Response |
| ------ | ---- | ---- | -------- |
| PATCH | `/users/me` | `{ full_name?, weekly_goal? }` (goal 0–100) | `200 { user }` |
| PUT | `/users/me/password` | `{ current_password, new_password }` | `204` |
| DELETE | `/users/me` | `{ password }` | `204` — deletes the account and all its applications |

## Applications — `/api/applications` 🔒

| Method | Path | Description |
| ------ | ---- | ----------- |
| GET | `/applications` | List your applications (filters below) |
| POST | `/applications` | Create one → `201 { application }` |
| GET | `/applications/:id` | One application + its status timeline → `{ application, events }` |
| PATCH | `/applications/:id` | Update only the fields you send → `{ application }` |
| PUT | `/applications/:id` | Same as PATCH |
| DELETE | `/applications/:id` | Delete → `204` |

### Query parameters for `GET /applications`

| Param | Example | Notes |
| ----- | ------- | ----- |
| `search` | `?search=intern` | Matches company, job title or location (case-insensitive) |
| `status` | `?status=Interview,Offer` | One or more statuses, comma-separated |
| `priority` | `?priority=High` | `Low`, `Medium` or `High` |
| `sort` | `?sort=company_name` | `applied_date`, `company_name`, `job_title`, `status`, `priority`, `next_interview_date`, `updated_at` (default), `created_at` |
| `order` | `?order=asc` | `asc` or `desc` (default) |

### Application fields

| Field | Type | Required | Notes |
| ----- | ---- | -------- | ----- |
| `company_name` | string ≤ 120 | ✅ | |
| `job_title` | string ≤ 120 | ✅ | |
| `status` | enum | | `Wishlist`, `Applied` (default), `Interview`, `Offer`, `Rejected` |
| `priority` | enum | | `Low`, `Medium` (default), `High` |
| `job_url` | URL | | must start with `http://` or `https://` |
| `salary_range` | string ≤ 60 | | free text, e.g. `€2,500/month` |
| `location` | string ≤ 120 | | |
| `work_mode` | enum | | `On-site`, `Hybrid`, `Remote` |
| `applied_date` | `YYYY-MM-DD` | | defaults to today unless status is `Wishlist` |
| `next_interview_date` | ISO date-time | | e.g. `2026-12-20T14:00:00.000Z` |
| `follow_up_date` | `YYYY-MM-DD` | | shows on the dashboard from 3 days before |
| `contact_name` | string ≤ 120 | | |
| `contact_email` | email | | |
| `resume_url` | URL | | link to the CV version you sent |
| `cover_letter_url` | URL | | |
| `notes` | string ≤ 10 000 | | |
| `checklist` | array | | `[{ "label": "Tailor CV", "done": true }]`, max 30 items |

Empty strings are stored as `null`. Read-only fields: `id`, `user_id`, `created_at`, `updated_at`.

**Automatic behaviour**
- Every status change adds a row to the timeline (`events`).
- Moving an application out of `Wishlist` fills in `applied_date` with today if it is empty.
- New applications get a default 5-step checklist.

### Example

```bash
# Log in and save the cookie
curl -c cookies.txt -H "Content-Type: application/json" \
  -d '{"email":"demo@jobtracker.dev","password":"password123"}' \
  http://localhost:4000/api/auth/login

# Create an application
curl -b cookies.txt -H "Content-Type: application/json" \
  -d '{"company_name":"Spotify","job_title":"Frontend Intern","status":"Applied"}' \
  http://localhost:4000/api/applications

# Move it to Interview
curl -b cookies.txt -X PATCH -H "Content-Type: application/json" \
  -d '{"status":"Interview"}' http://localhost:4000/api/applications/1
```

## Dashboard — `GET /api/stats` 🔒

```json
{
  "byStatus": { "Wishlist": 1, "Applied": 3, "Interview": 2, "Offer": 1, "Rejected": 1 },
  "summary": {
    "total": 8, "sent": 7, "interviews": 2, "offers": 1, "rejected": 1,
    "responseRate": 57.1, "interviewRate": 42.9, "offerRate": 14.3,
    "upcomingInterviewCount": 2
  },
  "weekly": { "goal": 5, "applied": 1 },
  "upcomingInterviews": [ { "id": 1, "company_name": "Spotify", "next_interview_date": "…" } ],
  "followUpsDue": [ { "id": 2, "company_name": "Google", "follow_up_date": "2026-12-18" } ],
  "recentActivity": [ { "company_name": "Shopify", "from_status": "Interview", "to_status": "Offer" } ]
}
```

**How the rates are calculated**
- `sent` = all applications except `Wishlist` (those were not sent yet)
- `responseRate` = (Interview + Offer + Rejected) ÷ sent — "did the company answer at all?"
- `interviewRate` = (Interview + Offer) ÷ sent
- `offerRate` = Offer ÷ sent
- `weekly.applied` = applications with `applied_date` since Monday of this week

## Health check

`GET /api/health` → `{ "status": "ok" }` when the server can reach the database. Useful for hosting platforms.
