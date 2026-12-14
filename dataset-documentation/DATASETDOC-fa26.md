***Project Information***

* **What is the project name?**
  Campus Emergency Guidance App (BU Campus Planning and Operations)
* **What is the link to your project's GitHub repository?**
  https://github.com/BU-Spark/se-bu-campus-emergency (`dev` branch)
* **What is the link to your project's Google Drive folder?**
  Spark! shared drive: https://drive.google.com/drive/folders/1zmZYA_IfAPjDq2fe9AadHt_HynAT3shz (datasets and asset links are in its `Data` subfolder)
* **In your own words, what is this project about? What is the goal of this project?**
  BU's emergency guidance lives in emails, websites and static PDFs that are hard to find and act on during an emergency. This project builds a React Native (Expo) app, also deployed on the web, that gives the BU community step-by-step emergency instructions for seven scenarios, campus- and scenario-specific emergency contacts with call confirmation, and a location-aware AED finder with a campus map. Content is repackaged from existing BU EHS protocols rather than written from scratch.
* **Who is the client for the project?**
  BU Campus Planning and Operations
* **Who are the client contacts for the project?**
  David Weidman (see the project description in the Drive folder for contact details)
* **What class was this project part of?**
  DS 519 (BU Spark!), Fall 2026

***Dataset Information***

* **What data sets did you use in your project?**
  1. **Emergency guidance and contacts** - adapted from the BU EHS Emergency Instructions PDF; maintained in [`backend/supabase/seed.sql`](../backend/supabase/seed.sql).
  2. **AED inventory** - client-provided BU AED spreadsheet, exported to [`backend/supabase/data/aed-list.csv`](../backend/supabase/data/aed-list.csv). A copy of the original spreadsheet is in the Drive `Data` folder.
  3. **Supplemental buildings** - AED records missing from the spreadsheet (currently MET, 1010 Commonwealth Ave), in [`backend/supabase/data/additional-buildings.json`](../backend/supabase/data/additional-buildings.json).
  4. **Building coordinates** - geocoded building locations in [`backend/supabase/data/building-coordinates.json`](../backend/supabase/data/building-coordinates.json).
  5. **Derived outputs** - generated AED seed [`backend/supabase/seeds/aeds.sql`](../backend/supabase/seeds/aeds.sql) and the bundled offline snapshot [`frontend/src/data/offline-data.json`](../frontend/src/data/offline-data.json).
* **Please provide a link to any data dictionaries for the datasets in this project.**
  Field-level dictionaries for every input file, the database tables and the offline snapshot are in [`dataset-documentation/README.md`](README.md) (sections "Input dictionaries", "Database dictionary" and "Offline snapshot").
* **What keywords or tags would you attach to the data set?**
  * Domain(s) of Application: Other (geospatial / location-based lookup, reference content)
  * Campus safety, emergency preparedness, public health (AEDs), civic tech, geospatial

*The following questions pertain to the datasets you used in your project.*

*Motivation*

* **For what purpose was the dataset created?**
  To give the app one structured, queryable source for (a) BU's emergency procedures, split into ordered steps per scenario, (b) the right emergency contacts per scenario and campus, and (c) where AEDs are in each BU building, so the app can show nearby AEDs based on the user's location. Before this, the guidance was a PDF and the AED list was a spreadsheet with no coordinates.

*Composition*

* **What do the instances represent? What is the format?**
  Tabular/relational data with a geospatial component:
  * Emergency categories (e.g. Fire, Medical) and their guidance steps (text, grouped into sections and ordered).
  * Emergency contacts (name, phone, address, campus), linked to categories and to individual steps.
  * Buildings (name, address, campus, latitude/longitude) and the AEDs inside them (floor, room, location note).
* **How many instances are there in total?**
  As of the snapshot generated 2026-12-06: 7 emergency categories, 44 guidance steps, 9 contacts, 66 buildings and 123 AEDs. The AED spreadsheet export has 123 rows; 122 are kept and 1 is excluded (see below), and 1 AED is added from the supplemental file.
* **Is it all possible instances or a sample?**
  Guidance covers the seven scenarios prioritized with the client, not every scenario in BU's emergency plans. The AED data is the client's full inventory for the Charles River, Fenway and Medical campuses; it is only as complete as that spreadsheet, so a missing record does not prove no AED exists.
* **What data does each instance consist of?**
  Raw text and attributes from the source documents (instruction text, phone numbers, addresses, floor/room labels, location notes), plus derived fields: sort order, campus code, and geocoded latitude/longitude.
* **Is there any information missing from individual instances?**
  Room numbers can be empty when the source has none (e.g. the MET AED is "first floor lobby by the elevator" with no room). All 66 buildings currently have coordinates; the pipeline allows null coordinates and reports them.
* **Are there recommended data splits?**
  No. This is reference data, not training data.
* **Are there any errors, sources of noise, or redundancies?**
  Coordinates come from address geocoding (OpenStreetMap Nominatim), so they mark a building's approximate location, not the AED itself, and distances are straight-line. The source spreadsheet's `AED` column is not used as a filter. Spelling in the EHS source was corrected and some phone numbers/addresses were moved out of step text into contact buttons.
* **Is the dataset self-contained?**
  Mostly. It relies on (1) the BU EHS Emergency Instructions PDF (https://www.bu.edu/ehs/files/2020/04/EHS-emergency-instructions-final.pdf), which BU may update without notice, and (2) OpenStreetMap Nominatim for geocoding (ODbL license, usage policy limits request rates). The app's map uses OpenStreetMap tiles on web. No fees apply.
* **Does the dataset contain confidential data?**
  No. It contains public BU emergency procedures, public department phone numbers and building addresses. The AED inventory was provided by the client for this project; confirm with the client before publishing it outside BU.
* **Does the dataset contain offensive or anxiety-inducing data?**
  The guidance describes emergencies such as active threats, bomb threats and hazardous spills. It is written as calm, procedural instructions, but the subject matter can be distressing.
* **Is it possible to identify individuals?**
  No. Contacts are departments and services, not individuals. The app does not store user locations.
* **Dataset Snapshot**

Guidance and contacts (`seed.sql`)

| Size of dataset | ~15 KB SQL |
| :---- | :---- |
| Number of instances | 7 categories, 44 steps, 9 contacts |
| Number of fields | Steps: 7 (id, emergency_type_id, section, step_order, title, body, link); contacts: 8 |
| Labeled classes | N/A |
| Number of labels | N/A |

AED inventory (`aed-list.csv` + supplemental + coordinates)

| Size of dataset | 123 CSV rows; 66 buildings in the app |
| :---- | :---- |
| Number of instances | 123 AEDs in 66 buildings (48 Charles River, 15 Medical, 3 Fenway) |
| Number of fields | CSV: 8 (Site Code, Bldg Code, Floor, Room #, Bldg Desc, Building Name, AED, AED Location Note) |
| Labeled classes | N/A |
| Number of labels | N/A |

*Collection Process*

* **What mechanisms were used to collect the data?**
  Provided by the client (AED spreadsheet; MET AED placement confirmed by client email on 2026-12-02), taken from an existing public document (BU EHS Emergency Instructions) and adapted by hand, and generated by geocoding building addresses with OpenStreetMap Nominatim. Content and placements were reviewed with the client during bi-weekly meetings.
* **If the dataset is a sample, what was the sampling strategy?**
  Not a sample. Records outside the three BU campuses ("Non BU", building 649 at 677 Beacon St) were deliberately excluded.
* **Over what timeframe was the data collected?**
  September to December 2026. The EHS instructions PDF dates from 2020. The AED spreadsheet was received in August 2026.

*Preprocessing/cleaning/labeling*

* **Was any preprocessing/cleaning done?**
  Yes. `backend/scripts/aed-list.mjs` trims values, maps site codes (`CRC`, `FEN`, `BUMC` to Charles River, Fenway, Medical), normalizes names and addresses, groups AEDs by building, skips unsupported site codes, and rejects duplicate IDs.
* **Were any transformations applied?**
  Joining the CSV with the supplemental buildings and the coordinate file by building ID; converting the EHS PDF into ordered, sectioned steps; replacing numbered contact references with names and linking steps to contacts; generating SQL seeds; and exporting the database into the bundled offline JSON.
* **Was the raw data saved?**
  Yes. The CSV export is in the repo (`backend/supabase/data/aed-list.csv`) and a copy of the original client spreadsheet is in the Drive `Data` folder. The EHS source PDF is linked above.
* **Is the preprocessing code available?**
  Yes: [`backend/scripts/`](../backend/scripts/) (`aed-list.mjs`, `geocode-buildings.mjs`, `generate-aed-seed.mjs`) and [`frontend/scripts/update-offline-data.mjs`](../frontend/scripts/update-offline-data.mjs). The step-by-step update workflow is in [`README.md`](README.md#update-workflow).

*Uses*

* **What tasks has the dataset been used for so far?**
  Powering the app's emergency guidance screens, scenario- and campus-specific contact lists, the nearby-building map, the AED directory sorted by distance, and the offline fallback.
* **What (other) tasks could the dataset be used for?**
  Campus safety audits (AED coverage by building), adding evacuation assembly points, a chatbot grounded in approved BU procedures (a stretch goal in the project description), or building-level safety resources beyond AEDs.
* **Is there anything that might impact future uses?**
  The guidance is a point-in-time adaptation of a 2020 PDF, and the AED list reflects the client's 2026 spreadsheet. Both need to be re-checked with BU before any production release, and coordinates are building-level approximations.
* **Are there tasks for which the dataset should not be used?**
  It should not be treated as an authoritative or real-time source of emergency information, used to dispatch responders, or used to conclude that a building has no AED. BU Alert and official BU channels remain the authority.

*Distribution*

* **What access type should this dataset be given?**
  Internal (Restricted) until confirmed with the client. The guidance and contacts are already public BU information, but the AED inventory was provided by the client for this project.

*Maintenance*

* **Is there a mechanism for others to extend or contribute to the dataset?**
  Yes. Update the source files in `backend/supabase/data/` or `seed.sql`, regenerate the seeds, apply them to the database, refresh the offline snapshot, and open a PR to `dev`. The full workflow is in [`dataset-documentation/README.md`](README.md#update-workflow). Who maintains the content after handoff (an official BU owner) is still unresolved with the client.

*Other*

* **Any other information?**
  The database is currently hosted on a team member's Supabase account; moving it to a Spark-owned account is part of the handoff. Generated SQL and the offline JSON should never be hand-edited; change the source files and regenerate.
