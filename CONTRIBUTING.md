# Contributing

This is a two-person team project. These rules keep `main` working at all times and make it obvious who did what (instructors can see this in the commit history).

## The golden rules

1. **Never push directly to `main`.** Every change goes through a pull request (PR).
2. **One branch = one task.** Small PRs are easier to review than giant ones.
3. **The other person reviews and merges.** Omadillo reviews Mohammed's PRs and vice versa.
4. **CI must be green ✅** before merging.
5. **Never commit `.env`** or any password / API key.

## Daily workflow

```bash
# 1. Start from the latest main
git checkout main
git pull

# 2. Create a branch for your task
git checkout -b feature/board-filter

# 3. Work, then commit in small steps
git add .
git commit -m "feat(board): add search filter to Kanban board"

# 4. Push your branch and open a pull request on GitHub
git push -u origin feature/board-filter
```

Then on GitHub: **Compare & pull request** → fill in the template → ask your teammate for a review.

If `main` changed while you were working:

```bash
git checkout main && git pull
git checkout feature/board-filter
git merge main          # fix any conflicts, then commit
```

## Branch names

| Prefix | Use for | Example |
| ------ | ------- | ------- |
| `feature/` | new functionality | `feature/csv-export` |
| `fix/` | bug fixes | `fix/login-redirect` |
| `docs/` | README / documentation | `docs/api-examples` |
| `refactor/` | code cleanup, no behaviour change | `refactor/api-client` |

## Commit messages

Format: `type(area): what changed`, written in the present tense.

```
feat(api): add priority filter to applications list
fix(board): card snaps back when drop fails
docs(readme): add deployment steps
test(auth): cover password change
style(ui): align dashboard cards on mobile
```

## Who owns what (from the proposal)

| Area | Owner | Files |
| ---- | ----- | ----- |
| UI components, styling, dashboard charts | Member 1 | `client/src/components`, `client/src/pages`, `client/src/index.css` |
| Auth, API routes, logo API integration | Member 2 | `server/src`, `client/src/utils/logo.js` |
| Database schema, tests, docs | Shared | `server/src/db`, `server/tests`, `docs/` |

Owning an area means you are responsible for it, not that the other person can't touch it.

## Before opening a PR

```bash
npm run lint    # code style
npm test        # all tests pass
npm run build   # frontend still builds
```

## Reviewing a PR

- Pull the branch and try it: `git fetch && git checkout feature/xyz && npm run dev`
- Leave comments on specific lines; approve when happy.
- Use **Squash and merge** so `main` gets one clean commit per feature.
- Delete the branch after merging.
