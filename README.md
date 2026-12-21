# NSE Top Gainers Dashboard

This project contains two completely independent npm applications. There is no root package.json, no npm workspaces, and no root-level npm install/dev command.

## Backend

```powershell
cd backend
npm install
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Backend runs on http://127.0.0.1:5000

## Frontend

Open a second PowerShell window:

```powershell
cd frontend
npm install
npm run dev
```

Frontend runs on http://localhost:5173

## Important

Run `npm install` only inside `backend` or `frontend`. Do not run npm commands from the project root.

## Environment

Configure `backend/.env` with the Angel One SmartAPI credentials and application settings from `backend/.env.example`. Credentials are backend-only and are never exposed to the frontend.

The backend binds to `127.0.0.1` by default for local personal use. In production, the API requires the app username, password, and signing secret configured below. Keep Angel One credentials in backend environment settings; do not expose them in frontend configuration.

## Deployment status

The repository includes a private deployment setup for Vercel (frontend), Render (API), and Neon (PostgreSQL):

1. Create a Neon PostgreSQL database and put its connection string in `backend/.env` as `DATABASE_URL`.
2. Before starting the hosted backend, import the existing local SQLite data into that empty Neon database:

   ```powershell
   cd backend
   npm run migrate:sqlite -- .\data\market.db
   ```

   The importer permits untouched default settings but stops if stocks, history, or refresh logs already exist in PostgreSQL.

3. Import the repository into Vercel with `frontend` as the root directory. Deploy once to get its domain.
4. In Render, create a Blueprint from this repository's `render.yaml`. Set `DATABASE_URL`, the exact Vercel `FRONTEND_ORIGIN`, and the `APP_AUTH_USERNAME`, `APP_AUTH_PASSWORD`, and `APP_AUTH_SECRET` values. Also set the Angel One credentials.
5. Generate `APP_AUTH_SECRET` with `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`. Choose an app password of at least 12 characters; enter secrets only in provider dashboards.
6. In Vercel, set `VITE_API_URL` to the Render API origin (no trailing slash), then redeploy.

The API requires authentication in production and protects data, settings, exports, and refresh actions. The sign-in token lasts 12 hours. The Render service uses an always-on Starter plan because its in-process market scheduler must stay running. The Vercel URL must be HTTPS and `FRONTEND_ORIGIN` must exactly match it.

## Start independently

Backend:

```powershell
cd backend
npm install
npm run dev
```

Frontend (second terminal):

```powershell
cd frontend
npm install
npm run dev
```

The root directory is not an npm project. Do not run npm install or npm run dev from the root.
The Vite config is `vite.config.mjs` and uses the frontend working directory as its root to avoid parent-directory package/workspace discovery.

## Market snapshot cycle

The backend enforces a fixed NSE EQ snapshot cycle:

- Market window: **09:15 to 15:15 IST**, Monday-Friday.
- Snapshot interval: **exactly every 5 minutes**: 09:15, 09:20, 09:25, ... 15:15.
- Every successful snapshot replaces the current dashboard rows and appends that Top N snapshot to `top20_history`. NSE EQ instruments are included if their last traded price is strictly above the configured minimum (₹20 by default).
- No Angel One market-data fetch is performed outside 09:15-15:15 IST.
- Settings changes do not trigger an immediate market fetch; they apply to the next scheduled snapshot.
- The frontend polls the backend for display updates, but this polling does **not** fetch market data from Angel One.
- The 5-minute interval is fixed and is not user-configurable.

This keeps each trading day's history as a sequence of 5-minute snapshots. History retention is still controlled by `historyDays`.
