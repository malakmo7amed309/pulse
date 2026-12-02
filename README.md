# Pulse for GitHub

A GitHub activity dashboard. Type any public GitHub username and get their contributions, languages, streaks, repository health and a share card you can download as a PNG. It runs in the browser on the public GitHub API, with no server and no sign-up.

**Live demo:** https://malakmo7amed309.github.io/pulse/

![Pulse for GitHub overview](docs/screenshot.png)

Compare mode, two real accounts side by side:

![Pulse compare mode](docs/screenshot-compare.png)

## Features

- Any public username, with two saved snapshots (gaearon and malakmo7amed309) so the demo opens instantly even when GitHub's limit is used up
- Overview: public events, active days, repos pushed to and stars, each with the change against the previous period
- Date range filter (7, 30 or 90 days, all data, or custom dates) and a language filter; every chart and number follows them, and the range lives in the URL
- Repositories: search, sortable columns, a health score, a details drawer and CSV export
- Activity: feed grouped by day, with event type chips
- Insights: current and longest streak, busiest weekdays and hours, and a repository health checklist
- Compare: two accounts side by side on the same date window (repos, stars, followers, longest streak, active days, language mix, top repo), with the stronger number marked per row and the range shared in the link
- Share card: a 1200 x 630 PNG drawn in the browser in light or dark, with Download PNG
- Light and dark mode, a command palette (Ctrl or Cmd + K), loading, empty and error states, and a layout that holds down to 360 px

## What the data can and cannot do

Without a token GitHub only returns public events from about the last 90 days, 300 events at most, and the app says so on the page. Stars are summed over the repositories loaded. The health score is a checklist made for this app, not a GitHub metric. Anonymous requests are limited to 60 an hour, and the app shows an error with a retry when that runs out. Settings accepts an optional personal access token, kept in sessionStorage and sent only to api.github.com.

## Stack

React 19, TypeScript, Tailwind CSS 4, Recharts, React Router (hash routes, because GitHub Pages has no server routing) and Vite.

## Run locally

```
npm install
npm run dev
```

`npm run build` type-checks, then builds to `docs/`, which GitHub Pages serves from `main/docs`.

The build writes into `docs/` without emptying it (`emptyOutDir: false` in `vite.config.ts`), so the screenshots this README uses survive a rebuild. If that setting is ever turned on, copy them back afterwards or the images above break.

## License

MIT
