import type { Day, Ev, Profile, Repo } from './types'

const DAY = 86400000
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const parse = (s: string) => new Date(s + 'T00:00:00')
export const addDays = (s: string, n: number) => iso(new Date(parse(s).getTime() + n * DAY + 7200000))
export const dayDiff = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / DAY)

export type Range = { from: string; to: string }

/** Last day the data covers. A saved snapshot ends on its newest event so the demo looks the same every day. */
export function dataEnd(p: Profile): string {
  if (p.source === 'sample' && p.events.length) return iso(new Date(Math.max(...p.events.map((e) => +new Date(e.created_at)))))
  return iso(new Date())
}
/** First day we can honestly count. GitHub keeps ~90 days of public events and at most 300 of them. */
export function dataStart(p: Profile): string {
  const end = dataEnd(p)
  if (p.calendar?.length) return p.calendar[0].date
  const oldest = p.events.length ? iso(new Date(Math.min(...p.events.map((e) => +new Date(e.created_at))))) : end
  if (p.events.length >= 290) return oldest
  return addDays(end, -89)
}

export function counts(p: Profile): Map<string, number> {
  const m = new Map<string, number>()
  if (p.calendar) p.calendar.forEach((d) => m.set(d.date, d.count))
  else p.events.forEach((e) => { const k = iso(new Date(e.created_at)); m.set(k, (m.get(k) ?? 0) + 1) })
  return m
}

export function series(p: Profile, r: Range): Day[] {
  const m = counts(p)
  const n = dayDiff(r.from, r.to)
  return Array.from({ length: n + 1 }, (_, i) => { const date = addDays(r.from, i); return { date, count: m.get(date) ?? 0 } })
}
export const prevRange = (r: Range): Range => { const n = dayDiff(r.from, r.to) + 1; return { from: addDays(r.from, -n), to: addDays(r.from, -1) } }

export const eventsIn = (events: Ev[], r: Range) => events.filter((e) => { const k = iso(new Date(e.created_at)); return k >= r.from && k <= r.to })
export const sum = (d: Day[]) => d.reduce((a, x) => a + x.count, 0)
export const active = (d: Day[]) => d.filter((x) => x.count > 0).length

export function streaks(days: Day[]) {
  let best = 0, run = 0
  days.forEach((d) => { run = d.count > 0 ? run + 1 : 0; best = Math.max(best, run) })
  let current = 0
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].count > 0) current++
    else if (i === days.length - 1) continue
    else break
  }
  return { current, best }
}

export function weekdayCounts(events: Ev[]) {
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const c = new Array(7).fill(0)
  events.forEach((e) => c[new Date(e.created_at).getDay()]++)
  return names.map((name, i) => ({ name, count: c[i] }))
}
export function hourCounts(events: Ev[]) {
  const c = new Array(24).fill(0)
  events.forEach((e) => c[new Date(e.created_at).getHours()]++)
  return c.map((count, h) => ({ name: String(h).padStart(2, '0'), count }))
}

export const EVENT_LABEL: Record<string, string> = { PushEvent: 'Pushes', CreateEvent: 'Created', PullRequestEvent: 'Pull requests', PullRequestReviewEvent: 'Reviews', PullRequestReviewCommentEvent: 'Reviews', IssueCommentEvent: 'Comments', IssuesEvent: 'Issues', WatchEvent: 'Stars given', ForkEvent: 'Forks', ReleaseEvent: 'Releases', DeleteEvent: 'Deleted' }
export const labelOf = (t: string) => EVENT_LABEL[t] ?? t.replace('Event', '')
export function typeCounts(events: Ev[]) {
  const m = new Map<string, number>()
  events.forEach((e) => m.set(labelOf(e.type), (m.get(labelOf(e.type)) ?? 0) + 1))
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }))
}

export function languages(repos: Repo[]) {
  const m = new Map<string, number>()
  repos.filter((r) => !r.fork && r.language).forEach((r) => m.set(r.language!, (m.get(r.language!) ?? 0) + 1))
  const total = [...m.values()].reduce((a, b) => a + b, 0) || 1
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count, pct: Math.round((count / total) * 100) }))
}

export type Health = { repo: Repo; score: number; issues: string[] }
export function health(repos: Repo[]): Health[] {
  const now = Date.now()
  return repos.filter((r) => !r.fork && !r.archived).map((repo) => {
    const issues: string[] = []
    let score = 100
    if (!repo.description) { issues.push('No description'); score -= 25 }
    if (!repo.topics.length) { issues.push('No topics'); score -= 15 }
    if (!repo.homepage && !repo.has_pages) { issues.push('No live demo link'); score -= 20 }
    if (!repo.license) { issues.push('No license'); score -= 15 }
    if (now - +new Date(repo.pushed_at) > 180 * DAY) { issues.push('Not updated in 6 months'); score -= 25 }
    return { repo, score: Math.max(0, score), issues }
  })
}

export type Warn = { repo: Repo; reasons: string[] }
/** Plain reasons a visitor would notice. No score: each entry says what is wrong in words. */
export function warnings(repos: Repo[]): Warn[] {
  const now = Date.now()
  return repos.filter((r) => !r.fork && !r.archived).map((repo) => {
    const reasons: string[] = []
    const days = (now - +new Date(repo.pushed_at)) / DAY
    if (!repo.description) reasons.push('No description')
    if (!repo.license) reasons.push('No license')
    if (days > 365) reasons.push('Not pushed in over a year')
    else if (repo.stargazers_count === 0 && days < 30) reasons.push('No stars yet, pushed recently')
    return { repo, reasons }
  }).filter((w) => w.reasons.length > 0)
}

export const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n))
export const ago = (iso: string) => {
  const s = (Date.now() - +new Date(iso)) / 1000
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m ago`
  if (s < 86400) return `${Math.round(s / 3600)}h ago`
  if (s < 86400 * 60) return `${Math.round(s / 86400)}d ago`
  return `${Math.round(s / (86400 * 30))}mo ago`
}
export const longDate = (s: string) => parse(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
export const shortDate = (s: string) => parse(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

export const LANG_COLORS: Record<string, string> = { JavaScript: '#f1e05a', TypeScript: '#3178c6', HTML: '#e34c26', CSS: '#7c5cff', Python: '#3572a5', Java: '#b07219', 'C#': '#178600', Go: '#00add8', Rust: '#dea584', Shell: '#89e051', PHP: '#4f5d95', Vue: '#41b883', Svelte: '#ff3e00', 'C++': '#f34b7d', C: '#888888', Ruby: '#701516', Swift: '#f05138', Kotlin: '#a97bff', SCSS: '#c6538c', Dart: '#00b4ab' }
export const langColor = (n: string) => LANG_COLORS[n] ?? '#94a3b8'
