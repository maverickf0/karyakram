# कार्यक्रम सूची (KaryaKram Suchi)

100% offline-first program schedule & itinerary manager with **Hindi, English & Hinglish** support, alias-aware location filtering, **rolling backups for the previous 2 lists**, **A4 Portrait & Landscape direct printing**, and **styled Excel (`.xlsx`) export**.

## Quick Start (Windows Offline)

Double-click the **`कार्यक्रम सूची`** Desktop shortcut, or run **`launch-karyakram-suchi.cmd`**, or:

```powershell
npm run start
```

Open `http://127.0.0.1:3000` in Chrome or Edge.

## Key Commands

- `npm run dev` — Start development server
- `npm run build` — Production build
- `npm run start` — Serve locally (`127.0.0.1:3000`)
- `npm run seed` — Seed sample data (`--reset` to reset locations/programs)
- `npm run test` — Run Vitest unit tests
- `npm run typecheck` — TypeScript check

## Data & Backups

- Active database: `data/karyakram-suchi.db`
- Previous 2 list snapshots: `data/backups/lists/`
- Rolling 2 SQLite DB backups: `data/backups/db_prev_1.sqlite` & `db_prev_2.sqlite`

## Future Plugin Connectors

All external integrations are isolated under `src/lib/connectors/`:
- `translation.ts` — `OfflineGlossaryConnector` (active) + `LibreTranslate`, `Bhashini`, `GoogleTranslate` slots
- `transliteration.ts` — `OfflinePhoneticConnector` (active) + `OnlineTransliteration` slot
- `distance.ts` — `ManualDistanceConnector` (active), `HaversineConnector` (built-in optional) + `OSRM`, `GoogleMaps` slots
