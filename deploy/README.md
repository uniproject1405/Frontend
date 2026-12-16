# Tribe Deployment & Local Live Runner

## 1. Local Live Mode (8 GB Mac Friendly — Real APIs, Zero Mock Data)
From `Frontend`:
```bash
chmod +x deploy/start-live.sh
./deploy/start-live.sh
```
This builds the production React bundle with `VITE_USE_MOCK=false`, applies Django migrations, serves the real Backend on `http://127.0.0.1:8000`, and serves the built Frontend on `http://localhost:3000`.

## 2. Production Docker Deployment (`tribe.fpna.ir` & `api.tribe.fpna.ir`)
Assuming both `Backend/` and `Frontend/` are cloned next to each other on the server:
```bash
cd Frontend/deploy
cp .env.prod.example .env.prod
# Fill DB_PASSWORD, DJANGO_SECRET_KEY, JWT_SIGNING_KEY, and GOOGLE_* secrets in .env.prod
docker compose --env-file .env.prod up -d --build
```
- If host Nginx on `fpna.ir` terminates TLS (`https://tribe.fpna.ir` & `https://api.tribe.fpna.ir`), set `HTTP_PORT=8080` in `.env.prod` and proxy HTTPS host blocks to `127.0.0.1:8080` (or point `tribe.fpna.ir` to Frontend `:3000` and `api.tribe.fpna.ir` to Backend `:8000`).
- Wait for Postgres & Redis health checks; Django automatically runs `migrate` on container start.
