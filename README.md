# Day Ahead

**Plan tomorrow today, so you can start the morning with a clear plan.**

Day Ahead is a full-stack daily planner. In the evening you pick tasks for tomorrow; the next day that plan becomes Today, and unfinished tasks wait in History instead of silently rolling over.

## Features

- **Today, Tomorrow, All tasks, Pinned and History** views
- Day change based on dates and the user's time zone, not on moving records at midnight
- Reordering by drag and drop, including touch on phones
- Emoji per task and a personal accent colour
- **Guest mode** – data stays in the browser, no account needed
- **Accounts** – the planner and settings are saved to the server and shared between devices
- **Sync conflict handling** – returning to the app loads newer data from other devices; if both devices changed data, the user chooses which version to keep
- Installable on a phone's home screen (web app manifest)

## Tech stack

| Layer | Technologies |
|---|---|
| Backend | Java 21, Spring Boot 3.5, Spring Security, Spring JDBC (JdbcTemplate), Spring Session JDBC |
| Database | PostgreSQL, Flyway migrations |
| Frontend | React 19, TypeScript, Vite |
| Infrastructure | Docker (multi-stage build), Docker Compose |
| Tests | JUnit, Spring Boot Test, Node test runner |

## Architecture

```text
backend/   Spring Boot REST API (/api/...) and Flyway migrations
frontend/  React + TypeScript single-page app
Dockerfile one image: the built frontend is served by Spring Boot next to /api
```

Security choices:

- Session cookies (HttpOnly, SameSite, Secure in production) stored in PostgreSQL, so sign-in survives restarts
- CSRF protection and rate limiting on sign-in and registration
- Registration closed by default; it can be opened for a single configured email
- Configuration and secrets come only from environment variables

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

To create an account locally, set `ALLOWED_REGISTRATION_EMAIL` in `.env` before starting Compose. Database and backend ports listen only on `127.0.0.1`. PostgreSQL data is kept in the `day_ahead_db` Docker volume; removing the volume deletes it.

## Tests

```bash
cd frontend && npm test
```

```bash
cd backend && mvn test
```

Database integration test (needs Docker):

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

## Roadmap

- Android app with Capacitor
- JSON export and backup
- Password change
