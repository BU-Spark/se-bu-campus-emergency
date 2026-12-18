# BU Campus Emergency Guidance App

[![Node.js CI](https://github.com/BU-Spark/se-bu-campus-emergency/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/BU-Spark/se-bu-campus-emergency/actions/workflows/ci.yml)

**Live web app:** https://se-bu-campus-emergency-production.up.railway.app

A mobile and web app that gives the Boston University community emergency instructions, emergency contacts, and AED locations in one place.

Built for **BU Campus Planning and Operations** through **BU Spark! DS 519, Fall 2026**.


## Project overview

BU's emergency procedures, phone numbers and AED locations were spread across different PDFs, spreadsheets and web pages. In an emergency, nobody has time to search through them. This app answers three questions quickly:

1. **What do I do right now?** Step-by-step guidance for seven types of emergency: Fire, Medical, Hazardous Materials, Violence, Suspicious Package, Utilities, and Extreme Weather.
2. **Who do I call?** The right contact for the situation and campus, with a confirmation before dialing.
3. **Where is the nearest AED?** A map of nearby buildings and a searchable AED directory with floor and room details.

The app also detects which campus you are on, works offline after the first load and keeps all guidance available even if you deny location access.


## Technical architecture

| Part | What we used |
| --- | --- |
| App | React Native with Expo SDK 58, Expo Router, and TypeScript |
| Maps | `react-native-maps` on phones, Leaflet on web |
| Location | `expo-location` |
| Database | Supabase (PostgreSQL) |
| Offline storage | AsyncStorage plus a bundled data snapshot |
| Testing and CI | Jest, React Native Testing Library, ESLint, Husky, GitHub Actions |
| Hosting | Railway for the web app |

![Architecture diagram](docs/architecture.png)

**How it works:** Screens use hooks to load data. The data service reads from Supabase and saves a copy on the device. If the request fails or takes longer than five seconds, the app shows the saved copy instead. Location is only used on the device to detect the campus and measure distance to buildings.

**Where things are:**

- `frontend/` is the Expo app. Screens are in `src/app/` and shared components are in `src/components/emergency/`.
- `backend/` holds the database schema, seed data, and the scripts that build the AED data. See [backend/README.md](backend/README.md).
- `dataset-documentation/` explains where the data came from and how to update it.

## How to run it

### What you need

- [Git](https://git-scm.com/downloads)
- [Node.js 22.20.0](https://nodejs.org/) (the version in `.nvmrc`)
- The [Expo Go](https://expo.dev/go) app on your phone, if you want to test on a phone

### Steps

**1. Download the code and install dependencies**

```sh
git clone --branch dev https://github.com/BU-Spark/se-bu-campus-emergency.git
cd se-bu-campus-emergency/frontend
npm ci
```

**2. Add the database keys**

Copy the example settings file:

```sh
cp .env.example .env
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead.

Open `.env` and fill in the Supabase URL and publishable key. Ask the project maintainer for these, or set up your own database by following [backend/README.md](backend/README.md).

Never put a secret or service-role key in this file, and never commit it.

**3. Start the app**

For the web version:

```sh
npx expo start --web --port 8082
```

Then open http://localhost:8082.

For your phone:

```sh
npx expo start
```

Scan the QR code with Expo Go. If your phone can't connect, run `npx expo start --tunnel` instead.



## Testing

We have **82 automated tests across 11 test files**, covering about 97% of the code. They test campus detection, offline fallback, database queries, the location hook, and every main screen.

To run all the checks from `frontend/`:

```sh
npm run lint
npm run typecheck
npm test
```

How we keep the code from breaking:

- **Before every commit**, Husky runs the linter, the formatter, and the tests.
- **On every push and pull request**, GitHub Actions runs linting, type checking, tests, and a web build. The build only runs if everything else passes.
- **On real devices**, we follow the manual test steps in [frontend/SCREEN_TESTING.md](frontend/SCREEN_TESTING.md).

## Security

- The app has no logins and collects no personal data.
- The database is read-only for the app. Row Level Security only allows reading.
- Only the public Supabase key is used in the app. Secret keys are never in the code, and `.env` is ignored by Git.
- Location is never sent to the database or stored.
- The app asks for confirmation before placing a call.

## Deployment

**Web:** The web version is live at https://se-bu-campus-emergency-production.up.railway.app. Railway builds it from the `dev` branch using `frontend/Dockerfile`. Full steps are in [frontend/RAILWAY_DEPLOYMENT.md](frontend/RAILWAY_DEPLOYMENT.md).


**Database:** Supabase hosts the database. To apply schema and data changes, run this from `backend/`:

```sh
npx supabase db push --include-seed
```

After changing data, refresh the offline copy from `frontend/` with `npm run offline-data` and commit the updated file.

## Known issues
- BU Alert integration is not built. We are waiting on access from the client.
- Distances are straight-line estimates. The app can't tell which building or floor you are in.
- The map needs an internet connection. Offline mode covers guidance, contacts, and AEDs only.


## Branches

- `main`: the final submitted version.
- `dev`: the working branch. Railway deploys from it.
- `cicd-test`: kept for future teams. It adds a web smoke test to CI and lets you test CI changes without redeploying the live site.

All other branches have been merged and deleted.

## Notes for future teams

- Work off `dev` and open small pull requests.
- Never hand-edit the generated AED seed file, and never add an AED location the client hasn't confirmed.
- A building with no AED listed doesn't mean it has none.

**Suggested next steps:** add BU Alert, publish to the app stores, add full offline support on web, and build an admin screen for editing content.

## Team

| Name | Role |
| --- | --- |
| Sanjana | Software Engineer |
| Mengxing Wang| Software Engineer |


**Client:** BU Campus Planning and Operations · **Program:** BU Spark!
