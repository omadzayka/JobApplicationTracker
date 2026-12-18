# Step-by-Step Team Guide

This guide explains **how** to set up and run this project as a two-person team on GitHub, and **why** each step matters. Follow it in order.

- **Part 1** is done once, by the person who owns the repository (we suggest Omadillo, as Project Manager).
- **Part 2** is done by **both** of you on your own computers.
- **Parts 3–7** are how you work every day until submission.

---

## Part 0: Before you start: understand what you are submitting

The code is complete and tested, but **you will present it**, and instructors usually ask questions like *"How does login work?"* or *"What happens when I drag a card?"*. Plan to spend real time reading the code (Part 4 tells you which files to read, in order). Check your course's rules on AI tools and outside help, and mention it if they ask you to.

---

## Part 1: One-time repository setup (repo owner)

### Step 1. Install the tools (both members)

| Tool | Why you need it | Check it works |
| ---- | --------------- | -------------- |
| [Node.js 22 LTS](https://nodejs.org) | Runs the backend and builds the frontend | `node -v` |
| [Git](https://git-scm.com) | Version control, i.e. saving snapshots of the code and sharing them | `git --version` |
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | Runs PostgreSQL without installing it manually | `docker --version` |
| [VS Code](https://code.visualstudio.com) (recommended) | Editor | — |

### Step 2. Tell Git who you are (both members)

```bash
git config --global user.name "Omadillo Nurmatov"
git config --global user.email "the-email-you-use-on-github@example.com"
```

**Why:** every commit is labelled with this name and email. If the email matches your GitHub account, GitHub shows your avatar on your commits and counts them as your contributions. Instructors often look at this to see who did what.

### Step 3. Create the GitHub repository

1. On GitHub: **+ → New repository**
2. Name: `job-application-tracker`
3. Visibility: **Public** (good for your portfolio) or **Private** if your course requires it
4. **Do NOT** tick "Add a README", ".gitignore" or "license". We already have them, and GitHub's versions would cause a conflict on the first push.
5. Click **Create repository**.

### Step 4. Upload the code

Unzip the project, open a terminal **inside the folder**, and run:

```bash
git init                      # turn the folder into a Git repository
git add .                     # stage all files (.gitignore keeps out node_modules and .env)
git status                    # CHECK: no .env file and no node_modules folder should be listed
git commit -m "chore: initial project setup"
git branch -M main            # name the main branch "main"
git remote add origin https://github.com/YOUR-USERNAME/job-application-tracker.git
git push -u origin main       # upload
```

**Why `git status` before committing:** once a password or secret is pushed to GitHub, it stays in the history even if you delete it later. The `.gitignore` file prevents this, but checking takes two seconds.

### Step 5. Fix the README badge

In `README.md`, replace both `YOUR-USERNAME` with your GitHub username. Commit and push. Now the CI badge at the top shows whether the tests pass.

### Step 6. Add your teammate

**Settings → Collaborators → Add people →** Mohammed's GitHub username. He must accept the email invitation.

**Why:** without this he can read the repo but cannot push branches.

### Step 7. Protect the `main` branch

**Settings → Branches → Add branch ruleset** (or "Add rule"), target `main`, and enable:
- ✅ **Require a pull request before merging** → required approvals: **1**
- ✅ **Require status checks to pass** → add **`test`** (the CI job; it appears after CI has run once)
- ✅ **Block force pushes**

**Why:** this makes it impossible to break `main` by accident. Every change must be reviewed by the other person and pass the automatic tests. It is also how professional teams work, and it leaves a clear record of each member's work in the pull request history.

### Step 8. Set up issues and a project board

1. **Issues → Labels:** keep the defaults; add `frontend`, `backend`, `database`.
2. **Projects → New project → Board.** Columns: *Todo, In progress, In review, Done.* Link it to the repo.
3. Create one issue per remaining task (see Part 5) and assign each to a person.

**Why:** your project *is* a Kanban board. Managing it with one is a nice touch to mention in the presentation, and the Project Manager role becomes visible.

---

## Part 2: Run it on your computer (both members)

```bash
# 1. Download the code (Mohammed; Omadillo already has it)
git clone https://github.com/YOUR-USERNAME/job-application-tracker.git
cd job-application-tracker

# 2. Install all libraries for server + client
npm install

# 3. Start PostgreSQL in Docker
docker compose up -d

# 4. Create your private settings file
cp server/.env.example server/.env        # Windows: copy server\.env.example server\.env

# 5. Create tables and demo data
npm run db:migrate
npm run db:seed

# 6. Start everything
npm run dev
```

Open http://localhost:5173 and log in with `demo@jobtracker.dev` / `password123`.

**Why each step:**

| Step | Why |
| ---- | --- |
| `npm install` | `node_modules` is never committed (it is huge and can be rebuilt), so each computer downloads the libraries listed in `package.json`. The root uses *npm workspaces*, so one command installs both `server` and `client`. |
| `docker compose up -d` | Gives you both an identical PostgreSQL 16 without installing it. `-d` runs it in the background. |
| `.env` | Holds secrets and machine-specific settings. Each person has their own, and it is never committed. `.env.example` documents which variables exist. |
| `db:migrate` | Runs `schema.sql` to create the tables. It is safe to run many times. |
| `db:seed` | Adds realistic demo data so the dashboard is not empty. Re-running it resets the demo account. |
| `npm run dev` | Starts the API (`:4000`) and React (`:5173`) together. Files reload automatically when you save. |

Also run `npm test`. You should see **29 passing tests**. If you do, your setup is correct.

---

## Part 3: The daily workflow (every change, both members)

This is the loop you repeat for **every** task, however small:

```
Issue → Branch → Code → Commit → Push → Pull Request → Review → Merge → Pull
```

### Worked example: Mohammed adds a "Export to CSV" button

```bash
git checkout main
git pull                                   # 1. get the latest code
git checkout -b feature/csv-export         # 2. new branch just for this task

# 3. ...write code, test in the browser...

npm run lint && npm test                   # 4. make sure nothing broke
git add .
git commit -m "feat(table): export applications to CSV"   # 5. save a snapshot
git push -u origin feature/csv-export      # 6. upload the branch
```

7. On GitHub, click **Compare & pull request**, fill in the template, and write `Closes #12` (the issue number) so the issue closes automatically.
8. **Omadillo reviews:** reads the changes, optionally runs them (`git fetch && git checkout feature/csv-export`), comments, and approves.
9. Once CI is green ✅, click **Squash and merge**, then **Delete branch**.
10. Both: `git checkout main && git pull`.

**Why this way:**
- **Branches** let you both work at the same time without overwriting each other.
- **Pull requests** mean every line is seen by two people. Bugs get caught, and both of you understand the whole codebase.
- **Small commits with clear messages** make the history readable, and you can undo one mistake without losing a day's work.
- **CI** runs the tests on a clean machine, which catches "works on my computer" problems.

### Avoiding merge conflicts

- Pull `main` often. Merge it into your branch if your PR is open for more than a day: `git merge main`.
- Don't both edit the same file at the same time. The ownership table in `CONTRIBUTING.md` helps with this.
- If a conflict happens: open the file, look for `<<<<<<<` and `>>>>>>>`, keep the right code, delete the markers, then `git add` and `git commit`. VS Code has buttons for this.

---

## Part 4: Learn the code (read in this order)

Each of you should be able to explain any part. Suggested split: each person reads their area first, then **explains it to the other** in a check-in.

**Backend (start here, it is shorter):**
1. `server/src/db/schema.sql`: the tables. Everything else is built on this.
2. `server/src/index.js` → `app.js`: how the server starts and which URL goes to which file.
3. `server/src/middleware/auth.js`: how login cookies and JWTs work.
4. `server/src/routes/auth.js`: register/login, bcrypt hashing.
5. `server/src/routes/applications.js`: CRUD; notice `user_id = $2` in every query.
6. `server/src/routes/stats.js`: dashboard numbers.
7. `server/tests/*.test.js`: the tests read like a specification of what the API does.

**Frontend:**
1. `client/src/main.jsx` → `App.jsx`: the route table and protected routes.
2. `client/src/api/client.js`: how the frontend talks to the backend.
3. `client/src/context/AuthContext.jsx`: how the app knows who is logged in.
4. `client/src/context/DataContext.jsx`: the refresh mechanism that keeps every page in sync.
5. `client/src/pages/Dashboard.jsx`, `Applications.jsx`, `Board.jsx`, `ApplicationDetail.jsx`
6. `client/src/components/AddEditJobModal.jsx`: forms and validation.

**Questions you should be able to answer:**
- Why are passwords hashed, and why with bcrypt instead of just encrypting them?
- Why is the token in an HTTP-only cookie and not in `localStorage`?
- What stops user A from deleting user B's application?
- What is an *optimistic update* and what happens if the server fails?
- Why does the server validate input if the form already does?
- What does `$1` in a SQL query protect against? (SQL injection)
- What happens, step by step, when you drag a card? (See the README's Architecture section.)

---

## Part 5: Plan from today to submission

You are at the end of **Phase 3 (Frontend, Dec 7 – Dec 18)**. Suggested issues:

**Now – Dec 18 (finish Phase 3)**
- [ ] *(Omadillo)* Repository setup: Part 1, steps 3–8
- [ ] *(both)* Get it running locally: Part 2
- [ ] *(both)* Read your half of the code and present it to each other: Part 4
- [ ] *(Member 1)* Make the design yours: colours in `client/src/index.css` (`@theme`), app name, landing page text
- [ ] *(Member 2)* Get a free Logo.dev key and add it to `client/.env`

**Dec 19 – submission (Phase 4)**
- [ ] *(Member 2)* Deploy (README → Deployment) and put the live link in the README
- [ ] *(both)* Test on real phones: register, add, drag, edit, delete. Open an issue for every bug.
- [ ] *(Member 1)* Retake the screenshots in `docs/screenshots/` with your own data
- [ ] *(optional, one each)* Pick one item from the README's Roadmap and build it through the PR workflow. This is a good way to show your own contribution.
- [ ] *(both)* Prepare the presentation (below)

**Presentation outline (10 minutes)**
1. Problem and target users (1 min)
2. Live demo (4 min): register → add an application → drag on the board → dashboard updates → detail page notes and checklist → filter the table → phone view
3. Architecture and database diagram from the README (2 min)
4. Security: hashing, cookies, ownership checks, the test that proves it (1 min)
5. Teamwork: show the GitHub Project board, a pull request with review comments, and CI (1 min)
6. Challenges and what you learned (1 min)

---

## Part 6: Pre-submission checklist

- [ ] `npm test`, `npm run lint` and `npm run build` all pass
- [ ] CI badge in the README is green
- [ ] README has your username, the live link and current screenshots
- [ ] No `.env` file in the repository (`git ls-files | grep .env` shows only the `.env.example` files)
- [ ] Both members have commits and reviewed pull requests
- [ ] The demo account works on the deployed site
- [ ] Repository is public, or the instructor has been added as a collaborator

---

## Part 7: Common Git problems

| Problem | Fix |
| ------- | --- |
| `rejected: non-fast-forward` when pushing | Someone pushed first. Run `git pull`, then push again. |
| Committed to `main` by mistake (not pushed yet) | `git branch feature/my-work` then `git reset --hard origin/main`. Your commit is now safe on the new branch. |
| Committed `.env` by mistake | Remove it with `git rm --cached server/.env`, commit, and **change every secret in it** (assume it is leaked). |
| "I want to throw away my local changes" | `git restore .` (careful: they are gone for good) |
| Branch is far behind main | `git checkout main && git pull && git checkout your-branch && git merge main` |
| `npm install` errors after pulling | Someone added a library. Run `npm install` again. If it still fails, delete `node_modules` and retry. |
