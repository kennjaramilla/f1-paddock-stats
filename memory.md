# memory.md: project context for future sessions

Read this and `application-flow.md` before changing anything.

## Status (2026-10-16)

- Live: https://kenn-f1-paddock-stats.vercel.app (snapshot mode; production domain we own, verified headless with all 3 roles).
  `f1-paddock-stats.vercel.app` also points at our project. Repo: https://github.com/kennjaramilla/f1-paddock-stats (public).
- Vercel is git-connected (root directory `web`): every push to `main` deploys to production. `AUTH_SECRET` is set for Production + Preview.
- Docker: `docker compose up --build` → web :3102 (live mode) + API :5102, verified end to end (Viewer 403 on head-to-head,
  Analyst gets results through the JWT-protected endpoint, anonymous API call → 401).
- Built for an interview demo (React + C#/.NET role at a healthcare startup on AWS serverless). Code quality gets walked through, so
  keep it idiomatic and small.
- Tests: xUnit 34 (calculator, API auth, CSV), Vitest 56, Cypress 18 (all green locally). CI runs dotnet build/test and
  web lint, typecheck, Vitest and build.
- Demo users (public on the login page): `viewer@paddock.demo` / `viewer-demo`, `analyst@…` / `analyst-demo`, `admin@…` / `admin-demo`.

## Layout

```
api/                   .NET 10 minimal API
  Endpoints/           route mapping only (MapPaddockApi, MapAdminApi)
  Stats/               StatsService (read side, cache) + StatsCalculator (pure LINQ) + DTO records
  Ingestion/           IngestionService (Jolpica → SQLite, one season per transaction)
  Jolpica/             typed HttpClient, Ergast payload records, throttle + resilience registration
  Data/                EF Core entities + DbContext (EnsureCreated, no migrations)
  Export/              SnapshotExporter (GET responses → web/public/data)
  Infrastructure/      auth (JWT + policies), rate limiting, correlation id, DB setup, CLI
  seed/paddock.db      committed pre-seeded DB, copied on first start
tests/PaddockStats.Tests   xUnit
web/                   Next.js 16 (App Router), proxy.ts, RTK store in src/store, views in src/components/views
```

## How to

- **Refresh data:** `dotnet run --project api -- ingest 2014 2026`, then `dotnet run --project api -- export web/public/data`, then
  copy `api/paddock.db` over `api/seed/paddock.db` and commit both. The export log lists any season whose computed standings don't match
  the official ones (currently none).
- **Redeploy web:** push to `main` (git integration). Manual: `npx vercel@latest deploy --prod --yes` from the repo root, because the
  project's root directory is `web`.
- **Live mode locally:** run the API on :5102 (`ASPNETCORE_URLS=http://localhost:5102 dotnet run --no-launch-profile` in `api/`), then
  `NEXT_PUBLIC_API_URL=http://localhost:5102 npm run dev` in `web/`. In dev, both sides fall back to the same dev secret.
- **Tests:** `dotnet test`; `cd web && npm test`; `cd web && npm run e2e:ci` (builds must exist: `npm run build` first).

## Design decisions & trade-offs (interview talking points)

- **Snapshot mode.** Vercel can't run .NET and the demo must not depend on a third-party API during the meeting. The API exports
  its own responses as static JSON (same DTOs and serializer), and RTK Query's `baseQuery` switches source. One code path, two
  deploy targets; the snapshot is also a deterministic test fixture.
- **SQLite + EF Core.** About 270 races fit in less than 1 MB; zero ops; the file ships with the app (Docker volume seed, read-only on Lambda).
  `EnsureCreated` instead of migrations because the DB is rebuilt from source, not evolved. Postgres/Aurora is the move once there's
  user-owned, writable data.
- **Server-side aggregation.** Points progression, countback tie-breaks and reconciliation live in a pure `StatsCalculator`
  (easy to unit-test, no I/O), so clients get chart-ready data. Head-to-head is the exception: any pair over any range, so it's
  computed client-side from per-season results instead of caching N² combinations.
- **Reconciliation as a correctness check.** Every season's computed totals are compared with the official standings (one bug
  found this way: countback must ignore unclassified finishes). The UI shows the result as a trust signal.
- **Resilient ingestion.** Typed `HttpClient` + `AddStandardResilienceHandler` (retries 429/5xx, honours Retry-After) wrapping a
  throttle handler, so retries are spaced too. Idempotent per-season replace in a transaction.
- **Custom SVG charts (d3-scale/d3-shape).** Full control over the UX details: end-of-line labels with collision avoidance, dashed
  second car (colour is never the only cue), team colours contrast-adjusted per theme to 3:1, keyboard scrubbing with a live region,
  table fallback for every chart.
- **Auth as a BFF.** Login runs in Next route handlers; the JWT is in an httpOnly cookie, so JavaScript can't read it (limits XSS
  token theft). The browser calls a same-origin `/api/live` proxy that adds the Bearer header, which keeps CORS tight. The API validates
  the same JWT with policy-based authorization. A shared HS256 secret is fine for a demo; in production on AWS I'd use Cognito (or another
  OIDC provider) with asymmetric keys/JWKS, so the API never holds a signing secret.
- **Least privilege.** Viewer → Analyst → Admin, enforced at the API; the UI shows locked features with "Requires X role" instead of
  hiding them (except Admin), which keeps them discoverable. This maps to HIPAA-style access control and minimum-necessary access;
  an audit log is the next step (below).

## NgRx → Redux Toolkit mapping (Kenneth's background)

| NgRx | Here |
| --- | --- |
| `createAction` + `createReducer` | `createSlice` (`store/uiSlice.ts`): actions generated from reducers, Immer for immutable updates |
| `createSelector` | the same function from RTK (`store/selectors.ts`), memoized and parameterized by year/theme |
| Effects | RTK Query for data fetching (`store/api.ts`), listener middleware for other side effects (`store/preferences.ts` persists prefs) |
| `@ngrx/entity` / data services | RTK Query endpoints + cache tags (`Season` invalidated after an admin refresh) |
| `StoreModule.forRoot` | `makeStore()` per request/tab in `StoreProvider` (App Router guidance: no module-level store) |

## Results grid

- The season page's "Results grid" card is a driver × round heatmap of race finishes (sprints left out). Cells show the position or a code (DNF, DSQ, DNS, NC), so colour only groups wins, podiums, points, no points and not classified.
- It reuses the Analyst-only `seasons/{year}/results` data that head-to-head already fetches (`getSeasonResults([year])`), so there is no new endpoint or snapshot file. Viewers get a locked card and no request is made.
- `lib/resultsGrid.ts` is pure. Clicking a driver highlights them in the chart and standings; from the teams view it switches to drivers first.

## Gotchas

- Next 16: `middleware.ts` is now `proxy.ts`; `cacheComponents` is on, so client views that read `useSearchParams`/`useParams` sit inside `<Suspense>`.
- Tailwind v4 uses the `@tailwindcss/turbopack` CSS rule in `next.config.ts`; don't remove it.
- Cypress (Electron) reports React hydration error #418 because it injects a script into `<head>`. Real Chromium doesn't (checked with
  Playwright), so the Cypress support file ignores only that error.
- `fetchBaseQuery` reports a missing snapshot file as `PARSING_ERROR` with `originalStatus: 404` (the 404 page is HTML); `isNotFound` handles both.
- zsh: never name a shell loop variable `path` (it overwrites `$PATH`).
- `dotnet run` uses launchSettings unless `--no-launch-profile`, which ignores `ASPNETCORE_URLS`.
- Vercel: a custom `*.vercel.app` alias is behind deployment protection (SSO) until it's added as a project domain.
- Docker web image: `NEXT_PUBLIC_API_URL` is a build arg (inlined); server-side calls use `API_INTERNAL_URL=http://api:8080`.

## Driver track record

- The driver page's "Track record" card lists every circuit the driver raced at, ranked by wins, then podiums, then average finish, with one chip per start (oldest first). Chips show the position or a code (DNF, DSQ, NC, DNS), so colour is never the only cue; first 8 circuits, then "Show all".
- `StatsCalculator.DriverCircuits` does the aggregation server side. Best and average finish count classified results only (same rule as countback). The calculator test pins Verstappen 2023 (19 wins at 19 circuits, fifth in Singapore).
- `/api/drivers/{id}/circuits` is public (per-driver aggregates, like circuit histories); the export writes `web/public/data/drivers/{id}/circuits.json` (about 0.9 MB for all drivers). Unknown ids return 404.
- Web: the endpoint is added with `paddockApi.injectEndpoints` in `store/driverCircuitsApi.ts`, so it shares the cache and baseQuery without growing `api.ts`.

## CSV downloads

- The Standings card (season page, follows the drivers/constructors toggle) and "Every winner" (circuit page) have a CSV link.
- `api/Csv/CsvExports.cs` builds each CSV once for both the endpoints (`/api/seasons/{year}/drivers.csv`, `/constructors.csv`, `/api/circuits/{id}/races.csv`) and the snapshot export, which writes them at the same paths under `web/public/data`. A test checks the exported bytes equal the API's.
- `CsvTable`: RFC 4180 quoting, a leading `'` neutralises spreadsheet formulas, UTF-8 BOM so Excel reads accents. `csvUrl()` in `web/src/lib/api.ts` picks `/data/...` or `/api/live/...`; the live proxy forwards `Content-Disposition`.

## Team pages

- `StatsCalculator.Constructor` builds a team's history from the per-season `ConstructorSeason` rows plus race results: titles count completed seasons only, a one-two is P1 and P2 for the same team, and a pole is the qualifying P1's team (grid 1 when qualifying is missing). The calculator test pins Mercedes 2014 (16 wins, 11 one-twos, 18 poles).
- `/api/constructors/{id}` is public; the snapshot export writes `web/public/data/constructors/{id}.json`. Unknown ids return 404, which `isNotFound` turns into the "Team not found" state.
- Web: `/teams` (current grid vs former teams, `lib/teams.ts`) and `/teams/[id]`. Team names on driver, circuit and season pages link there.

## Next steps (cut for time; roadmap talking points)

- Saved comparisons owned by users: resource-based authorization (owner check, 404 for others' private items), revocable share links,
  soft delete, "download my data". Needs a writable DB (Postgres) and a real user store.
- Audit log of sign-ins and admin actions (with masked emails).
- AWS deploy: `Amazon.Lambda.AspNetCoreServer.Hosting` is already wired (`AddAWSLambdaHosting(HttpApi)`; plain Kestrel locally).
  Next is a SAM template (HttpApi + function, read-only bundled SQLite), with Cognito replacing the shared-secret JWT.
- Observability: OpenTelemetry traces/metrics (CloudWatch/X-Ray), web-vitals reporting, an error boundary that reports.
- Cypress in CI (cypress-io/github-action against `next start`), and a `TESTING.md`.
