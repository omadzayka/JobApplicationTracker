# JobTrack — Job Application Tracker
GITHUB REPOSITORY LINK = https://github.com/omadzayka/JobApplicationTracker

<!-- After you push to GitHub, replace YOUR-USERNAME below so the badge shows your CI status -->
[![CI](https://github.com/omadzayka/job-application-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/omadzayka/job-application-tracker/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)

A full-stack, Kanban-style tracker for job and internship applications. Add every job you apply to, drag it from **Wishlist → Applied → Interview → Offer / Rejected**, keep notes and interview dates in one place, and see how your search is going with live statistics.

> Web Programming course project by **Omadillo Nurmatov** (Project Manager, Developer) and **Mohammed Emara** (Developer).

<!-- Add your deployed link here once it is live -->
**Live demo:** _coming soon_ · **Demo login:** `demo@jobtracker.dev` / `password123` (after running the seed script)

![Dashboard](docs/screenshots/dashboard.png)

---

## Table of contents

- [Why we built it](#why-we-built-it)
- [Features](#features)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Available scripts](#available-scripts)
- [Project structure](#project-structure)
- [API overview](#api-overview)
- [Testing](#testing)
- [Deployment](#deployment)
- [Team and workflow](#team-and-workflow)
- [Challenges we solved](#challenges-we-solved)
- [Roadmap](#roadmap)
- [Credits](#credits)

## Why we built it

As students applying for internships, we kept losing track of where we had applied, who we had talked to and when to follow up. Spreadsheets get messy and emails get buried. JobTrack keeps everything on one board.

**Who it is for**
- University students applying for summer internships or co-op programs
- Recent graduates and early-career professionals in an active job search
- Career changers organising applications across different industries

## Features

| Feature | Details |
| ------- | ------- |
| 🔐 **Accounts** | Register, log in and log out. Passwords are hashed with bcrypt; sessions use a JWT in an HTTP-only cookie. Users can only see their own data. |
| 📋 **Kanban board** | 5 columns. Drag and drop cards between them (works with touch on phones). Each card also has a "Move to" menu for keyboard users. |
| 📊 **Table view** | Search by company, role or location; filter by status and priority; sort by any column. |
| ➕ **Full CRUD** | Add, view, edit and delete applications with company, title, link, salary, location, remote/hybrid/on-site, dates, contact and notes. |
| 📈 **Dashboard** | KPI cards (total applied, interviews scheduled, offers, response rate), a status doughnut chart, a weekly goal progress bar, and recent activity. |
| ⏰ **Reminders** | Upcoming interviews and follow-ups due (overdue ones are highlighted in red). |
| 📝 **Detail page** | Two-column layout: job info on the left; editable notes and an interview checklist on the right, plus a status timeline. |
| 📎 **Documents** | Link the exact CV and cover letter version you sent to each company. |
| 🏢 **Company logos** | Fetched automatically from the job link (Logo.dev, with a favicon fallback and then initials). |
| 👤 **Profile** | Change your name, weekly goal and password, or delete your account. |
| 📱 **Responsive** | Works on phones, tablets and desktops. |

## Screenshots

| Kanban board | Application detail |
| --- | --- |
| ![Board](docs/screenshots/board.png) | ![Detail](docs/screenshots/detail.png) |

| Applications table | Mobile |
| --- | --- |
| ![Table](docs/screenshots/table.png) | ![Mobile](docs/screenshots/mobile.png) |

## Tech stack

| Layer | Technology | Why we chose it |
| ----- | ---------- | --------------- |
| Frontend | **React 19** + **Vite** | Component-based UI; Vite gives instant reloads while developing |
| Routing | **React Router 7** | Separate URLs for each page, plus protected routes |
| Styling | **Tailwind CSS 4** | Fast, consistent, responsive styling without big CSS files |
| Charts | **Recharts** | Simple React chart components for the dashboard |
| Drag & drop | **dnd-kit** | Accessible drag and drop that also works on touch screens |
| Icons | **lucide-react** | Clean, consistent icon set |
| Backend | **Node.js 22** + **Express 5** | REST API in the same language as the frontend |
| Database | **PostgreSQL 16** (`pg`, plain SQL) | Relational data (users → applications → history), enums and foreign keys. Plain SQL helps us learn what the database really does. |
| Auth | **bcryptjs** + **jsonwebtoken** | Hashed passwords and stateless login tokens |
| Validation | **zod** | One clear rule list for every input on the server |
| Security | **helmet**, **express-rate-limit** | Safe HTTP headers; slows down password guessing |
| Testing | **Vitest** + **Supertest** | Fast tests for the API and helper functions |
| DevOps | **Docker Compose**, **GitHub Actions** | One command to start the database; automatic tests on every pull request |
| Logos | **Logo.dev** | Successor of the Clearbit Logo API named in our proposal (Clearbit's API shut down in December 2025) |

## Architecture

```mermaid
flowchart LR
    subgraph Browser
      UI[React app<br/>pages + components]
    end
    subgraph Server["Node.js / Express"]
      MW[helmet · json · cookies<br/>requireAuth · validate]
      R1["/api/auth"]
      R2["/api/applications"]
      R3["/api/stats"]
      R4["/api/users"]
    end
    DB[(PostgreSQL)]
    LOGO[Logo.dev / favicon API]

    UI -- "fetch /api/* (cookie)" --> MW
    MW --> R1 & R2 & R3 & R4
    R1 & R2 & R3 & R4 -- SQL --> DB
    UI -- "img src" --> LOGO
```

**How a request flows** (example: dragging a card to "Interview")
1. `Board.jsx` updates the card on screen immediately (*optimistic update*).
2. `api.updateApplication(id, { status: 'Interview' })` sends `PATCH /api/applications/:id`.
3. `requireAuth` reads the cookie and finds the user id; `validate` checks the body with zod.
4. The route updates the row **only if it belongs to that user**, and writes a timeline event, in one transaction.
5. The frontend calls `notifyChange()`, so the dashboard and table refetch fresh numbers.
6. If the server refuses, the card jumps back and an error is shown.

In development, Vite runs the frontend on `:5173` and forwards `/api` to Express on `:4000`. In production, Express serves the built React files itself, so there is **one server, one URL**.

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org) **20 or newer** (22 recommended): check with `node -v`
- [Git](https://git-scm.com)
- **PostgreSQL**, either:
  - **Option A (easiest):** [Docker Desktop](https://www.docker.com/products/docker-desktop/), which runs Postgres with one command, or
  - **Option B:** PostgreSQL installed directly, or a free hosted database (e.g. [Neon](https://neon.tech))

### 1. Clone and install

```bash
git clone https://github.com/omadzayka/JobApplicationTracker
cd job-application-tracker
npm install          # installs server + client in one go (npm workspaces)
```

### 2. Start the database

**Option A: Docker**
```bash
docker compose up -d
```
This starts Postgres on port 5432 with the user, password and both databases (`jobtracker` and `jobtracker_test`) already created.

**Option B: your own PostgreSQL.** Create two databases (`jobtracker` and `jobtracker_test`) and put their connection strings in the `.env` file in the next step.

### 3. Configure environment variables

```bash
cp server/.env.example server/.env
```

On Windows PowerShell, use `copy server\.env.example server\.env`. Then open `server/.env` and set `JWT_SECRET` to a long random string:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Optional: `cp client/.env.example client/.env` and add a free [Logo.dev](https://www.logo.dev) publishable key for real company logos.

### 4. Create the tables and demo data

```bash
npm run db:migrate
npm run db:seed      # optional: demo account demo@jobtracker.dev / password123
```

### 5. Run it

```bash
npm run dev
```

Open **http://localhost:5173** 🎉 (the API runs on http://localhost:4000).

### Troubleshooting

| Problem | Fix |
| ------- | --- |
| `Could not connect to the database` | Is Docker running? Run `docker compose ps`. Check `DATABASE_URL` in `server/.env`. |
| `port 5432 already in use` | Another Postgres is running. Stop it, or change the port in `docker-compose.yml` **and** in `DATABASE_URL`. |
| `Cannot reach the server` in the app | The API is not running. Look at the terminal for errors. |
| Logos show initials only | Normal without internet access or for unknown companies. Add a Logo.dev key for better results. |

## Available scripts

Run these from the **project root**:

| Command | What it does |
| ------- | ------------ |
| `npm run dev` | Starts API (:4000) and frontend (:5173) together with live reload |
| `npm test` | Runs all API and frontend tests |
| `npm run lint` | Checks the frontend code style with ESLint |
| `npm run build` | Builds the frontend for production into `client/dist` |
| `npm start` | Runs the production server (serves the API **and** the built frontend) |
| `npm run db:migrate` | Creates or updates the database tables |
| `npm run db:seed` | Resets the demo account with sample applications |

## Project structure

```
job-application-tracker/
├── client/                     # React frontend (Vite)
│   ├── src/
│   │   ├── api/client.js       # every call to the backend lives here
│   │   ├── components/         # reusable UI pieces
│   │   │   ├── AddEditJobModal.jsx       # add/edit form with validation
│   │   │   ├── AnalyticsSummaryWidget.jsx# KPI cards
│   │   │   ├── ApplicationCard.jsx       # Kanban card
│   │   │   ├── StatusBadge.jsx           # coloured status pill
│   │   │   ├── StatusChart.jsx           # doughnut chart
│   │   │   ├── CompanyLogo.jsx           # logo with fallback
│   │   │   ├── Layout.jsx                # navbar + page shell
│   │   │   └── RouteGuards.jsx           # protected / public-only routes
│   │   ├── context/            # global state (logged-in user, refresh signal)
│   │   ├── pages/              # one file per URL
│   │   ├── utils/              # helpers + their tests
│   │   ├── App.jsx             # route table
│   │   └── main.jsx            # entry point
│   └── vite.config.js          # dev proxy /api → :4000
├── server/                     # Express REST API
│   ├── src/
│   │   ├── db/                 # schema.sql, migrate, seed, connection pool
│   │   ├── middleware/         # auth, validation, error handling
│   │   ├── routes/             # auth, users, applications, stats
│   │   ├── utils/validation.js # zod rules for all input
│   │   ├── app.js              # builds the Express app
│   │   └── index.js            # starts the server
│   ├── tests/                  # API tests (Vitest + Supertest)
│   └── .env.example
├── docs/                       # API, database and team guide
├── .github/                    # CI workflow, PR + issue templates
├── docker-compose.yml          # local PostgreSQL
└── package.json                # root scripts (npm workspaces)
```

## API overview

| Method | Endpoint | Description |
| ------ | -------- | ----------- |
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in |
| POST | `/api/auth/logout` | Log out |
| GET | `/api/auth/me` | Current user |
| GET | `/api/applications` | List, with `search`, `status`, `priority`, `sort`, `order` |
| POST | `/api/applications` | Create |
| GET | `/api/applications/:id` | One application + timeline |
| PATCH | `/api/applications/:id` | Update some fields |
| DELETE | `/api/applications/:id` | Delete |
| GET | `/api/stats` | Dashboard numbers |
| PATCH | `/api/users/me` | Update profile |
| PUT | `/api/users/me/password` | Change password |
| DELETE | `/api/users/me` | Delete account |

Full request/response examples are in **[docs/API.md](docs/API.md)**. The database design is in **[docs/DATABASE.md](docs/DATABASE.md)**.

## Testing

```bash
npm test
```

- **29 tests** in total. The **API tests** (`server/tests`) run against a real PostgreSQL test database and cover registration, login, logout, wrong passwords, forged tokens, validation, full CRUD, search/filter/sort, the status timeline, dashboard statistics, and **that one user can never read or change another user's data**.
- **Frontend tests** (`client/src/utils/utils.test.js`) cover date helpers, logo domain detection and form validation.
- **GitHub Actions** runs lint, tests and build automatically on every push and pull request.

## Deployment

The app deploys as **one Node.js service plus one PostgreSQL database**. Example with [Render](https://render.com) and [Neon](https://neon.tech), both of which offer free plans for small projects (check their current limits):

1. Create a Postgres database on Neon and copy its connection string.
2. On Render: **New → Web Service** → connect this GitHub repo.
3. Settings:
   - **Build command:** `npm install --include=dev && npm run build`
   - **Start command:** `npm start`
4. Environment variables:
   - `NODE_ENV=production`
   - `DATABASE_URL=<your Neon connection string>`
   - `DATABASE_SSL=true`
   - `JWT_SECRET=<long random string>`
   - `VITE_LOGO_DEV_TOKEN=<optional Logo.dev key>`
5. Deploy. Tables are created automatically on startup. Run the seed once from Render's shell if you want demo data: `npm run db:seed`.

## Team and workflow

| Member | Role | Responsibilities |
| ------ | ---- | ---------------- |
| **Omadillo Nurmatov** | Project Manager & Developer | Planning, UI components, responsive styling, dashboard charts |
| **Mohammed Emara** | Developer | Authentication, REST API, database, company logo integration |

- Work is tracked with **GitHub Issues** and a **GitHub Projects** board.
- Every change goes through a **feature branch → pull request → review by the other member → squash merge**.
- We meet twice a week for short check-ins.

See **[CONTRIBUTING.md](CONTRIBUTING.md)** for the full workflow and **[docs/STEP_BY_STEP_GUIDE.md](docs/STEP_BY_STEP_GUIDE.md)** for how we set the project up.

### Timeline

| Phase | Dates | Work |
| ----- | ----- | ---- |
| 1. Planning & design | Nov 20 – Nov 26 | Proposal, wireframes, repository, database schema |
| 2. Backend & database | Nov 27 – Dec 6 | PostgreSQL, authentication, CRUD API |
| 3. Frontend | Dec 7 – Dec 18 | Pages, forms, board, filters, charts |
| 4. Testing & deployment | Dec 19 – submission | Tests, bug fixes, deployment, presentation |

## Challenges we solved

**Keeping the dashboard in sync.** When a card moves on the board, the dashboard numbers must change too. Every successful create/update/delete calls `notifyChange()` from `DataContext`. Pages that show data list its `refreshKey` as a dependency and refetch from the server, so the server stays the single source of truth.

**Instant-feeling drag and drop.** Waiting for the server before moving a card feels slow. The board moves the card first (*optimistic update*), then saves. If saving fails, it moves the card back and shows the error.

**Data privacy between users.** Every SQL query includes `WHERE user_id = $userId`. Asking for someone else's application returns `404`, which doesn't even confirm that the id exists. A dedicated test checks this.

**Avoiding scope creep.** We built and tested core CRUD, authentication and filtering first, and added extras (timeline, checklist, logos) only after those were stable.

**A shut-down external API.** Our proposal planned to use the Clearbit Logo API, which shut down in December 2025. We switched to its successor, Logo.dev, with a free fallback so the app never shows broken images.

## Roadmap

- [ ] Export applications to CSV
- [ ] Email reminders the day before an interview
- [ ] Dark mode
- [ ] Reorder cards within a column
- [ ] Salary normalisation with a currency API

## Credits

- Project idea inspired by [Mocklingo](https://mocklingo.com)'s list of portfolio project ideas
- Company logos by [Logo.dev](https://www.logo.dev)
- Icons by [Lucide](https://lucide.dev)

## Challenges and Debugs

| `container name "/jobtracker-db" is already in use` | A database container from an earlier copy exists. Run `docker rm -f jobtracker-db`, then `docker compose up -d`, `npm run db:migrate` and `npm run db:seed`. |
| `EADDRINUSE: address already in use :::4000` | The app is already running in another terminal. Close it, or run `Stop-Process -Name node -Force` (Windows). |
| Blank page with no errors | A file such as `client/index.html` or `client/src/main.jsx` is empty. Check for empty files and restore them. |
| `Failed to resolve import "./pages/…"` | A file name is misspelled or has the wrong capital letters. Names must match exactly, because Linux (GitHub Actions, Render) treats `Dashboard.jsx` and `DashBoard.jsx` as different files. |
| `Invalid package.json: Unexpected end of JSON input` | `package.json` is empty. Restore its contents. |

## License

[MIT](LICENSE) © 2026 Omadillo Nurmatov & Mohammed Emara
