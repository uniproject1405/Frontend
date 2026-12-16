# Tribe Deployment & Teammate Setup Guide

Mock data is completely removed. All teammates run against a real Django database using **PostgreSQL** or **SQLite**.

## 1. Local Teammate Setup (PostgreSQL or SQLite — Zero Mock Data)

### Backend (`Backend/`)
Create `Backend/.env` from `.env.example` and pick **one** database engine:

- **Option A — PostgreSQL (matches production):**
  ```env
  DB_ENGINE=django.db.backends.postgresql
  DB_NAME=uniproject405
  DB_USER=postgres
  DB_PASSWORD=your_db_password
  DB_HOST=localhost
  DB_PORT=5432
  FRONTEND_URL=http://localhost:3000
  ```
- **Option B — SQLite (quick local file database):**
  ```env
  DB_ENGINE=django.db.backends.sqlite3
  DB_NAME=db.sqlite3
  FRONTEND_URL=http://localhost:3000
  ```

Then apply migrations (this also populates real DB pages for Our Story, User Guide, Help Center, and Privacy) and start Django:
```bash
.venv/bin/python manage.py migrate
.venv/bin/python manage.py runserver 127.0.0.1:8000
```

### Frontend (`Frontend/Tribe/`)
`Tribe/.env` defaults to `VITE_USE_MOCK=false` and proxies `/api` and `/media` to `127.0.0.1:8000`:
```bash
npm install
npm run dev -- --port 3000
```

### One-Command Production-Like Local Live Mode (`8 GB Mac` friendly)
Builds the production React bundle (`VITE_USE_MOCK=false`), runs `migrate`, and starts Django + Vite preview on port `3000`:
```bash
./deploy/start-live.sh
```

## 2. Enabling Google Sign-In (`400` Error Prevention)
Google OAuth requires creating a **Web Application OAuth 2.0 Client** in Google Cloud Console:
1. Authorized Redirect URIs:
   - Local: `http://127.0.0.1:8000/api/users/google/callback/`
   - Production: `https://api.tribe.fpna.ir/api/users/google/callback/`
2. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI` in `Backend/.env` (or `deploy/.env.prod`).

## 3. Production Docker Deployment (`tribe.fpna.ir` & `api.tribe.fpna.ir`)
```bash
cd Frontend/deploy
cp .env.prod.example .env.prod
# Fill DB_PASSWORD, DJANGO_SECRET_KEY, JWT_SIGNING_KEY, and GOOGLE_* values
docker compose --env-file .env.prod up -d --build
```
