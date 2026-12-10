# Screen testing and demo guide

This guide describes actions and expected behavior for the current application. It is a test procedure, not a completed test report.

## Setup

1. Check out the branch/commit being reviewed and record its SHA with `git rev-parse HEAD`.
2. From `frontend/`, run `npm ci` and configure `.env` using [the root README](../README.md).
3. For web, run `npx expo start --web --clear --port 8082` and open `http://localhost:8082`.
4. For mobile, run `npx expo start` and connect a compatible Expo client. Use `--tunnel` if local network restrictions prevent connectivity.
5. Use a dedicated test browser profile or app installation when clearing storage: it removes both welcome state and cached content.

Never place real emergency calls for testing or recording. Demonstrate confirmation and Cancel. For native dialer testing, use an isolated fixture with a number you control; do not change production emergency numbers.

## Welcome and navigation

| Action | Expected behavior |
| --- | --- |
| Open with fresh storage | Welcome screen appears with Get started; location is requested after welcome completion |
| Tap Get started | Home opens and completion is saved |
| Reopen | Saved completion allows entry to home |
| Browse home | Seven categories are selectable and Call for help is reachable |
| Open each category | Header and instructions match the scenario; Back returns to the previous screen |
| Open a guidance URL directly, then Back | Home remains reachable without previous navigation history |

## Guidance and contacts

- Inspect all seven categories: Fire, Medical, Hazardous Materials / Spill, Violence, Suspicious Package / Bomb Threat, Utilities, and Extreme Weather.
- Instructions follow database `step_order`. Consecutive steps sharing a section form a card; displayed numbering restarts per section.
- Multi-section guides show “In this guide”; tapping a section scrolls to it. Single-section guides omit that list.
- Instructions remain visible; the old guidance collapse/expand interaction is not used.
- Medical guidance includes Find an AED, which opens the directory.
- Relevant steps show contact buttons. Shared contacts remain visible, and campus-specific contacts follow the detected campus. Unknown campus allows labeled alternatives.
- Call for help from guidance opens scenario-specific contacts; from home it opens the general contacts screen.
- Selecting a contact opens confirmation before dialing. Cancel does not call; check Android Back dismissal as well.
- With a controlled test fixture, Call Now opens the dialer URI. With an unavailable handler, the number and failure message remain visible.

## Location and map

| Action | Expected behavior |
| --- | --- |
| Allow location | Summary updates; campus detection and nearby buildings use available location/building data |
| Deny location | Guidance and contacts remain usable; Medical guidance still provides directory access |
| Tap location summary to retry | Location refreshes, or settings open when permission cannot be requested again |
| Use an off-campus position | Summary does not incorrectly claim the user is on campus |
| Expand map | Pan and zoom are available; close returns to home |
| Building marker → View AEDs | Directory selects the appropriate campus, brings the building into view, and expands it |
| Return and select another building | The new destination replaces old search/filter/expansion state |

The preview avoids panning gestures that compete with page scrolling. Web uses Leaflet/OpenStreetMap; mobile uses react-native-maps. Check both implementations. A nearby label is approximate, not indoor positioning.

## AED directory

- Search by building name/address; clear search to restore the list.
- Switch Charles River, Fenway, and Medical tabs. There is no Non BU tab or manual building Save/Cancel flow.
- With location available, inspect distance labels and ordering: distances refer to buildings and are straight-line estimates.
- Expand/collapse building cards and inspect floor, supplied room, location note, and map link.
- Search MET at 1010 Commonwealth Avenue. Verify Floor 1, “First floor lobby by the elevator”, and no invented room number.
- Exercise no search results and a controlled building fixture without AED records. Missing information must not imply absence of an AED.
- Open a map link: web opens Google Maps search, iOS offers Apple/Google Maps, and Android attempts its native handler with a web fallback.
- Confirm browsing works without location permission.

## Layout and accessibility

Check small screens, large system text, keyboard visibility, scrolling, and accessibility labels. Instructions and confirmation actions should remain reachable. Native configuration is portrait; also check narrow/wide browser windows.

## Offline checks

### Saved content

1. Open categories, guidance, contacts, and AED details online to cache responses.
2. Disconnect the data network and trigger a fresh request by reopening a relevant route or restarting the app.
3. After failure or the five-second timeout, verify saved/bundled information and “You're offline”.
4. Check guidance, contacts, and AED details. Map tiles are not covered by the content fallback.
5. Restore connectivity and trigger another request. A successful request refreshes the cache and clears the offline flag.

### Bundled content without cached responses

Use an installed test build able to launch without the development server. Clear its test storage, launch without a data connection, complete welcome, and inspect bundled guidance, contacts, and AEDs. A browser page or Expo preview that has not loaded its application code cannot demonstrate a cold offline launch simply by disconnecting the server.

Use controlled fixtures or automated tests to inspect loading, empty, and error/retry states separately. A disconnected network normally activates content fallback rather than always showing an error screen.

## Automated checks

From `frontend/`:

```sh
npm run lint -- --max-warnings 0
npm run typecheck
npm run test:coverage -- --ci --runInBand
npm run build:web
```

Tests cover welcome state, campus/location handling, distances and map navigation, AED search/expansion, guidance sections/contact links, call confirmation, data queries, and offline fallback. The guidance regression test checks that rendering a scenario does not request the category list again. Native APIs are mocked where appropriate.

## Recording results

For executed checks, record commit SHA, platform, device/browser, OS, Expo client/build version, date, action, observed result, and evidence. Include reproduction steps for failures. Keep automated results separate from interactive observations.

## Demo sequence

Welcome → Get started → home/location → expanded map → building marker → View AEDs → building details → search MET → Medical guidance → Find an AED → multi-section guide → section navigation → Call for help → confirmation → Cancel. Demonstrate offline content using the procedure above without placing a call.
