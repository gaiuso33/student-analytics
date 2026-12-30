# Student Analytics Dashboard

**Version 1.5.0** · previous version: 1.4.0

A web dashboard for schools and departments to track student performance: grades, GPA trends, course
difficulty and students at risk. Staff sign in with their own accounts; administrators can enter, import and
edit data, while viewers get read-only access.

- [What it does](#what-it-does)
- [How it works](#how-it-works)
- [Repository layout](#repository-layout)
- [Run it locally](#run-it-locally)
- [Configuration](#configuration)
- [Accounts, roles and security](#accounts-roles-and-security)
- [API overview](#api-overview)
- [Testing](#testing)
- [Automatic checks (CI)](#automatic-checks-ci)
- [Deployment](#deployment)
- [Release checklist and tagging a release](#release-checklist-and-tagging-a-release)
- [Known limitations](#known-limitations)
- [Roadmap](#roadmap)
- [Troubleshooting](#troubleshooting)
- [Version history](#version-history)

---

## What it does

**Dashboards**
- **Overview:** total students, average and highest GPA, pass rate; **insights** in plain language (how GPA and pass rate moved
  since the previous semester, students who dropped or improved sharply, the course with the lowest pass rate); top students,
  hardest courses, at-risk students;
  charts for average GPA by semester, grade distribution (A to F) and average score per course (with the pass-mark line).
- **Students:** every result as a row. Search by name or course; filter by course, semester, score range and
  "at-risk students only"; sort any column; page through 10/25/50/100 rows. All of this is kept in the page
  address, so a filtered view can be bookmarked or shared. At-risk students carry a badge.
- **Student detail:** cumulative GPA, risk status, GPA per semester chart, and every result with its letter grade.
- **Courses:** average score, pass rate and number of students per course, hardest first.
- **Export:** download the current filtered, sorted list as a CSV (opens in Excel).

**Follow-ups for at-risk students (intervention tracking)**
- On each student's page, record what is being done to support them: meeting, tutoring, counselling, parent or guardian
  contact, referral or other, with a note and an optional due date. Mark items done, reopen, edit.
- **Follow-ups** screen: every open follow-up across all students (soonest due first, overdue ones flagged), plus the list of
  **at-risk students who have no open follow-up yet**, which is the to-do list for staff.
- The Overview's at-risk list marks students with no follow-up, and an insight reports how many are unattended.
- **Owners and reminders:** every follow-up can be assigned to a staff member or administrator (it starts with whoever records it).
  Staff see a **"Your follow-ups"** card on the Overview, a count badge on the Follow-ups menu item, and an *Assigned to me* /
  *Needs attention* filter. Items are flagged **Overdue** or **Due soon** (within 2 days by default).
- **Optional email digests:** people who add an email address on their Account page get one short email a day listing how many of their
  follow-ups are overdue or due soon, with a link to the dashboard. Emails never contain notes and, by default, no student names.
- Staff and administrators can record; everyone signed in can read. Notes are never copied into the audit log.

**Student IDs and class-level access**
- Students can have an optional **student ID** (admission number), unique across the school. Two students may share a name when their IDs
  differ. The CSV import matches by ID first, and refuses to guess when a name could mean more than one student.
- Students can belong to a **class** (for example "JSS 2A"). Staff and viewers can be **limited to certain classes**: they then see only
  those students everywhere (lists, statistics, insights, follow-ups, reminders and emails). Administrators always see everyone.

**Data entry (administrators)**
- Add, rename and delete students; add, edit and delete individual results (with confirmation on deletes).
- **Bulk import** from CSV: preview first, matching of existing students and courses ignoring capital letters, choice
  of keeping or replacing existing scores, all-or-nothing safety if any row has a problem.
- Manage staff accounts: create users, change roles, deactivate/reactivate, reset passwords.
- **Audit log** of sign-ins, failed sign-ins and every data change.

**Everything else**
- Light and dark theme (follows your system until you choose), phone-friendly layout with a collapsible menu,
  keyboard-accessible tables and forms, loading and error states with retry on every panel.

### Business rules

| Rule | Default | Where to change |
|------|---------|-----------------|
| A result passes when score ≥ | **40** (an E) | `PASS_MARK` (backend) and `PASS_MARK` in `frontend/src/utils/grades.js`: keep both equal |
| Grade bands | A 70+, B 60+, C 50+, D 45+, E 40+, F below 40 (Nigerian university scale) | `backend/grading.py` and `frontend/src/utils/grades.js`; a test fails if they differ |
| Grade points | A=5, B=4, C=3, D=2, E=1, F=0 | same two files |
| Cumulative GPA | average grade points over all of a student's results | |
| Semester GPA | the same, for one semester | |
| A student is **at risk** when cumulative GPA is below | **2.4** (out of 5) | `AT_RISK_GPA` (backend) |

## How it works

```
Browser ──HTTPS──> Caddy ─┬─ /api/*  ──> Gunicorn + Flask ──> SQLite (volume)
                          └─ everything else: the built React app
```

- **Frontend:** React 19, Vite 7, React Router, Recharts. Talks to the API with a bearer token kept in the browser
  tab (cleared when the tab closes).
- **Backend:** Flask, SQLite (WAL mode), Gunicorn. Passwords hashed with scrypt; login tokens are signed and expire.
- **One address in production:** Caddy serves the site and forwards `/api` to the backend, so there is no CORS setup and
  the backend is never exposed directly. Caddy also gets and renews the HTTPS certificate automatically.

## Repository layout

```
student-analytics/
├── .github/  # automation: tests on every change (CI), dependency updates
│   ├── workflows/  # CI pipeline  [ci.yml]
│   └── dependabot.yml
├── backend/  # Flask + SQLite API
│   ├── tests/  # automated API tests  [base.py, test_api.py, test_auth.py, test_backup_restore.py, test_class_access.py, test_demo_accounts.py, test_grading.py, test_import.py, test_insights.py, test_interventions.py, test_reminders.py, test_student_ids.py, test_write.py]
│   ├── .dockerignore
│   ├── .env.example
│   ├── .gitignore
│   ├── app.py  # app factory and read endpoints
│   ├── auth.py  # login, tokens, roles, audit helper, throttling
│   ├── config.py  # settings and business rules
│   ├── db.py  # schema, connections and migrations
│   ├── Dockerfile
│   ├── grading.py  # the grading scale: bands, points and the SQL view
│   ├── importer.py  # bulk CSV import
│   ├── insights.py  # plain-language findings for the Overview page
│   ├── interventions.py  # follow-up tracking, owners and reminders
│   ├── manage.py  # command-line account management and send-reminders
│   ├── README.md
│   ├── reminder_emails.py  # email digests of due follow-ups
│   ├── requirements.txt
│   ├── scope.py  # who may see which students (class-level access)
│   ├── seed.py  # demo data
│   ├── users.py  # user management, class access and audit log endpoints
│   ├── validation.py  # input validation rules
│   ├── verify_backup.py  # checks a backup is valid before restoring it
│   ├── write.py  # add/edit/delete students and results
│   └── wsgi.py  # production entry point (gunicorn)
├── docs/  # extra guides
│   └── deploy-demo.md  # free demo hosting walkthrough (Render + Netlify)
├── frontend/  # React + Vite app
│   ├── e2e/  # browser tests (Playwright)  [account.spec.js, auth.spec.js, constants.js, failure-reporter.js, followups.spec.js, helpers.js, ids-and-classes.spec.js, import.spec.js, layout.spec.js, reminders.spec.js, smoke.spec.js, students.spec.js, users.spec.js]
│   ├── public/  # static files (theme-init.js, SPA redirects)  [_redirects, theme-init.js]
│   ├── src/
│   │   ├── api/  # API client (adds the login token)  [client.js]
│   │   ├── auth/  # sign-in state and route guards  [AuthProvider.jsx, context.js, RequireAdmin.jsx, RequireAuth.jsx, useAuth.js]
│   │   ├── components/  # shared UI pieces
│   │   │   ├── AsyncCard.jsx
│   │   │   ├── AtRiskStudents.jsx
│   │   │   ├── ChartCard.jsx
│   │   │   ├── Charts.jsx
│   │   │   ├── CourseDifficulty.jsx
│   │   │   ├── EmailSettings.jsx
│   │   │   ├── ErrorBoundary.jsx
│   │   │   ├── Filters.jsx
│   │   │   ├── InsightsCard.jsx
│   │   │   ├── InterventionForm.jsx
│   │   │   ├── InterventionsPanel.jsx
│   │   │   ├── Leaderboard.jsx
│   │   │   ├── NameForm.jsx
│   │   │   ├── Pagination.jsx
│   │   │   ├── RemindersCard.jsx
│   │   │   ├── ResultForm.jsx
│   │   │   ├── ScopeNotice.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── StatsCards.jsx
│   │   │   ├── StudentTable.jsx
│   │   │   └── ThemeToggle.jsx
│   │   ├── hooks/  # useFetch, useTheme  [useFetch.js, useTheme.js]
│   │   ├── pages/  # one file per screen
│   │   │   ├── AccountPage.jsx
│   │   │   ├── AuditPage.jsx
│   │   │   ├── CoursesPage.jsx
│   │   │   ├── FollowUpsPage.jsx
│   │   │   ├── ImportPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── NewStudentPage.jsx
│   │   │   ├── NotFoundPage.jsx
│   │   │   ├── OverviewPage.jsx
│   │   │   ├── StudentDetailPage.jsx
│   │   │   ├── StudentsPage.jsx
│   │   │   └── UsersPage.jsx
│   │   ├── styles/  # all CSS, light and dark themes  [dashboard.css]
│   │   ├── utils/  # filtering, sorting, grades, CSV, validation (+ unit tests)  [csv.js, csv.test.js, grades.js, grades.test.js, interventions.js, interventions.test.js, reminders.js, reminders.test.js, roles.js, students.js, students.test.js, validate.js, validate.test.js, viewState.js, viewState.test.js]
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .dockerignore
│   ├── .env.example
│   ├── .env.production
│   ├── Dockerfile
│   ├── eslint.config.js
│   ├── index.html
│   ├── playwright.config.js  # starts a throwaway backend + website for the browser tests
│   ├── README.md
│   └── vitest.config.js  # keeps the unit-test runner away from the browser tests
├── .env.example  # production settings template
├── .gitignore
├── backup.sh  # database backup script
├── Caddyfile  # HTTPS, security headers, /api proxy, static site
├── docker-compose.yml  # production stack: web + backend + volumes
├── netlify.toml  # website build settings for Netlify (demo hosting)
├── README.md
├── render.yaml  # API settings for Render (demo hosting)
└── restore.sh  # restores a backup (checks it first, saves current data)
```

Your frontend folder also keeps its own `package.json`, `package-lock.json`, `vite.config.js` and `eslint.config.js`.

## Run it locally

You need **Node.js 20.19+ or 22.12+** (check with `node -v`) and **Python 3.10+** (tested on 3.12).

### 1. Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
export SECRET_KEY="$(python3 -c 'import secrets; print(secrets.token_hex(32))')"
python app.py                      # http://127.0.0.1:5000
```

On the first start the database is created, filled with **demo data** (40 fake students, 6 courses, 4 semesters),
and an **admin account** is created. To choose the admin login yourself, export `ADMIN_USERNAME` and
`ADMIN_PASSWORD` (at least 10 characters) before the first start. Otherwise a random password is printed
**once** in the terminal.

Reset to fresh demo data: stop the server, delete `backend/students.db`, start again (this deletes accounts too).
Set `SEED_DEMO_DATA=0` to start with an empty database.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                        # http://localhost:5173
```

Sign in with the admin account. The dev server calls the API at `http://127.0.0.1:5000` (see `frontend/.env.example`).

> `npm run preview` serves a production build, which expects the API on the same address (`/api`). For day-to-day
> work use `npm run dev`.

## Configuration

### Backend environment variables

Exported in the terminal (or set in `.env` for Docker). The backend does **not** read `.env` files by itself.

| Variable | Default | Purpose |
|----------|---------|---------|
| `SECRET_KEY` | *(random per start)* | Signs login tokens. **Required in production** (`wsgi.py` refuses to start without it). If it changes, everyone is signed out |
| `ADMIN_USERNAME` | `admin` | First-run administrator (only used while there are no users) |
| `ADMIN_PASSWORD` | *(random, printed once)* | First-run administrator password, minimum 10 characters |
| `DEMO_VIEWER_USERNAME` / `DEMO_VIEWER_PASSWORD` | *(none)* | Optional read-only account created on first run, for sharing a demo without the admin login |
| `DEMO_LOGIN` | `0` | Set `1` to show **Try the demo** on the sign-in page: one click signs visitors in as the demo viewer, with no password. Needs `DEMO_VIEWER_USERNAME`. **Never turn this on where real student data is stored:** anyone with the address could read it |
| `DEMO_STAFF_USERNAME` / `DEMO_STAFF_PASSWORD` | *(none)* | Optional teacher account limited to the first class, to show class-level access in a demo |
| `PORT` | `8000` in Docker, `5000` for `python app.py` | Port to listen on; hosting platforms such as Render set it themselves |
| `FLASK_DEBUG` | `1` | `python app.py` only: set `0` to turn off debug mode and auto-reload (the browser tests do) |
| `SEED_DEMO_DATA` | `1` locally, `0` in Docker | Fill an empty database with fake students |
| `DATABASE` | `students.db` | Path of the SQLite file |
| `PASS_MARK` | `40` | Passing score |
| `AT_RISK_GPA` | `2.4` | At-risk threshold |
| `TOKEN_MAX_AGE` | `28800` | Sign-in lifetime in seconds (8 hours) |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Allowed browser origins (only needed when the site and API are on different addresses). `python app.py` also allows any localhost port automatically |
| `REMINDER_DAYS_AHEAD` | `2` | Follow-ups due within this many days (and overdue ones) count as needing attention |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_SECURITY` | *(email off)* | Your mail provider's SMTP settings for reminder emails (`SMTP_SECURITY`: `starttls`, `ssl` or `none`). Nothing is sent unless `SMTP_HOST` is set |
| `MAIL_FROM`, `SITE_URL` | `SMTP_USER`, `http://localhost:5173` | Sender shown on emails, and the site address used in their link |
| `REMINDER_INCLUDE_NAMES` | `0` | `1` also lists student names in the emails (notes are never included) |
| `INSIGHT_GPA_CHANGE` | `1.0` | How far a student's semester GPA must move to be listed as improving or declining |
| `LOGIN_MAX_FAILS` / `LOGIN_LOCK_SECONDS` | `5` / `60` | Failed-sign-in lockout |
| `MAX_IMPORT_ROWS` | `5000` | Rows per CSV import (file size limit is 2 MB) |

### Frontend environment variables

| Variable | Purpose |
|----------|---------|
| `VITE_API_BASE_URL` | Where the API lives. Dev: `http://127.0.0.1:5000`. Docker build: empty (same address). Split hosting: the API's full URL |

## Accounts, roles and security

| Role | Can do |
|------|--------|
| **Viewer** | See every dashboard, student and follow-up, export CSV, change own password |
| **Staff** | Everything a viewer can, plus record, edit and complete follow-ups |
| **Administrator** | Everything staff can, plus delete follow-ups, add/edit/delete students and results, import CSV, manage users, read the audit log |

- Permissions are enforced **on the server**, not just hidden in the interface. Class-level access is applied in one place for every
  request, so no screen or endpoint can forget it; asking for a student from another class gets the same "not found" as for one that doesn't exist.
- Passwords: minimum 10 characters, hashed (scrypt). Changing a password, role or status signs that user out everywhere.
- Five wrong passwords for a username locks it for a minute. Messages never reveal whether a username exists.
- Administrators can't change their own role or status, so at least one administrator always remains.
- Accounts are deactivated rather than deleted, so the audit log always makes sense.
- Follow-up notes can be sensitive. Every signed-in user can read them, so give viewer accounts only to people who should see them,
  and tell staff to keep notes factual.
- API responses are marked non-cacheable; the production proxy adds HTTPS, HSTS and a strict Content-Security-Policy.
- Command line (inside `backend/`, or `docker compose exec backend ...` in production):
  `python manage.py create-user alice --role staff` (roles: `admin`, `staff`, `viewer`) and `python manage.py set-password alice`.

**Student records are personal data.** Before real use, decide who may have accounts, make sure the people whose
data you hold are covered by your institution's data-protection rules, keep backups somewhere private, and only
serve the site over HTTPS.

## API overview

All endpoints need `Authorization: Bearer <token>` except `GET /api/health`, `POST /api/auth/login` and `GET` / `POST /api/auth/demo`.
The full reference, with request and response shapes, is in [`backend/README.md`](backend/README.md).

| Area | Endpoints |
|------|-----------|
| Sign-in and account | `POST /api/auth/login`, `GET` / `POST /api/auth/demo` (is the demo on / sign in to it), `GET` / `PATCH /api/auth/me` (your email address), `POST /api/auth/change-password` |
| Read (anyone signed in) | `GET /api/students`, `/api/students/<id>`, `/api/courses`, `/api/analytics`, `/api/top-students`, `/api/course-difficulty`, `/api/at-risk-students`, `/api/gpa-trend`, `/api/insights`, `/api/interventions`, `/api/students/<id>/interventions`, `/api/reminders` |
| Write (staff or admin) | `POST /api/students/<id>/interventions`, `PATCH /api/interventions/<id>`, `GET /api/assignees` |
| Write (admin) | `POST/PUT/DELETE /api/students…`, `POST /api/students/<id>/records`, `PUT/DELETE /api/records/<id>`, `DELETE /api/interventions/<id>`, `POST /api/import` |
| Admin | `GET/POST /api/users`, `PATCH /api/users/<id>`, `GET /api/audit` |

Errors are JSON: `{ "error": "...", "message": "..." }` with the matching HTTP status.

### CSV import format

Columns **Student, Course, Semester, Score** (any order; `Name`, `Term`, `Subject`, `Marks` also work; extra columns
are ignored). Comma, semicolon or tab separated. The file from "Export CSV" can be imported again as is.
In the app: **Import data** in the sidebar, which also offers a template download.

## Testing

```bash
# Backend: 174 tests (API, sign-in and roles, writes, user admin, CSV import, insights, CORS, demo accounts, follow-ups, reminders and email digests, database migrations, student IDs, class access, backup and restore)
cd backend && python3 -m unittest discover -s tests -v

# Frontend: 52 unit tests in 8 files (filtering, sorting, paging, grades, CSV, form validation, follow-ups, reminders)
cd frontend && npm ci                     # once, installs exactly what package-lock.json lists
npm test                                  # runs "vitest run"
```

### Unit tests (Vitest)

```bash
cd frontend
npm test            # or: npx vitest run
```

These are the `src/**/*.test.js` files (filtering, sorting, paging, grades, CSV, form validation, follow-ups, reminders, the Students page's address mapping): 52 tests in 8 files.
`vitest.config.js` limits Vitest to those files; the browser tests in `e2e/` use a different runner and are run with `npm run test:e2e`.

### Browser tests (Playwright)

59 tests (all passing in 1.5.0) drive a real Chromium browser through the actual screens: sign-in and permissions (viewer, staff, administrator),
adding, editing and deleting students and results, filters, sorting, paging and CSV export, CSV import, student IDs, classes and limited access, follow-ups, reminders and owners, user
management, changing your password, dark mode, the phone menu, and a smoke test that opens every page and fails on any
JavaScript error.

They start their **own** backend (empty database, port 5100) and website (port 5273), so they never touch your running
app or your data. Every test creates its own uniquely named records.

```bash
cd frontend
npm ci                                     # once, if you haven't already (installs @playwright/test)
npx playwright install chromium            # downloads the test browser (about 150 MB), once

npm run test:e2e                           # run everything (builds the site first, then about a minute)
npx playwright test e2e/auth.spec.js       # one file
npx playwright test --ui                   # interactive runner: step through, see each screen
npx playwright show-report                 # HTML report after a run (traces and screenshots of failures)
```

- The tests run against a **production build** of the site (fast and stable, like the real thing), built into `e2e/.tmp`. For
  debugging you can use the slower Vite dev server instead: `E2E_DEV=1 npx playwright test`.
- Needs the backend's virtual environment (`backend/.venv`) to exist, and ports 5100 and 5273 to be free.
  Set `E2E_PYTHON` to use a different Python.
- **When something fails**, the details are saved to `frontend/e2e-failures.txt` (which test, whether it failed or *timed out*,
  and the error with the line of code). Paste that file when asking for help. `npx playwright show-report` adds screenshots.
- On a fresh Linux machine, if Chromium won't start, run `npx playwright install --with-deps chromium` (asks for sudo).
- Add a test for every feature you build; copy the style of the files in `frontend/e2e/`.

Run all three before releasing, then work through the [release checklist](#release-checklist-and-tagging-a-release)
for the things automated tests can't judge (how the charts look, how it feels on your phone).

## Automatic checks (CI)

Every time you push to `master` or `dev`, and on every pull request, GitHub runs the checks in
`.github/workflows/ci.yml` on its own servers. You don't have to remember to run anything.

| Check | What it does | Runs |
|-------|--------------|------|
| **Backend tests** | all the API tests | always |
| **Frontend** | lint, the unit tests, and a production build; a lint error fails the check | always |
| **Browser tests** | the Playwright suite in a real Chromium; a report with screenshots is kept for 7 days when something fails | always |
| **Production stack (Docker)** | builds the real Docker setup, starts it, and checks the website, deep links, security headers, sign-in, that student data needs a login, and that the backend isn't reachable directly | pushes to `master` and pull requests into `master` |

**Where to see results:** the **Actions** tab of your GitHub repository, or the green tick / red cross next to each commit
and pull request. A red cross means a check failed: open it, then the failed step, to read the message. For a failed
browser test, download the **playwright-report** file at the bottom of the run's page.

**What you do:** nothing special. Work on `dev` as usual and push. When the checks are green, merge into `master`.

**One-time setup**
1. Make sure `package.json` and `package-lock.json` are committed and in sync (the CI installs exactly what the lock file lists; `vitest` and
   `@playwright/test` are already recorded there):
   ```bash
   cd frontend
   npm ci          # fails if the two files are out of sync
   ```
2. Commit and push the new `.github/` folder. The first run starts immediately; watch it on the **Actions** tab.
3. **Recommended:** stop broken changes reaching `master`. On GitHub open Settings, then Branches (or Rules), add a rule for
   `master`, and tick "Require status checks to pass before merging", choosing *Backend tests*, *Frontend*, *Browser tests* and
   *Production stack (Docker)*. Pull requests can then only be merged when they are green. (Private repositories on the free GitHub
   plan may not offer this rule; the checks still run and show.)
4. Optional: show the status in this README by adding, with your own names filled in:
   `![CI](https://github.com/YOUR-NAME/student-analytics/actions/workflows/ci.yml/badge.svg)`

**If a check fails**
- *Frontend, "Lint" step fails:* lint is a real gate (the code has been lint-clean since 1.3.0). Open the step to see the file and
  line, fix it, and run `npm run lint` locally to confirm.
- *`npm ci` fails with "package.json and package-lock.json are not in sync":* run `npm install` in `frontend/` and commit both files.
- *Browser tests pass on your computer but fail on GitHub:* download the report and open the trace; usually a slow step, which
  the config already retries once on CI. Locally, a failure that says *TIMED OUT* in `e2e-failures.txt` means the machine was too
  slow for a limit, not that the app is wrong.
- *Docker job fails at "Wait until the site answers":* the log printed below it shows why (for example a typo in `Caddyfile`).
  This is the same stack you would deploy, so fixing it here fixes your server too.

**Dependency updates:** `.github/dependabot.yml` makes GitHub open a pull request each week for newer versions of the tools you
depend on. Each one runs these same checks, so if they are green it is safe to merge. If you'd rather not get them, delete that file.

**Running the same checks yourself** before pushing (this is all CI does):
```bash
cd backend && python3 -m unittest discover -s tests && cd ..
cd frontend && npm run lint && npx vitest run && npm run build && npm run test:e2e
```

## Deployment

### Option A: one server with Docker (recommended)

This runs everything on a single Linux server, with automatic HTTPS and the database kept on a Docker volume.

**You need**
- A small Linux server (1 GB RAM is enough) with [Docker Engine and the Compose plugin](https://docs.docker.com/engine/install/).
- A domain name with an **A record** pointing to the server's IP address, and ports **80 and 443** open to the internet.

**Steps**

```bash
# 1. Put the project on the server (git clone, or copy the folder with scp/rsync)
cd student-analytics

# 2. Create the settings file
cp .env.example .env
python3 -c "import secrets; print(secrets.token_hex(32))"     # copy the output into SECRET_KEY=
nano .env       # set SECRET_KEY, SITE_ADDRESS=your.domain.example, ADMIN_USERNAME, ADMIN_PASSWORD

# 3. Build and start
docker compose up -d --build
docker compose ps                  # both services should be running/healthy
docker compose logs -f web         # Ctrl+C to stop watching; look for the certificate being obtained
```

Open `https://your.domain.example` and sign in with the admin account from `.env`.
Then change the admin password on the **Account** page and clear `ADMIN_PASSWORD` from `.env`.

**No domain yet?** Use `SITE_ADDRESS=localhost` to try the stack on your own machine (the browser will warn about
the self-signed certificate). `SITE_ADDRESS=:80` serves plain HTTP: fine for a quick test on a private network,
**never** for real use, because sign-in tokens would travel unprotected.

**Everyday operations**

| Task | Command |
|------|---------|
| View logs | `docker compose logs -f backend` or `... web` |
| Update to a new version | `git pull && docker compose up -d --build` (the data volume is kept) |
| Back up the database | `./backup.sh`, which writes `backups/students-<date>.db`. Run it from cron and copy the files off the server |
| Restore a backup | `./restore.sh backups/students-X.db`. It checks the backup first, saves your current data, swaps the file in and restarts the app |
| Reset an admin password | `docker compose exec backend python manage.py set-password admin` |
| Add an account | `docker compose exec backend python manage.py create-user alice --role admin` |
| Stop everything | `docker compose down` (add `-v` **only** if you want to delete the database) |

Example nightly backup (edit with `crontab -e`):
`0 2 * * *  cd /path/to/student-analytics && ./backup.sh >> backups/backup.log 2>&1`

> **Keep your `.env` file and backups private.** The `.env` file holds the secret that signs logins; if it is
> ever exposed, set a new `SECRET_KEY` (everyone is signed out) and restart.

### Reminder emails (optional)

The in-app reminders (the Overview card, the menu badge, the filters) work out of the box. **Emails** need two things from you:
a mail account to send from, and a daily schedule.

1. **Choose a sender.** Any provider that offers SMTP works (your school's mail system, or a transactional email service). Put its
   details in `.env`: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_SECURITY` and `MAIL_FROM`, plus `SITE_URL`
   (your site's public address, used for the link). Then `docker compose up -d` to apply them.
2. **Tell people to add their address** on the Account page. Blank means no emails. Only active staff and administrators are emailed.
3. **Try it without sending anything:**
   ```bash
   docker compose exec backend python manage.py send-reminders --dry-run
   ```
   This prints exactly the emails that would go out. Then send for real by leaving off `--dry-run`.
4. **Schedule it** once a day on the server (`crontab -e`), for example weekdays at 07:00 (the server's clock is UTC; Nigeria is UTC+1):
   `0 6 * * 1-5  cd /path/to/student-analytics && docker compose exec -T backend python manage.py send-reminders >> backups/reminders.log 2>&1`

Each email is a short digest: how many follow-ups are overdue or due soon, a link to the Follow-ups screen, and how to opt out. It
**never contains notes**, and lists no student names unless you set `REMINDER_INCLUDE_NAMES=1`. If one address is rejected the
others still go out, and the command exits with an error so a scheduler or monitor can notice. Sending is recorded in the audit log.

### Option B: split hosting

Static frontend on Netlify/Vercel/Cloudflare Pages, API on a server or a platform that offers a **persistent disk**
(SQLite needs one; free tiers with temporary disks will lose your data).

1. Backend: run `gunicorn --workers 1 --threads 8 wsgi:app` (or the Dockerfile in `backend/`) with `SECRET_KEY`,
   `DATABASE` (on the persistent disk), `SEED_DEMO_DATA=0`, `ADMIN_PASSWORD`, and
   `CORS_ORIGINS=https://your-frontend-address`. Serve it over HTTPS.
2. Frontend: build with `VITE_API_BASE_URL=https://your-api-address npm run build`, and publish `dist/`.
   `frontend/public/_redirects` already makes page reloads work on Netlify; on Vercel add a rewrite of all paths to `/index.html`.

### Option C: free demo for pitching (Render + Netlify)

If you only need a **link to show people**, not a place to keep real data, the free tiers of Render (API) and Netlify
(website) are enough. It takes about 30 to 40 minutes and needs no server or domain. **Read the limits first:** the free
API sleeps after 15 minutes without visitors (waking takes up to about a minute) and loses its data whenever it
restarts, so the demo database is rebuilt with fake students each time.

Step-by-step instructions, the pitch-day tips and troubleshooting are in **[docs/deploy-demo.md](docs/deploy-demo.md)**.
The settings files are `render.yaml` and `netlify.toml` in the project root. A read-only `viewer` login (set with
`DEMO_VIEWER_USERNAME` / `DEMO_VIEWER_PASSWORD`) lets you hand out access without the admin account.

### Production notes

- Run **one** Gunicorn worker (as configured). The failed-sign-in counter is kept in memory and SQLite has one writer;
  threads give plenty of concurrency for this workload.
- The backend container has no published port. Only the web container (Caddy) reaches it.
- The Content-Security-Policy in `Caddyfile` is strict. If the page is ever blank after a change, open the browser
  console: a "Refused to ..." message tells you what to allow.
- Docker, Caddy and the deployment files were written and syntax-checked but **have not been run on a real server
  yet**. Treat your first deployment as the test and follow the checklist below.

## Release checklist and tagging a release

Make sure the CI checks on `master` are green (or run the three test suites yourself). Then tick these on the deployed site (or locally):

- [ ] Open the site address: you land on the sign-in page; a wrong password shows a clear error.
- [ ] Sign in as admin; the Overview shows numbers, three charts and the three lists (with `SEED_DEMO_DATA=0` they are empty until you add data).
- [ ] **Users** → create a viewer account. Sign in as that viewer in a private window: no Add/Edit/Delete/Import buttons, no Users or Audit log in the menu.
- [ ] **Import data** → download the template, upload it: preview shows 2 rows, import, results appear on **Students**. Import again: results are skipped.
- [ ] Add a student with a score under 50: the at-risk badge and the "at-risk only" filter find them; export CSV opens in Excel.
- [ ] Edit and delete a result; delete the test student.
- [ ] Toggle dark mode; narrow the window below 760 px and use the menu.
- [ ] **Student IDs:** add two students with the same name but different IDs; try a third with no ID and read the message.
- [ ] **Class access:** create a staff account limited to one class. Signed in as them, only that class is visible: the Students list, the Class filter, the statistics, and a direct address for another class's student says "not found".
- [ ] **Follow-ups:** on an at-risk student's page, add a follow-up assigned to yourself with a due date. The warning on that page disappears, and *Your follow-ups* on the Overview and the badge on the menu show it.
- [ ] **Audit log** shows the actions above.
- [ ] Reload a deep link such as `/students?risk=1`: the page loads (not a 404).
- [ ] `./backup.sh` produces a file in `backups/`; run `./restore.sh` on that file on a test copy and confirm your data comes back.
- [ ] Change the admin password and remove `ADMIN_PASSWORD` from `.env`.

Then record the release:

```bash
git init                                   # skip if already a repository
git add .
git commit -m "Student Analytics Dashboard v1.3.0"
git tag -a v1.3.0 -m "Version 1.3.0"
```

## Known limitations

- **Filtering, sorting and paging happen in the browser** on the full list of results. Comfortable up to a few thousand
  rows; beyond that the server should do it.
- **SQLite on one server.** Good for one institution; there is no clustering or automatic failover. Backups are your safety net.
- A student appears in the Students table only after their first result is recorded.
- Semesters are free text up to 20 characters; charts sort them alphabetically/numerically, so use a consistent
  format such as `2025-1`.
- The failed-sign-in lockout is per process and resets when the server restarts.
- No "forgot password" email: an administrator resets passwords (Users page or `manage.py`).
- No two-factor sign-in, and sign-in uses a token held in the browser tab; anyone who can run script in the page
  (for example through a malicious browser extension) could read it. The strict Content-Security-Policy reduces this risk.
- Browser tests cover the main journeys but not how the charts look (they are drawn by a library): check those by eye.
- Reminders are a once-a-day email digest plus in-app counts; there is no instant notification, SMS or chat message. Dates are
  compared in UTC (the server's clock), so around midnight in Nigeria (UTC+1) an item can flip to "overdue" an hour early.
- The free demo hosting can't send email (its disk and schedule don't persist); the in-app reminders do work there.
- Everyone who can see a student can read that student's follow-up notes, viewers included.
- A student belongs to at most one class. Students with no class are visible only to people with access to all students.
- The reminder email and the in-app counts respect class access, but dates are compared in UTC.
- Pass mark and grade bands live in two places (frontend and backend) and must be changed together (the backend tests check that they match).

## Roadmap

Done in version 1.3.0: student IDs, class-level access, and a tested backup-and-restore routine. Ideas for later, roughly by value:

1. **An independent security review** of the application and the server setup before real student data is used.
2. Server-side filtering and paging (needed for large datasets; filtering currently happens in the browser).
3. Per-student and per-class PDF reports.
4. A parent or guardian view.
5. Attendance data alongside results.
6. A "restricted" option so sensitive follow-ups are visible only to counsellors; reminders by SMS or chat apps.
7. Email password reset and optional two-factor sign-in; single sign-on with a school's existing accounts.
8. Students in more than one class (subject groups), and "head of year" access across several classes.
9. Visual checks for the charts, which the browser tests can't judge; a PostgreSQL option for multi-server setups.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `vite: not found` | Run `npm install` in `frontend/`. Check `node -v` is 20.19+ or 22.12+ |
| Blank page, console says `React is not defined` | Config files must be named `vite.config.js` and `eslint.config.js` (dots, not underscores) |
| Page shows "Cannot reach the server" | The backend isn't running or is on another address. Start `python app.py` (local) or check `docker compose ps` |
| Sign-in says "Cannot reach the server" but the backend is running | The browser blocked the request (CORS). Locally, `python app.py` allows any localhost port; check the address bar matches. If another dev server holds port 5173, stop it, or run `npm run dev -- --port 5173 --strictPort`. In production with split hosting, set `CORS_ORIGINS` to the site's address |
| Signed out after every server restart | `SECRET_KEY` isn't set, so a new random key is generated each start. Set it |
| "Please sign in" even after signing in | The token expired (8 hours) or the account was changed/deactivated. Sign in again |
| "Too many failed attempts" | Wait a minute, or an admin can reset the password |
| Forgot the admin password | `python manage.py set-password admin` (or via `docker compose exec backend`) |
| Fake students appear in production | `SEED_DEMO_DATA` was not `0` on the first start. Delete the volume (`docker compose down -v`) **before you have real data** and start again |
| Render says `ADMIN_PASSWORD is not acceptable` | The first admin password must be at least 10 characters (the server refuses to start with a shorter one) |
| A teacher says they can see no students (or too few) | Open **Users**, choose *Edit access* for them and tick the classes. They only see students who have a class, and only in the classes they were given |
| Import says "Several students are called ..." | Two students share that name. Add a **Student ID** column to the file (or give the existing students IDs) so the import knows which one each row is |
| Import says "Student ID ... already belongs to ..." | The ID in the file is already used by a student with a different name. Check for a typo in the ID or the name |
| Import says "Missing column(s)" | The first row must contain Student, Course, Semester and Score headings |
| HTTPS certificate not issued | The domain's A record must point at the server and ports 80/443 must be reachable. Check `docker compose logs web` |
| `npm test` fails with "vitest not found" | Run `npm ci` in `frontend/` |

## Version history

### 1.5.0 (December 2026)

- **Nigerian grading scale:** A 70+, B 60+, C 50+, D 45+, E 40+, F below 40, worth 5 to 0 points. The pass mark is now 40 and a student is
  at risk below a cumulative GPA of 2.40. This replaces the 4-point scale everywhere: GPAs, charts, insights, exports and demo data.
- **Upgrading:** existing databases switch by themselves and no scores change, but every GPA, pass rate and at-risk flag will. If your `.env`
  or host sets `PASS_MARK` or `AT_RISK_GPA`, change them to `40` and `2.4`, or remove them.
- **Fixed:** follow-up boxes have their padding back.
- 174 backend tests (4 new), 52 unit tests and 59 browser tests, all passing.

### 1.4.0 (December 2026)

- **Try the demo:** with `DEMO_LOGIN=1`, the sign-in page offers one-click, read-only access through the demo viewer account. Off by
  default. The shared account's password and email can't be changed while it is on.
- The sign-in page says when the server is slow to answer (free hosting sleeps) and keeps trying for about a minute.
- **Charts:** the grade chart explains its grades, course names no longer overlap, and the pass mark is always visible.
- **Fixed:** a student's "Courses taken" counted results instead of courses. Headings in the student results and Users tables didn't line up
  with their columns. GPAs always show two decimals. Insights boxes have their padding back.
- **CI:** checks now run on `master`, including the Docker production check.
- 170 backend tests (8 new), 52 unit tests (1 new) and 59 browser tests (4 new), all passing.

### 1.3.0 (December 2026)

- **Student IDs (admission numbers):** optional and unique. Names are no longer required to be unique, so two students called the same
  can exist when their IDs differ. The CSV import understands a Student ID column (and aliases such as Admission Number), matches by ID first,
  can add IDs to students already recorded by name, and stops with a clear message instead of merging or guessing.
- **Class-level access:** students can have a class; staff and viewers can be limited to chosen classes (administrators can't be). Applied to
  every read: lists, statistics, insights, follow-ups, reminders and emails. Follow-ups can't be assigned to someone who can't see the student.
  The Users page has an *Edit access* form, and limited people see a notice listing their classes. New `Class` column in the import and export.
- **Backup and restore:** `restore.sh` verifies a backup before touching anything, saves the current data, and swaps the backup in. A test
  proves the full cycle (backup while running, disaster, restore, accounts and access come back).
- Existing databases are upgraded automatically: names stop being unique, everyone keeps seeing every student until an administrator limits them.
- Demo data has admission numbers and four classes, plus an optional demo teacher limited to one class.
- **Checks are now a real gate:** the code is lint-clean (the one remaining error, in `public/theme-init.js`, is fixed) and the CI lint step no longer
  just reports; it fails the run.
- 162 backend tests (54 new), 51 frontend unit tests and 55 browser tests (10 new), all passing.

### 1.2.0

- **Follow-up owners and reminders:** assign each follow-up to a staff member or administrator (default: whoever records it, or nobody).
  New *Your follow-ups* card on the Overview, a count badge on the Follow-ups menu item, an *Assigned to me* / *Needs attention*
  view, and *Due soon* flags alongside *Overdue*.
- **Optional daily email digests** (`python manage.py send-reminders`, with `--dry-run` to preview): counts only, no notes, no student
  names by default; set your address on the Account page, or an administrator can set it when creating a user.
- Existing databases are upgraded automatically: follow-ups recorded before this version are assigned to whoever recorded them.
- Demo data now assigns its follow-ups to the demo administrator, with some overdue and due soon, so a demo always has reminders to show.
- 45 browser tests (8 new) and 27 new backend tests.

### 1.1.0

- **Intervention tracking:** record follow-ups per student, a Follow-ups screen with open and overdue items, and a list of at-risk students with no follow-up. New insight and Overview badge for unattended at-risk students.
- **Staff role:** can record follow-ups without being able to change grades or manage users. Existing databases are upgraded automatically on the next start (the users table is rebuilt; accounts and passwords are kept).
- Demo data now includes sample follow-ups.
- **Fixed:** `vitest` also tried to run the browser tests (`e2e/*.spec.js`) and failed on them, so the CI unit-test step failed; `vitest.config.js` now limits it to `src/**/*.test.js`.
- **Browser test suite** (45 Playwright tests, run against a production build with generous timeouts; failures are written to `e2e-failures.txt`) covering sign-in, permissions, data entry, import, follow-ups, users, theme and the phone layout.
- **Fixed:** on a phone, tables with action links (Courses, student results, Users) made the whole page scroll sideways. Found by the new browser tests.
- **Fixed:** on the Students page, the filter controls could snap back or drop typed characters when the router was slow to apply address changes (found by running the browser tests on a slow laptop, reproduced and fixed here). The page now keeps its view in its own state, so controls react instantly, and mirrors it into the address so filtered views can still be bookmarked and shared.
- `python app.py` now honours `PORT` and `FLASK_DEBUG` (used by the browser tests).
- **Automatic checks on every push and pull request** (GitHub Actions): backend tests, frontend lint, unit tests and build, browser tests, and a smoke test of the real Docker production stack on `master`. Weekly dependency-update pull requests (Dependabot).

### 1.0.0 (2026-10-08)

First complete release.

- Overview, Students, Student detail and Courses screens with charts, filters, sorting, pagination and CSV export.
- Automated insights on the Overview (semester-over-semester GPA and pass-rate movement, students who dropped or improved, lowest pass-rate course).
- Backend with SQLite, sign-in, viewer/administrator roles, user management and audit log.
- Add, edit, delete and bulk-import of student results.
- Light/dark theme, mobile layout, accessibility work.
- Docker + Caddy production setup with automatic HTTPS, security headers and a backup script.
- Free demo hosting setup (Render API + Netlify website) with an optional read-only demo account.
- 108 backend tests and frontend unit tests.
