# AGENTS.md - myshelf.page frontend

Mobile-first installable PWA for the myshelf reading tracker. Vite + React +
TypeScript (strict), Tailwind CSS v4, React Router, TanStack Query, Clerk and a
typed API client generated from the backend's OpenAPI snapshot.

## Setup

```bash
npm install
cp .env.example .env.local   # then fill in VITE_CLERK_PUBLISHABLE_KEY
```

`.env.local` is ignored. Never commit real keys. `VITE_CLERK_PUBLISHABLE_KEY` is
a public browser key; Clerk secret keys must never be exposed to Vite.

## Run the backend (port 8010)

The backend lives in `../BookTracker` and is read-only from this repo:

```bash
cd ../BookTracker
uv sync --extra dev
uv run alembic upgrade head
uv run uvicorn app.main:app --reload --port 8010
```

Port 8000 is often taken on this machine; the frontend defaults to
`http://localhost:8010` via `VITE_API_URL`. The backend CORS allow-list includes
`http://localhost:3000` and `http://127.0.0.1:3000`, so keep the dev server on
3000.

## Run the frontend

```bash
npm run dev        # http://localhost:3000, strictPort
```

`npm run dev` fails instead of silently moving to another port.

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Vite dev server on port 3000 |
| `npm run build` | Typecheck, then production build into `dist/` |
| `npm run preview` | Preview the production build on port 3000 |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (flat config) |
| `npm test` | Vitest watch mode; CI: `npm test -- --run` |
| `npm run gen:api` | Regenerate `src/api/schema.d.ts` from the snapshot |
| `npm run export:openapi` | Refresh `openapi/openapi.json` from `../BookTracker` |

## Regenerate the API types

The backend is the source of truth. After the backend changes:

```bash
npm run export:openapi   # runs the FastAPI app in ../BookTracker, writes openapi/openapi.json
npm run gen:api          # writes src/api/schema.d.ts
```

Both files are committed. Do not hand-edit either one.

## Conventions

- **All API calls go through `src/api/client.ts`.** Import the shared `api`
  client (or `createApiClient(getToken)` in tests). The middleware attaches the
  Clerk bearer token and retries a 401 once with `getToken({ skipCache: true })`.
  Never call `fetch` directly for `/api/v1` endpoints.
- **All room art and hotspots live in `src/room/roomConfig.ts`.** Backgrounds
  are URLs, hotspot rects are percentages of the 9:19.5 stage. Use `?debug=1`
  to outline hotspots while lining up new artwork. Do not hard-code rooms in
  components.
- Every error shown to a user goes through `mapApiError`/`toAppError` in
  `src/api/errors.ts` so premium (403 + `feature`), 429, 404, 422, network and
  503 states stay consistent.
- Feature screens are routes under the room layout and render as `<Sheet>`
  overlays. The room stays mounted, so closing a sheet returns to the same view.
- Dates from the API are UTC ISO strings; render them in the user's timezone.
  The browser timezone is synced to `/users/me` on first load.
- Gate premium UI on `features[]` from `/users/me`, never on `is_premium`.

## Feature status

Phase 1 ships the room, auth, the API client and the shelf/book search. Other
hotspot routes are titled placeholder screens ("coming in phase 2").
