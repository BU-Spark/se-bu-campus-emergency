# BU Campus Emergency Guidance App

A mobile app that gives the Boston University community clear, step-by-step emergency guidance
(fire, medical, severe weather, evacuation, and more), quick access to emergency contacts, and
location-aware safety resources such as AED locations.

Built for **BU Campus Planning and Operations** as a Spark! DS 519 project (Fall 2026). Guidance content
comes from existing BU emergency plans and protocols ([BU EHS Emergency Communications](https://www.bu.edu/ehs/emergency-communications/)).

## Tech Stack

| Layer          | Technology                                           |
| -------------- | ---------------------------------------------------- |
| Mobile app     | React Native, Expo (SDK 57), Expo Router, TypeScript |
| Backend        | Supabase (Postgres)                                  |
| Authentication | Clerk (planned, not part of the initial skeleton)    |
| Tooling        | ESLint, Prettier, Jest, Husky, GitHub Actions        |

## Running Locally

### Prerequisites

- Node.js 22 (the version in `.nvmrc`; run `nvm use` if you use nvm)
- The Expo Go app on your phone, or an iOS or Android simulator

### Setup

The app lives in the `frontend` folder, so install and run everything from there:

```bash
git clone https://github.com/BU-Spark/se-bu-campus-emergency.git
cd se-bu-campus-emergency/frontend
npm install
```

Copy the example environment file:

```bash
cp .env.example .env
```

Then fill in the values in `frontend/.env`:

```
EXPO_PUBLIC_SUPABASE_URL=your-supabase-url
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

Find them in the Supabase dashboard under Project Settings → API Keys, or ask a team member.
Use the publishable key, never the secret key. Never commit `.env`.

### Start the app

From the `frontend` folder:

```bash
npx expo start
```

Scan the QR code with Expo Go on your phone, or press `i` for the iOS simulator or `a` for Android.

### Checks

From the `frontend` folder, these are the same checks CI runs:

```bash
npm run lint
npm run typecheck
npm test
npm run build:web
```

### Offline data

The app works without a connection. Every successful download from Supabase is saved on the phone, and a
copy of the guidance, contacts and AEDs is built into the app (`frontend/src/data/offline-data.json`) for a
first launch with no signal. When a request fails or takes more than 5 seconds, the screens show the newer
of the two, with a "You're offline" banner. The map tiles still need a connection.

After changing guidance, contacts or AEDs in Supabase, refresh the built-in copy and commit it:

```bash
cd frontend
npm run offline-data
```

## Current Status

This is the initial skeleton. It includes:

- A home screen listing emergency types
- A guidance screen with step-by-step instructions for each emergency
- A contacts screen with a confirmation popup before calling

The frontend also includes location permission handling, campus detection, manual building selection,
and an AED directory with floor/room details and directions. A manual building choice is shared across
screens for the current app session; it does not claim that GPS detected the building.

Authentication and automatic building-level detection are not implemented.
The current backend supplies AEDs and campus contacts; other building-specific resources need a data contract.

See `frontend/SCREEN_TESTING.md` for device testing and demo instructions.
