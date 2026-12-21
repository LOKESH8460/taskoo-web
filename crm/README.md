# TASKOO CRM v11.164.0 (fix F1) — Web / iPhone / Desktop

Live link (after this branch is merged into `main`): `https://lokesh8460.github.io/taskoo-web/crm/`

## iPhone / iPad
1. Open the link in **Safari**.
2. Share button → **Add to Home Screen** → Add.
3. Open **TASKOO CRM** from the Home Screen, tap once anywhere, and allow notifications.

## Windows / Mac
Open the link in Chrome or Edge → address bar → **Install TASKOO CRM**.

## Android
Use the APK, or open the link in Chrome → ⋮ → **Install app**.

## What fix F1 adds on top of the 11.164.0 app
- `sw.js`: offline start + notifications (was missing → 404).
- `version.json`: the update check now has a file to read (was missing → 404).
- `manifest.webmanifest` linked, name changed to TASKOO CRM.
- `taskoo-fix.js` / `taskoo-fix.css`: login box hidden by "No matches", toasts covering
  cards, light-surface contrast, user-name script injection, iPhone sound unlock,
  iPhone notifications through the service worker, Reduce Motion.

## Limits of a web app on iPhone (Apple rules)
- GPS works only while the app is open on screen (no background tracking).
- Reminders fire only while the app is open; no vibration.
