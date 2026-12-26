# Known limitations

## Left out of the specification
- Health Connect.
- Light theme and a language switch (the assistant replies in your language; screens are English).
- USDA and IFCT search. Barcodes use Open Food Facts; other foods are added by hand, label or AI.
- Duplicating a single meal, renaming a plan, editing or deleting a saved food or recipe.
- EAS build (only the local build has been run), a physical-device test suite (Maestro).

## Behaviour to know about
- Data lives only on this phone. Uninstalling deletes it; back up now and then.
- The database and backup files are not encrypted. The app lock is only a screen lock.
- Android's automatic cloud backup is turned off.
- An unstored past day shows the current plan, unconfirmed.
- The assistant's Undo covers food changes. Delete weights and activities on their screens.
- Free Gemini tier: requests are limited, and Google may use and review what you send.
- AI estimates and Open Food Facts values can be wrong. Check them.
- Reminders may arrive late if the phone restricts background work (common on Realme): allow
  auto-launch and unrestricted battery use for NutriTrack.
