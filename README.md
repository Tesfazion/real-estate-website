# Meridian Global Estates

Production-style real-estate platform with durable browser-based demo data.

Meridian Global Estates is a production-style international real estate experience built with React 18 and Vite. It uses local mock datasets for a curated property collection across Dubai, London, Addis Ababa, Istanbul, Nairobi, New York, Paris and Lisbon.

## Run locally

```sh
npm install
npm run dev
```

Create a production build with `npm run build`, or serve the build with `npm run preview`.

The frontend runs independently with a durable local platform store. Public forms, account sessions, favorites, property management and dashboard operations are persisted in the browser for the demo deployment.

The separate Express backend remains available for deployments that require server-side persistence:

```sh
cd backend
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_URL` in a root `.env` file if the API does not run at `http://127.0.0.1:4000`. See [backend/README.md](backend/README.md) for API routes and production constraints.

Set `VITE_USE_API=true` to route authentication, leads, viewings, alerts, favorites, analytics, and property reads through the Express API. Leave it `false` for the durable browser demo.

Supabase Auth can be enabled in the backend with `SUPABASE_AUTH_MODE=supabase`; see [backend/README.md](backend/README.md) for required server-side variables and admin configuration. Supabase secret keys and database passwords must never be exposed as `VITE_*` variables.

When `VITE_USE_API=true`, run the backend as well as the frontend; account forms will report if the API cannot be reached. In Supabase mode, projects that require email confirmation must have the user confirm their address before the first sign-in.

## Demo accounts

- Administrator: `admin@meridianestates.com` / `Meridian2026!`
- Private client: `buyer@meridianestates.com` / `Meridian2026!`

The demo store is intentionally browser-persisted so the deployed public website, administrator portal and private client portal work without external service credentials.

## Development principles

- Build only what is required now; prefer simple, readable solutions.
- Keep components, functions and files focused on one responsibility.
- Define rules and values once, reuse them, and avoid magic numbers or hard-coded strings.
- Use meaningful names and comments that explain reasoning, not obvious code.
- Keep business rules separate from UI and implementation details.
- Add automated tests for new logic and run the smallest relevant test set.
- Refactor small problems as they are found; document unavoidable shortcuts with a TODO.
- Structure modules for independent work, clear onboarding, and future scaling.

## Included experiences

- Editorial Home page with property search, 8-market destination grid, stats, process, client perspectives and closing CTA
- 24-property listing collection with URL-synchronized keyword, location, status, type, price, bedroom, bathroom, size and feature filters
- Grid/list/map modes, sorting, pagination, skeleton loading and friendly empty states
- Property detail gallery with full-screen keyboard lightbox, facts, map, neighborhood amenities, mortgage estimate, viewing form and similar homes
- Destination, services, about and contact pages with office details, FAQ accordions and embedded maps
- Favorites and side-by-side comparison with best-price and largest-area highlights
- Administrator operations dashboard with lead, viewing, alert, property, agent and analytics management
- Private client dashboard with saved homes, viewings, alerts and profile management
- Responsive navigation, USD/EUR/GBP/AED/ETB conversion, English/Arabic RTL support, persisted theme/favorites/compare/currency/language, toast notifications and 404 handling

## Screenshots

Screenshots may be added here after browser review:

- `docs/home-desktop.png`
- `docs/properties-mobile.png`
- `docs/property-detail.png`

## Project structure

- `src/data/` — property, agent, destination, testimonial, team, service and FAQ JSON content
- `src/components/` — shared navigation, footer, cards, page headings and global UI
- `src/context/` — persisted preferences, favorites, comparison and notifications
- `src/pages/` — route-level experiences

Property and supporting content lives in local JSON and can be adapted to a live listing API when one is available. Currency display is a front-end estimate; confirm exchange rates before presenting prices in a transaction.
