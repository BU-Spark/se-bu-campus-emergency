# Dataset documentation

This document describes the reference content used by the BU Campus Emergency Guidance App, its maintained sources, transformations, and database/offline representations. Paths are relative to the repository root.

## Inventory and provenance

| Dataset | Maintained file | Source and role |
| --- | --- | --- |
| Guidance and contacts | `backend/supabase/seed.sql` | Adapted from the [BU EHS Emergency Instructions](https://www.bu.edu/ehs/files/2020/04/EHS-emergency-instructions-final.pdf); includes categories, steps, contacts, and associations |
| AED inventory | `backend/supabase/data/aed-list.csv` | Export of the client-provided BU AED spreadsheet |
| Supplemental records | `backend/supabase/data/additional-buildings.json` | Buildings/AEDs absent from the spreadsheet, with source URLs and provenance notes |
| Coordinates | `backend/supabase/data/building-coordinates.json` | OpenStreetMap Nominatim address geocoding and maintained manual corrections |
| Generated AED seed | `backend/supabase/seeds/aeds.sql` | Output of `backend/scripts/generate-aed-seed.mjs` |
| Offline snapshot | `frontend/src/data/offline-data.json` | Supabase application-data export produced by `frontend/scripts/update-offline-data.mjs` |
| Schema/types | `backend/supabase/migrations/`, `frontend/src/types/database.types.ts` | Versioned schema and generated TypeScript types |

The CSV is the version-controlled spreadsheet input. Retrieve original spreadsheet access through the project maintainer and retain source exports and provenance in the Spark project data folder.

MET's supplemental record links to the [MET contact page](https://www.bu.edu/met/contact/) for building context and records client email confirmation dated **2026-12-02** for AED placement. The contact page itself is not the source of the AED location. The application identifier `met-1010-commonwealth` is not an official facilities code. Its AED is in the first floor lobby by the elevator, with an empty room field.

## Input dictionaries

### AED CSV

| Field | Meaning and processing |
| --- | --- |
| `Site Code` | `CRC` → Charles River, `FEN` → Fenway, `BUMC` → Medical (`MED`); other codes are skipped and reported |
| `Bldg Code` | String building identifier |
| `Floor` | Text floor label, preserving leading zeros and labels such as `B` or `L1` |
| `Room #` | Text room label; may be empty |
| `Bldg Desc` | Address optionally followed by ` - <wing>`; parser uses the portion before that separator |
| `Building Name` | Display name; falls back to the address |
| `AED` | Source indicator; the current parser does not filter this column and treats each retained campus row as an AED record |
| `AED Location Note` | Description of placement inside the building |

Inspect the `AED` indicator on new exports. If negative/unknown entries appear, change the parser intentionally rather than assuming those rows are excluded.

### Supplemental buildings and coordinates

Supplemental records contain `id`, `name`, `address`, `campus`, `source_url`, `note`, and optional `aeds`. Each AED has `floor`, `room`, and `note`. Add sourced locations rather than placeholder AEDs; a room may legitimately be empty.

Coordinate records are keyed by building ID and contain decimal-degree latitude/longitude, address, and provenance fields such as `source`, `precision`, and `match`. The geocoder preserves `source: "manual"` corrections. Coordinates approximate buildings, not individual AEDs or floors.

## Database dictionary

| Table | Main fields and relationships |
| --- | --- |
| `emergency_types` | `id`, `name`, `sort_order`, `source_url`; category parent |
| `guidance_steps` | Generated `id`, `emergency_type_id`, `section`, `step_order`, `title`, `body`, `link`; unique order per category |
| `contacts` | `id`, `name`, `description`, `phone`, `address`, `campus`, `sort_order`, `source_url`; `ALL` means shared |
| `emergency_contacts` | Category/contact pairs for scenario-specific contact lists |
| `guidance_step_contacts` | Category, step order, contact ID, and display order for contact buttons in instructions |
| `buildings` | `id`, `name`, `address`, `campus`, nullable `latitude`/`longitude` |
| `aeds` | `id`, `building_id`, `floor`, `room`, `location_note`, `sort_order` |

Use migrations for exact constraints, timestamps, and public read policies. The app reads via the Supabase generated API and does not provide content editing.

## Transformations and inclusion rules

1. `backend/scripts/aed-list.mjs` parses CSV, trims values, maps campus codes, and normalizes display names/addresses.
2. Unsupported site codes are excluded and reported, including building `649`, 677 Beacon Street, classified `Non BU`.
3. CSV buildings are grouped by code. AED IDs combine building, floor, and room. AED display order follows source order within a building.
4. Supplemental buildings are appended. Duplicate supplemental IDs/addresses are rejected. Supplemental AEDs require a floor and location note, with a string room field that may be empty.
5. Coordinates join by building ID. Missing coordinates stay null and are reported; they cannot contribute to distance-based map placement.
6. The generator rejects duplicate AED IDs, emits upserts, and deletes AED/building rows absent from maintained lists. Treat those inputs as the complete intended inventory before applying the generated seed.
7. Guidance replaces numbered contact references with names, corrects source spelling, and moves some phone/address actions into buttons. The seed header documents adaptations.
8. The guidance seed replaces the BU EHS source's categories, steps, and contacts inside a transaction, then recreates contact associations before commit. Guidance IDs can change between runs. The contact-link block resets association tables and guidance links; reconcile extra custom associations before running it on a customized database.

Removing a migration file from Git does not undo that migration on a remote database. Reconcile actual rows and applied migration history when maintaining older imports.

## Update workflow

### 1. Maintain source files

Save the new spreadsheet CSV over `backend/supabase/data/aed-list.csv` and retain its original export in the project data folder. Review columns, campus codes, empty values, duplicates, and the AED indicator. Maintain supplemental records separately; avoid duplicating buildings newly included in the spreadsheet.

For guidance/contact changes, edit `backend/supabase/seed.sql` with consistent source references and associations.

### 2. Prepare coordinates and SQL

From `backend/`:

```sh
node scripts/geocode-buildings.mjs
node scripts/generate-aed-seed.mjs
```

Review ambiguous geocoding matches. Manual corrections belong in coordinate JSON with `source: "manual"`. Inspect generated SQL and skipped/missing-coordinate warnings. Generation changes local files, not Supabase.

### 3. Apply to the intended database

Follow [backend setup](../backend/README.md) to authenticate and link the intended project. Inspect seed deletions before applying:

```sh
npx supabase db push --include-seed
```

Configuration lists `seed.sql` followed by `seeds/*.sql`; preserve that order. Use a new migration for schema changes rather than modifying a migration already applied to a shared database.

### 4. Refresh offline content

From `frontend/`, with `.env` pointing to the same intended project:

```sh
npm run offline-data
git diff -- src/data/offline-data.json
npm run typecheck
```

The exporter reads categories, instructions with contacts, scenario-linked contacts, and buildings with AEDs. Inspect inclusions/exclusions and commit the relevant source files, generated SQL, and snapshot together. Keep exporter queries aligned with `frontend/src/services/emergency-data.ts`.

Reflect cloud edits in maintained source files too, or future seeds can overwrite them. Do not hand-edit generated SQL or bundled JSON as a substitute for updating sources.

## Offline snapshot

| Key | Content |
| --- | --- |
| `generatedAt` | UTC export timestamp, compared with saved-response timestamps |
| `emergencyTypes` | Ordered categories |
| `guidance` | Category-keyed arrays of steps, links, and nested contacts |
| `contacts` | Contact records with associated emergency IDs |
| `aedBuildings` | Buildings with coordinates and nested AEDs |

The snapshot generated **2026-12-06T15:17:04.186Z** contains **7 categories, 9 contacts, 66 buildings, and 123 AED records**. These are versioned snapshot counts, not a live database claim; recount after updates.

## Data quality and access

- Preserve floor/room strings and leave genuinely unknown room numbers empty.
- Verify address matches and coordinate plausibility. Building distances are straight-line estimates, not walking distances to AEDs.
- Keep Non BU exclusion and MET provenance visible during inventory reviews.
- Missing records do not establish absence of equipment. The data does not guarantee opening hours or access conditions.
- Refresh offline content after changes. Map tiles and external services are not part of the snapshot.
- Keep original exports/provenance in the Spark project data folder and explain source changes in the PR.
- Reference content belongs in Git; credentials do not. See the [root README](../README.md) for environment variable names and setup. Manage service credentials through the project's controlled access process.
- Cached content and the bundled dataset are not logs of user locations.
