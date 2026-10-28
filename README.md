# Day Ahead

Day Ahead helps you plan tomorrow today, so you can start the morning with a clear plan.

## Project structure

```text
backend/   Spring Boot API (planned)
frontend/  React, TypeScript and Vite application
```

## Frontend

The first frontend version includes Today, Tomorrow, Inbox and History views. Tasks are saved in the browser on this device while the API is being built.

```powershell
cd frontend
npm install
npm run dev
```

Use `.env.example` as a reference for local configuration. Do not put passwords, access tokens or other secrets in the repository.

## Planned stack

- Backend: Java 21, Spring Boot, Spring Data JPA, PostgreSQL and Flyway
- Frontend: React, TypeScript, Vite and PWA support
- Android: Capacitor
