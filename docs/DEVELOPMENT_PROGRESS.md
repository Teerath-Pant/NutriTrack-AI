# Development progress

## Decisions

- **Phone-first** (2026-12-24, replaces the cloud design in `prompt.md`): SQLite on the phone is
  the only data store. No Supabase, PostgreSQL, sync or login.
- **No backend server.** The app calls Google Gemini directly (replaces FastAPI and OpenAI).
  The API key is typed into the app and kept in Android's encrypted store; it is not in the APK.
- Free Gemini tier, chosen by the user.

## Assumptions to confirm

- Daily calorie target = planned intake, 1,986 kcal. Macro targets = planned totals; fiber 30 g.
- Per-food carbs, fat and fiber are estimates chosen to add up to the spec's totals.
- Sunday is the rest day unless changed.
- Activity MET values and the component-mode constants are rough estimates.

## Roadmap

| Phase | Scope | State |
|---|---|---|
| 1 | Navigation, theme, SQLite, seeded diet, dashboard | Done, seen running on the phone |
| 2 | Food log, plan editing and history, custom foods, recipes, undo | Built |
| 3 | Activity, expenditure, weight, charts, reports, settings | Built |
| 4 | Backup, restore, CSV export, delete data | Built |
| 5 | Gemini assistant | Built; not tried against the real API (needs a key) |
| 6 | Barcode, label scan, voice, reminders, app lock | Built; needs testing on the phone |
| 7 | Icon, APK, docs | APK installed and launches on the phone (Realme RMX5003) |

See [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md).

## Added after the seven phases

- Protein, carbohydrates, fat and fiber are shown beside every food (meals, search results, quantity preview).
- Strength training (Activity tab): exercises per body part (biceps, triceps, chest, back, shoulders, legs, core);
  sets with weight, solo reps and reps with support; records for max weight, most solo reps and most reps with
  support; max weight per day chart; included in backup and restore. Migration 5.
- UX pass: Hinglish labels; tabs Aaj, Plan, AI, Gym, Progress; one-tap tick per planned food and
  "sab khaya" per meal; scanners moved inside Add food. Some inner screens are still in English.
- Gym log of 2026-12-24 loaded by migration 6. Strength change per exercise and diet progress on Progress.
- Automatic backup to a chosen folder on app open and background, seven days kept per install.
