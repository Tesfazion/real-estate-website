# Meridian Global Estates

Front-end concept project with mock data.

Meridian Global Estates is a production-style international real estate experience built with React 18 and Vite. It uses local mock datasets for a curated property collection across Dubai, London, Addis Ababa, Istanbul, Nairobi, New York, Paris and Lisbon.

## Run locally

```sh
npm install
npm run dev
```

Create a production build with `npm run build`, or serve the build with `npm run preview`.

The frontend can run independently with local mock data. To enable lead, viewing, alert, auth and favorites API calls, run the separate backend:

```sh
cd backend
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_URL` in a root `.env` file if the API does not run at `http://127.0.0.1:4000`. See [backend/README.md](backend/README.md) for API routes and production constraints.

## Appwrite setup

The browser SDK is configured with `VITE_APPWRITE_ENDPOINT` and `VITE_APPWRITE_PROJECT_ID`. The current frontend uses Appwrite Account for sign-in/sign-up and Appwrite Database for leads, viewings, alerts, analytics and per-user favorites.

Create the database and collection schemas with a server API key:

```sh
$env:APPWRITE_API_KEY="your-server-api-key"
npm run appwrite:setup
```

The server key must have database and collection read/write scopes, plus attribute read/write scopes. A key that only supports authentication or documents cannot create the database schema.

The setup script uses database ID `meridian` and collection IDs `leads`, `viewings`, `alerts`, `analytics`, and `favorites` by default. Override these with `APPWRITE_DATABASE_ID` and the corresponding `APPWRITE_*_COLLECTION_ID` variables if needed.

In the Appwrite console, add the local frontend hostname (`127.0.0.1`) and each production hostname as Web platforms. Keep `APPWRITE_API_KEY` in a secure terminal/session only; never add it to a `VITE_*` variable or browser code.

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
