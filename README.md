# Day Ahead

Day Ahead helps you plan tomorrow today, so you can start the morning with a clear plan.

## Project structure

```text
backend/   Spring Boot API and PostgreSQL migrations
frontend/  React, TypeScript and Vite application
```

## Frontend

The frontend includes Today, Tomorrow, All tasks, Pinned and History views. Guest data stays in the browser; signed-in users save their planner and settings to their account.

```powershell
cd frontend
npm install
npm run dev
```

### Preview on a phone

Connect the computer and phone to the same Wi-Fi network, keep the development server running, and open the `Network` URL printed by Vite on the phone. The development server listens on port 5173. Use the computer's Wi-Fi IPv4 address, not `localhost` or a VPN address. You can find it with `ipconfig` on Windows.

This preview requires the computer to stay awake, Docker Desktop and the backend to run, and the development server to remain open. Guest data stays in each browser. Sign in to the same account on both devices to load its plans and settings from the backend. Refresh before switching devices: automatic background refresh is not implemented yet. Avoid editing simultaneously; conflicting revisions are rejected and the local draft is retained.

For a Wi-Fi-only listener, find the Wi-Fi IPv4 address with `ipconfig`, then run from the repository root (replace the example address if it changes):

```powershell
docker compose up -d
npm.cmd --prefix frontend run dev -- --host <YOUR_WIFI_IPV4>
```

Open `http://<YOUR_WIFI_IPV4>:5173/` on the phone in the same Wi-Fi network. This address can change after reconnecting. The frontend proxies `/api` to the local backend; do not expose the database or backend ports or configure router port forwarding. Any Windows firewall allowance should be limited to TCP 5173, the private Wi-Fi interface and local subnet. A VPN may block local-network access.

This is an HTTP development preview for trusted home Wi-Fi and test credentials, not a public deployment. A home-screen browser shortcut still needs the computer online; it does not provide offline operation. Opening a different address does not delete guest tasks saved under the previous address.

Use `.env.example` as a reference for local configuration. Do not put passwords, access tokens or other secrets in the repository.

## Planned stack

- Backend: Java 21, Spring Boot, Spring Data JPA, PostgreSQL and Flyway
- Frontend: React, TypeScript, Vite and PWA support
- Android: Capacitor

## Local database with Docker

Docker Desktop must be running. Copy `.env.example` to `.env` and set a private
`POSTGRES_PASSWORD`; do not commit `.env`. From the repository root, run:

```powershell
docker compose up -d
docker compose ps
```

Compose builds the initial Spring Boot backend and starts PostgreSQL. On the
first build, Docker downloads the required base images and Maven dependencies.
The backend has account and planner APIs; this development configuration is not ready for public deployment. Registration is closed unless `ALLOWED_REGISTRATION_EMAIL` is set; it then accepts only that email, once. Guest data is not automatically imported into an account. Flyway applies database migrations when the backend starts.
PostgreSQL stores its data in the `day_ahead_db` Docker
volume, which survives stopping or recreating the container. The database port
is accessible only from this computer at port 15432. `docker compose stop` stops it without
deleting data. Avoid removing the volume: that deletes its database data. The
password is applied when the volume is first initialized; changing `.env` later
does not change an existing database password. This is for local development,
not production.
