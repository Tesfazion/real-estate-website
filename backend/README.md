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
