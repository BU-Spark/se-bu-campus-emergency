# BU Campus Emergency Guidance App

A React Native application for the Boston University community, built for **BU Campus Planning and Operations** through **BU Spark! DS 519, Fall 2026**. It brings emergency instructions, contacts, campus buildings, and AED locations into one interface on mobile and web.

## Features

- First-launch welcome screen with a saved completion state.
- Seven emergency categories: Fire, Medical, Hazardous Materials / Spill, Violence, Suspicious Package / Bomb Threat, Utilities, and Extreme Weather.
- Guidance grouped into sections, with an “In this guide” list for section navigation.
- Foreground location permission handling, campus detection, and a location summary. Guidance remains accessible without location permission.
- An expandable nearby-building map. A building's “View AEDs” action opens, scrolls to, and expands its AED directory entry.
- Building search, Charles River / Fenway / Medical filters, distance labels, floor/room details, and external map links.
- Scenario- and campus-specific contacts, contact buttons within guidance, and confirmation before opening the dialer.
- Offline guidance, contacts, and AED records using saved data or a bundled snapshot, with a “You're offline” banner.

MET (1010 Commonwealth Avenue) has an AED entry for the **first floor lobby by the elevator**, with no supplied room number. Non BU records are excluded from the maintained AED seed, and there is no Non BU tab. Automatic location information replaces the former manual building picker. AED entry points are the map and Medical guidance.

## Technology and architecture

| Layer | Implementation |
| --- | --- |
| Frontend | React Native, Expo SDK 58, Expo Router, TypeScript |
| UI | React Native components and StyleSheet; shared screen styles and icons |
| Location | expo-location, campus boundaries, and distance utilities |
| Maps | react-native-maps on mobile; Leaflet and OpenStreetMap tiles on web |
| Backend | Supabase PostgreSQL and generated Data API, through the Supabase JavaScript client |
| Local storage | AsyncStorage for welcome state and cached content; bundled JSON fallback |
| Quality tools | Jest, React Native Testing Library, ESLint, Prettier, TypeScript, Husky, GitHub Actions |

Screens call hooks, which use `frontend/src/services/emergency-data.ts` to read Supabase tables and associated contacts. Successful responses are cached; failed or timed-out requests fall back to local content. There is no separate custom HTTP API server or ORM in this repository.

Users do not need an account or login to read content. Database migrations define public read policies through Row Level Security. Administration happens outside the app through the database maintenance workflow.

## Repository guide

| Path | Purpose |
| --- | --- |
| `frontend/src/app/` | Home, welcome, guidance, contacts, and AED routes |
| `frontend/src/components/emergency/` | Shared screens, map components, contact UI, and screen tests |
| `frontend/src/hooks/` | Location, welcome state, and data-loading hooks |
| `frontend/src/lib/` | Campus, distance, maps, phone, offline, and Supabase utilities |
| `frontend/src/services/` | Database queries and application data shapes |
| `frontend/src/types/database.types.ts` | Generated database types |
| `frontend/src/data/offline-data.json` | Bundled content snapshot |
| `backend/supabase/migrations/` | Versioned schema |
| `backend/supabase/data/` | AED CSV, supplemental buildings, and coordinates |
| `backend/supabase/seed.sql` | Guidance, contacts, and their associations |
| `backend/supabase/seeds/aeds.sql` | Generated building/AED seed |
| `backend/scripts/` | Parsing, geocoding, and seed generation |
| `dataset-documentation/README.md` | Sources, dictionaries, transformations, and data maintenance |

## Run locally

### 1. Prerequisites and checkout

Use Node.js **22.20.0**, pinned in `.nvmrc`, and npm. Mobile previews need an Expo Go client compatible with this SDK or a compatible development build. The iOS simulator requires macOS; Windows users can use a physical iPhone, Android, or web.

```sh
git clone --branch dev https://github.com/BU-Spark/se-bu-campus-emergency.git
cd se-bu-campus-emergency/frontend
npm ci
```

For a PR, check out its branch before installing dependencies. Run each command separately and continue only after it succeeds.

### 2. Configure Supabase

From `frontend/`, copy `.env.example` to `.env`. In PowerShell:

```powershell
Copy-Item .env.example .env
```

On macOS/Linux use `cp .env.example .env`. Fill in:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=your-project-url
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Get these values from the project's Supabase dashboard or request access from its maintainer. These variables are included in the client application: never use a service-role key or other secret. Do not commit `.env`. See [backend setup](backend/README.md) to initialize a database.

### 3. Start the app

For web:

```sh
npx expo start --web --clear --port 8082
```

Open `http://localhost:8082`. For mobile:

```sh
npx expo start
```

Scan the QR code with a compatible Expo client, or use the Android/iOS CLI options with the appropriate emulator/simulator. The device must reach the development server. If local network restrictions prevent this, try `npx expo start --tunnel`.

### Windows installation troubleshooting

An `EPERM unlink` error for a `.node` file during `npm ci` usually means another process holds a dependency open. Stop Expo with Ctrl+C, close VS Code, and retry from an independent PowerShell window. If necessary, restart Windows and install before reopening the editor. Retain `package-lock.json`; start Expo only after installation succeeds.

## Checks and web output

From `frontend/`:

```sh
npm run lint -- --max-warnings 0
npm run typecheck
npm run test:coverage -- --ci --runInBand
npm run build:web
```

Web export writes static output to `frontend/dist/`. GitHub Actions runs lint/type checking, unit tests, and the web build. Tests mock device APIs where appropriate. See [screen testing](frontend/SCREEN_TESTING.md) for interactive procedures and a demo sequence.

## Data and offline maintenance

See [dataset documentation](dataset-documentation/README.md) for sources, fields, and update rules, and [backend documentation](backend/README.md) for database setup.

Successful content requests are cached. If a request fails or exceeds five seconds, the app chooses the newer of the device's cached response and bundled snapshot. This covers guidance, contacts, and AED records, not map tiles. A subsequent successful request clears the offline flag. Phone calls depend on device capabilities and available calling service.

After changing content in Supabase, regenerate its bundled copy from `frontend/`:

```sh
npm run offline-data
git diff -- src/data/offline-data.json
```

Review and commit the JSON with the related update. The exporter uses the two Supabase environment variables above; keep its query shapes aligned with `src/services/emergency-data.ts`.

## Deployment

### Automated web checks

Use the Node version in `.nvmrc`. Run these commands from the repository root.
Skip `npm ci` when dependencies are already installed and the lockfile is unchanged.

```sh
cd frontend
npm ci
npm run test:ci
```

The command stops at the first failure. It checks lint, TypeScript, Jest with
coverage, Expo web export and the exported HTML and JavaScript. To check an
existing export alone, run `npm run test:smoke` inside `frontend`.

Push to `cicd-test` to run tests independently of the Railway deployment on
`dev`. In GitHub Actions, select the **cicd test** run for that commit.
Use **Re-run all jobs** to repeat the same test without pushing changes.
To test newer changes from `dev`, merge `origin/dev` into `cicd-test` and push.
The build
job also runs the export behind a temporary Nginx container with the Railway
template. It checks the health endpoint, page bundles, deep links and missing
assets. Successful runs publish `coverage-report` and `web-build` artifacts.

The Railway Dockerfile checks the export before packaging it. Railway controls
deployment separately. After deployment, verify the running service from
`frontend` with this read-only command.

```sh
npm run test:smoke -- https://se-bu-campus-emergency-production.up.railway.app
```

The HTTP checks verify what the server returns. For interactive map, permission
and device checks, follow [screen testing](frontend/SCREEN_TESTING.md).

### Web (Railway)

**Live site:** https://se-bu-campus-emergency-production.up.railway.app

The Expo web export is deployed on Railway as a Docker service. `frontend/Dockerfile` builds the web bundle with `npm run build:web` and serves `dist/` through nginx, using `frontend/deploy/default.conf.template` for client-side route fallback and a `/healthz` health check. The service builds from `dev` with Root Directory `/frontend` and needs the two `EXPO_PUBLIC_SUPABASE_*` variables set as service variables. These values are embedded in the bundle at build time, so changing them requires a redeploy. Full service settings, verification steps, and troubleshooting are in [frontend/RAILWAY_DEPLOYMENT.md](frontend/RAILWAY_DEPLOYMENT.md).

### Mobile

There are no App Store or Play Store builds yet. On iOS and Android the app runs through Expo Go or a development build (see [Run locally](#run-locally)). EAS Build and store submission are not configured.

### Database

Supabase hosts the database and Data API. Schema changes go through `backend/supabase/migrations/`, and content is seeded with `npx supabase db push --include-seed`. See [backend/README.md](backend/README.md) and [dataset documentation](dataset-documentation/README.md#update-workflow).

## Known issues

- **BU Alert integration is not implemented.** It is blocked pending access from the client. The app provides reference guidance and contacts only; it does not receive or send emergency alerts.
- **Physical device testing is not fully signed off.** Frontend flows on real iOS and Android devices still need a final pass; follow [frontend/SCREEN_TESTING.md](frontend/SCREEN_TESTING.md).
- **Map tiles need a network connection.** Offline mode covers guidance, contacts, and AED records, but not the map.
- **No offline support on a first web visit.** The web build has no service worker, so offline fallback only applies after content has loaded once.
- **No authentication or in-app content editing.** Clerk was planned but not implemented. Content is maintained directly in Supabase.
- **Location is approximate.** Distances are straight-line estimates to buildings, and building detection does not identify the user's floor or exact building.

## Maintenance guide

- Use `dev` as the integration baseline and open focused PRs.
- Start UI changes in `src/app/` and `components/emergency/screen.tsx`.
- For map-to-AED navigation, inspect `nearby-buildings.tsx`, the platform-specific map components, and `src/app/aeds.tsx`.
- Maintain source data and the database together, then refresh the offline snapshot. Do not hand-edit generated AED SQL or invent missing AED locations.
- Preserve the contact-association block inside the guidance seed transaction.
- Coordinates and distances are approximate. Distances are straight-line distances to buildings, not walking routes or indoor AED positions. External map links search for an address.
- Nearby-building information does not prove which building/floor a user occupies. Missing AED information does not establish that no AED exists.
- The app provides reference guidance and contacts; it does not dispatch responders or send emergency alerts.
- Keep editor configuration, dependencies, build output, and credentials out of commits.
