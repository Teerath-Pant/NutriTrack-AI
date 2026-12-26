# NutriTrack AI

Personal, single-user Android app for diet, activity and weight tracking. All data lives on the
phone. The optional AI assistant uses your own Google Gemini API key.

## First run
1. Install `NutriTrack-AI.apk`.
2. For AI, voice and label scan: get a key at aistudio.google.com/apikey and enter it under
   Settings → App, AI and reminders. Never share the key or put it in this folder.

## Develop (PowerShell)
```powershell
cd mobile
npm install
npm test
npm run typecheck
npm run lint
```

## Documents
- [Full specification](prompt.md)
- [Progress](docs/DEVELOPMENT_PROGRESS.md)
- [Architecture and database](docs/MOBILE_ARCHITECTURE.md)
- [AI assistant](docs/AI_ARCHITECTURE.md)
- [Building and installing the APK](docs/ANDROID_BUILD.md)
- [Known limitations](docs/KNOWN_LIMITATIONS.md)
