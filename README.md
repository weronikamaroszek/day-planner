# Day Ahead

Day Ahead helps you plan tomorrow today, so you can start the morning with a clear plan.

## Project structure

```text
backend/   Spring Boot API (planned)
frontend/  React, TypeScript and Vite application
```

## Frontend

The frontend includes Today, Tomorrow, All tasks, Pinned and History views. Tasks are saved in the browser on this device while the API is being built.

```powershell
cd frontend
npm install
npm run dev
```

### Preview on a phone

Connect the computer and phone to the same Wi-Fi network, keep the development server running, and open the `Network` URL printed by Vite on the phone. The development server listens on port 5173. Use the computer's Wi-Fi IPv4 address, not `localhost` or a VPN address. You can find it with `ipconfig` on Windows.

This preview is available while the computer and development server are running. Browser storage is separate for each device and address, so phone tasks do not sync with the computer yet. Opening a different address does not delete tasks saved under the previous address.

Use `.env.example` as a reference for local configuration. Do not put passwords, access tokens or other secrets in the repository.

## Planned stack

- Backend: Java 21, Spring Boot, Spring Data JPA, PostgreSQL and Flyway
- Frontend: React, TypeScript, Vite and PWA support
- Android: Capacitor
