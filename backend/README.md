# Meridian API

The backend is intentionally separate from the Vite frontend.

## Run

```sh
cd backend
npm install
cp .env.example .env
npm run dev
```

The API runs at `http://127.0.0.1:4000`.

## Supabase Auth

The backend supports Supabase Auth while continuing to use the JSON store for application records:

1. Copy `.env.example` to `.env` in `backend/`.
2. Set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_JWKS_URL`.
3. Keep `SUPABASE_SECRET_KEY` and `SUPABASE_DB_URL` server-only. Never add either to a `VITE_*` variable or commit them.
4. Set `SUPABASE_ADMIN_USER_IDS` to a comma-separated list of trusted Supabase Auth user UUIDs that may use administrator routes.
5. Set `VITE_USE_API=true` and `VITE_API_URL=http://127.0.0.1:4000` in the root frontend `.env`.

`SUPABASE_AUTH_MODE=supabase` routes registration and login to Supabase Auth and verifies API bearer tokens against the configured JWKS URL using `@supabase/server`. Email-confirmation projects require users to confirm their address before login. Existing browser-demo accounts are not migrated to Supabase Auth.

The database connection string cannot be completed without the database password. Until a database schema and password are configured, listings and other application records remain in the JSON store. Do not use the JSON store for multi-instance production deployments.

The optional Supabase agent skill is not required for this integration.

## Main endpoints

- `GET /api/health`
- `GET /api/v1/properties`
- `GET /api/v1/properties/:id`
- `GET /api/v1/destinations`
- `GET /api/v1/agents`
- `POST /api/v1/leads`
- `POST /api/v1/viewings`
- `POST /api/v1/alerts`
- `POST /api/v1/analytics/events`
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `PUT /api/v1/users/:id/favorites`
- `GET /api/v1/admin/leads`
- `GET /api/v1/admin/viewings`
- `PATCH /api/v1/admin/leads/:id`

## Storage

The concept implementation uses JSON persistence in `data/store.json`. Replace the repository layer with PostgreSQL or another production database before deployment.

Set `JWT_SECRET` to a long random value in every deployed environment. Set `FRONTEND_ORIGINS` to a comma-separated allowlist of browser origins. The API applies rate limits to all API routes and stricter limits to authentication routes.

## Production checks

- Set `NODE_ENV=production` and a non-default `JWT_SECRET`.
- Set `FRONTEND_ORIGINS` to the exact deployed frontend origins.
- Use HTTPS for browser and API traffic.
- Back up `data/store.json` regularly; the JSON store is not a database or multi-instance durable store.
- Run `npm test` before deployment.
- Use `/api/health` for liveness and `/api/ready` for readiness.
- Replace JSON persistence with PostgreSQL or another transactional database before horizontal scaling.
- Configure external email, CRM, payment, verification, logging, and MFA services before regulated production use.
