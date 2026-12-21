# Neumorphic Events PWA

A beautiful **Progressive Web App** for discovering and managing events & things to do.

## Features

-  Soft **neumorphic** UI (light & dark mode)
-  Add, edit, delete events
-  Categories, location, notes, date & time
-  Favorites & mark as done
-  Search & filter (All / Upcoming / Favorites / Done)
-  **Data persists** on refresh via `localStorage`
-  Works **offline** (Service Worker + Cache)
-  Installable on mobile & desktop

## Live Demo

Once GitHub Pages is enabled, the app will be available at:

`https://testerdevelopers.github.io/neumorphic-events-pwa/`

## How to use

1. Open the site (or install as PWA).
2. Tap **+ Add New Event** and fill in the details.
3. Your events are automatically saved to the browser’s local storage — they survive page refreshes and even offline use.
4. Use the search bar and filter chips to find what you need.
5. Toggle light/dark theme with the moon/sun button.

## Tech Stack

- Vanilla HTML / CSS / JavaScript
- Neumorphic design system (soft shadows)
- Service Worker for offline support
- Web App Manifest for installability

## Local Development

Just open `index.html` in a browser, or serve the folder with any static server:

```bash
npx serve .
```

## License

MIT