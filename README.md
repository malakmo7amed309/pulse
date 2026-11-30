# Pulse for GitHub

A GitHub activity dashboard. Type any public GitHub username and get contributions, languages, streaks, repository health and a share card you can download as a PNG. It reads the public GitHub API from your browser. There is no server.

**Live demo:** https://malakmo7amed309.github.io/pulse/

![Pulse for GitHub overview](docs/screenshot.png)

![Repository details](docs/screenshot-repos.png)

## Features

- Works on any public username. Two saved snapshots (gaearon and malakmo7amed309) are included so the demo opens instantly and works offline from the API limit. They are marked with a banner
- Overview: public events, active days, repos pushed to, stars. Changes versus the previous period are shown only when that earlier period is inside the data GitHub returns
- Date range filter (7, 30, 90 days, all data, or custom dates) and a language filter. Every chart and number follows them, and they live in the URL
- Repositories: search, language filter, sortable columns, health score, details drawer and CSV export
- Activity: feed grouped by day with event type chips
- Insights: longest and current streak, busiest weekdays and hours, and a repository health checklist (description, topics, demo link, license, freshness)
- Share card: a 1200 x 630 PNG drawn in the browser (light or dark), with Download PNG
- Light and dark mode, command palette (Ctrl or Cmd + K), loading, empty and error states, responsive down to 360 px

## What the data can and cannot do

- Without a token GitHub only returns public events from about the last 90 days (300 events at most). The app says so on the page
- Stars are summed over the repositories loaded (up to 300). The health score is a simple checklist made for this app, not a GitHub metric
- Anonymous requests are limited by GitHub to 60 per hour. If that runs out, the app shows an error with a retry
- Settings can take an optional personal access token, kept in sessionStorage only and sent only to api.github.com. It is a pasted token, not "Sign in with GitHub", because real sign-in needs a server

## Tech and structure

React 19, TypeScript (strict), Tailwind CSS 4, Recharts, React Router (HashRouter, because GitHub Pages has no server routing), Vite.

```
src/
  lib/          GitHub API client, types, pure metric functions
  hooks/        useFilters (range and language in the URL)
  context/      theme and loaded profile
  components/   ui, layout, charts
  pages/        Landing, Overview, Repos, Activity, Insights, Card, Settings
  sample/       saved API snapshots for the demo profiles
```

## Run it

```
npm install
npm run dev
npm run build   # type-checks, then builds to docs/
```

## License

MIT
