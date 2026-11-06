# myshelf.page frontend

A cozy, mobile-first reading room for your books. Phase 1 includes Clerk
sign-in, a three-panel room with clickable hotspots, and a fully working shelf
with book search, statuses, progress, ratings and reviews.

## Quick start

```bash
npm install
cp .env.example .env.local
# put your Clerk publishable key in .env.local
npm run dev
```

The app is served at <http://localhost:3000>. It expects the BookTracker API at
<http://localhost:8010> (see `AGENTS.md` for running the backend).

## What works

- Clerk sign-in; a clear message if the publishable key is missing.
- Room with left/middle/right views (swipe, arrows, keyboard), data-driven from
  `src/room/roomConfig.ts`.
- Shelf (`/shelf`): filter by status, search/filter, sort, pagination,
  Google Books search, add to shelf, edit status/progress/page count/rating/
  review, remove.
- Timezone sync with `/users/me` on first load.
- Settings shows account details and sign-out.
- Installable PWA: manifest, maskable icons, auto-updating service worker that
  never caches API responses.

Other hotspots (`/trophies`, `/read`, `/friends`, `/avatar`, `/stats`) are
placeholders for phase 2.

## Development

```bash
npm run typecheck
npm run lint
npm test -- --run
npm run build
```

Regenerate API types after a backend change:

```bash
npm run export:openapi
npm run gen:api
```

See `AGENTS.md` for conventions and the full script list.
