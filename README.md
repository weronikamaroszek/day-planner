# Day Ahead

**Plan tomorrow today, so you can start the morning with a clear plan.**

Day Ahead is a full-stack daily planner. In the evening you pick tasks for tomorrow; the next day that plan becomes Today, and unfinished tasks wait in History instead of silently rolling over.

Live: [dayahead.weronikadev.com](https://dayahead.weronikadev.com) – guest mode works without an account.

## Features

- **Today, Tomorrow, All tasks, Pinned and History** views
- Day change based on the local date, not on moving records at midnight
- Pinned routines that are added to every new day automatically
- Reordering by drag and drop, including touch on phones, or with the arrow keys from the keyboard
- Emoji per task, a personal accent colour and checkbox shape, with one link to restore the default settings
- **English, Polish and Swedish** – taken from the browser's language settings, or picked from the flag menu in the top bar (remembered per device)
- **Guest mode** – data stays in the browser, no account needed
- **Accounts** – the planner and settings are saved to the server and shared between devices. Only the owner has an account, so there is no Sign in button; the owner signs in at `/login`
- **Sync conflict handling** – returning to the app loads newer data from other devices; if both devices changed data, the user chooses which version to keep
- Installable on a phone's home screen (web app manifest), with a link preview for LinkedIn and messengers (Open Graph)
- Fonts served from the app itself, so visitors' browsers never contact Google Fonts

## Tech stack

| Layer | Technologies |
|---|---|
| Backend | Java 21, Spring Boot 3.5, Spring Security, Spring JDBC (JdbcTemplate), Bean Validation, Spring Session JDBC |
| Database | PostgreSQL, Flyway migrations |
| Frontend | React 19, TypeScript, Vite |
| Infrastructure | Docker (multi-stage build), Docker Compose, Caddy, Cloudflare |
| Tests | JUnit 5, Spring Boot Test with MockMvc, integration tests on PostgreSQL, Node test runner |
| Code style | Prettier (frontend) |

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        UI["React app<br/>pages · components"]
        Hooks["Hooks<br/>usePlannerStore · usePreferences<br/>useAccount · useToday"]
        Guest[("localStorage<br/>guest data")]
        Sync["AccountWorkspace<br/>sync with revision"]
        UI --> Hooks
        Hooks -->|guest| Guest
        Hooks -->|account| Sync
    end

    subgraph Server["Linux server (Docker Compose)"]
        Caddy["Caddy<br/>HTTPS, Cloudflare IPs only"]
        subgraph App["Spring Boot"]
            Static["Built frontend<br/>(same origin)"]
            Controllers["Controllers<br/>HTTP and status codes"]
            Services["Services<br/>rules and transactions"]
            Repos["Repositories<br/>SQL via JdbcTemplate"]
            Controllers --> Services --> Repos
        end
        DB[("PostgreSQL<br/>planner tables · sessions")]
        Caddy --> Static
        Caddy --> Controllers
        Repos --> DB
    end

    Sync -->|"/api, session cookie + CSRF"| Caddy
```

### Frontend (`frontend/src`)

```text
App.tsx            connects the hooks with the header, the current page and the dialogs
AccountWorkspace   decides between guest and account data and syncs account changes
pages/             one file per page: PlanPage, NotebookPage, RoutinesPage, HistoryPage
components/        header, task rows, dialogs, calendar, emoji picker
planner/           data and logic: types, storage, usePlannerStore, usePreferences, useToday,
                   and pure functions (plannerOperations, taskTitle, taskEmoji) with unit tests
account/           sign-in, profile, account menu, CSRF header
i18n/              en.ts, pl.ts, sv.ts and the language choice
styles.css         imports styles/01-base.css … 18-personalize-sizes.css in a fixed order
```

The hooks own the data and the rules; pages and components only display it and call named actions such as `addPlanTask` or `togglePinned`. Rules that need tests live in pure functions that take the planner and return a new one, without React (the rest of `usePlannerStore` is marked with a TODO to follow).

### Backend (`backend/src/main/java/com/dayahead`)

```text
planner/   PlannerController → PlannerService → PlannerRepository
           PlannerData (request/response record with Bean Validation)
           PlannerValidator (rules that compare fields)
account/   registration, sign-in, profile (controller → service → AccountRepository)
security/  Spring Security configuration, rate limiting, password hashing
```

## Design decisions

- **One image, one origin.** The built frontend is served by Spring Boot next to `/api`. There is no CORS to configure, and the session cookie can stay `SameSite` and `HttpOnly`.
- **The browser sends the whole planner, with a revision number.** A save replaces one account's planner in a single transaction and only succeeds if it is based on the newest revision (optimistic locking). An older copy gets `409 Conflict`, and the user decides which version wins. This keeps the API to three endpoints and works well offline; the trade-off is that each save sends the whole planner, so its size is limited (1 MB).
- **Guest first.** Without an account everything is stored in `localStorage`. The first sign-in imports the guest planner once, and only into an empty account, so an import can never overwrite data.
- **JdbcTemplate instead of JPA.** The schema is small and every query is scoped to one account. Plain SQL keeps those queries explicit, and Spring Data JPA was removed because no part of the app used it.
- **Account isolation in the database.** Tables use composite keys `(user_id, id)`, so a plan item cannot point to another account's task, even through a bug in the code. An integration test checks this.
- **Strict input.** Request fields are checked with Bean Validation, cross-field rules in `PlannerValidator`, and Jackson is configured not to convert types silently (`1` is not accepted as `"1"`).
- **Server-side sessions instead of JWT.** Sessions live in PostgreSQL (Spring Session JDBC), survive restarts and can be ended on the server at sign-out.
- **Translations without a library.** Each language is a typed TypeScript object; the compiler fails if Polish or Swedish misses a text. Word forms after numbers use `Intl.PluralRules`.

## Security

- Session cookies (HttpOnly, SameSite, Secure in production) stored in PostgreSQL
- CSRF protection on every request that changes data, and rate limiting on sign-in and registration
- Registration closed by default; it can be opened for a single configured email
- Passwords hashed with PBKDF2-HMAC-SHA256 and 600,000 iterations (OWASP's recommendation). Each hash names its algorithm, so it can be changed later; older hashes are upgraded at the next successful sign-in (see `PasswordConfiguration`)
- Configuration and secrets come only from environment variables
- In production only Caddy is reachable, and only from Cloudflare's IP ranges

## Run locally

Requirements: Docker Desktop and Node.js.

1. Copy `.env.example` to `.env` and set a private `POSTGRES_PASSWORD`. Never commit `.env`.
2. Start the database and backend from the repository root:

   ```bash
   docker compose up -d
   ```

3. Start the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. Open `http://localhost:5173`. The frontend proxies `/api` to the backend on port 8080.

To open the dev server from another device, list its host name in `DEV_ALLOWED_HOSTS` (comma-separated) before `npm run dev`.

To create an account locally, set `ALLOWED_REGISTRATION_EMAIL` in `.env` before starting Compose, then open `http://localhost:5173/login`. Database and backend ports listen only on `127.0.0.1`. PostgreSQL data is kept in the `day_ahead_db` Docker volume; removing the volume deletes it.

## Tests and code style

Frontend unit tests (the Node test runner runs the TypeScript files directly, so a recent Node.js is needed):

```bash
cd frontend && npm test
```

Formatting check (`npm run format` fixes it):

```bash
cd frontend && npm run format:check
```

Backend unit and MockMvc tests:

```bash
cd backend && mvn test
```

Backend integration tests against a real PostgreSQL database (needs Docker):

```bash
docker compose --profile test run --rm integration-test
```

## Deployment

The `deploy/` folder runs the app on a single Linux server behind Cloudflare:

- **Caddy** terminates HTTPS with a Cloudflare Origin Certificate (SSL mode Full (strict)), accepts connections only from Cloudflare IP ranges and passes the visitor's real IP to the backend
- **Day Ahead** runs with the `prod` profile and has no published port
- **PostgreSQL** has no published port and keeps its data in a Docker volume

Secrets stay in `deploy/.env` on the server (see `deploy/.env.example`). From the `deploy/` folder:

```bash
sudo docker compose up -d --build
```

### Continuous deployment

[`.github/workflows/ci-deploy.yml`](.github/workflows/ci-deploy.yml) runs the frontend checks and the backend unit and integration tests (on a throwaway PostgreSQL) for every push and pull request. When a push to `main` passes, it connects to the server over SSH and checks that the site answers afterwards.

The deploy key in the GitHub secrets can run only one command: `authorized_keys` on the server forces it to [`deploy/update.sh`](deploy/update.sh), installed as `/usr/local/bin/day-ahead-update` and owned by root, which pulls `main` and rebuilds the app. The repository secrets are `DEPLOY_HOST`, `DEPLOY_SSH_KEY` and `DEPLOY_KNOWN_HOSTS`.

## Author

Weronika Maroszek – [LinkedIn](https://www.linkedin.com/in/wmaroszek/)

## Roadmap

- Daily database backups on the server, kept off the server and test-restored
- Android app with Capacitor
- JSON export and backup
- Password change
