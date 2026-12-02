import { useEffect, useMemo, useRef, useState } from 'react'
import { PageHeader } from '../components/layout/PageHeader'
import { Card as Panel } from '../components/ui/Card'
import { DownloadIcon, ImageIcon, PrintIcon } from '../components/ui/icons'
import { useProfile } from '../context/ProfileContext'
import { addDays, ago, dataEnd, fmt, languages, series, streaks, sum, active } from '../lib/metrics'
import { level } from '../components/Heat'
import { FONT, backdrop, footer, head, heat, langs as drawLangs, rr, tiles, type DrawData, type Palette, THEMES } from '../lib/carddraw'
import { langColor } from '../lib/metrics'
import { DEMO_LOGIN } from '../lib/api'

const W = 1588, H = 2246 // A4 at 192 dpi

function drawReport(c: CanvasRenderingContext2D, T: Palette, d: DrawData, extra: { date: string; window: string; saved: boolean; demo: boolean; top: { name: string; stars: number; lang: string | null }[] }) {
  backdrop(c, T, W, H)
  const pad = 120, inner = W - pad * 2
  head(c, T, d, W, 150, 62, pad)
  if (extra.saved) {
    c.fillStyle = 'rgba(180,83,9,0.12)'; rr(c, W - pad - 210, pad + 62, 210, 40, 10); c.fill()
    c.fillStyle = '#b45309'; c.font = `700 18px ${FONT}`; c.textAlign = 'center'; c.fillText(extra.demo ? 'DEMO PROFILE' : 'SAVED SNAPSHOT', W - pad - 105, pad + 88); c.textAlign = 'left'
  }
  c.fillStyle = T.muted; c.font = `500 26px ${FONT}`
  c.fillText(`Profile report, ${extra.date}`, pad, pad + 210)
  c.fillText(extra.window, pad, pad + 250)
  tiles(c, T, d.stats, pad, 480, inner, 190, 2)
  drawLangs(c, T, d.langs, pad, 900, inner, 1.5)
  heat(c, T, d, pad, 1080, inner, 300, 1.5, level)
  if (extra.top.length) {
    c.fillStyle = T.muted; c.font = `600 24px ${FONT}`; c.fillText('TOP REPOSITORIES', pad, 1520)
    extra.top.forEach((r, i) => {
      const y = 1560 + i * 96
      c.fillStyle = T.panel; rr(c, pad, y, inner, 78, 14); c.fill()
      c.fillStyle = T.text; c.font = `600 30px ${FONT}`; c.fillText(r.name.slice(0, 34), pad + 28, y + 50)
      c.fillStyle = T.muted; c.font = `500 24px ${FONT}`; c.textAlign = 'right'
      c.fillText(`${r.lang ?? 'No language'} · ${r.stars} stars`, pad + inner - 28, y + 50); c.textAlign = 'left'
    })
  }
  c.fillStyle = T.muted; c.font = `500 20px ${FONT}`
  c.fillText('Public data from the GitHub API, read in the browser. Stars count the repositories loaded.', pad, H - 110)
  c.fillText(`github.com/${d.login}`, pad, H - 70)
  footer(c, T, 'Pulse for GitHub', W, H - 70, pad)
}

export default function ReportPage() {
  const p = useProfile()
  const ref = useRef<HTMLCanvasElement>(null)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const theme: keyof typeof THEMES = 'light' // the sheet is paper: it stays white so it prints and sits next to a CV

  useEffect(() => {
    setImg(null)
    const i = new Image(); i.crossOrigin = 'anonymous'
    i.onload = () => setImg(i); i.onerror = () => setImg(null)
    i.src = p.user.avatar_url + (p.user.avatar_url.includes('?') ? '&' : '?') + 's=200'
  }, [p.user.avatar_url])

  const end = dataEnd(p); const cal = !!p.calendar
  const days = useMemo(() => series(p, { from: addDays(end, cal ? -181 : -89), to: end }), [p, cal, end])
  const st = streaks(days)
  const total = sum(days)
  const stars = p.repos.reduce((a, r) => a + r.stargazers_count, 0)
  const langList = languages(p.repos)
  const top = [...p.repos].filter((r) => !r.fork).sort((a, b) => b.stargazers_count - a.stargazers_count || +new Date(b.pushed_at) - +new Date(a.pushed_at)).slice(0, 5)
  const maxDay = Math.max(1, ...days.map((d) => d.count))
  const date = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
  const demo = p.source === 'sample' && p.user.login.toLowerCase() === DEMO_LOGIN
  const badge = demo ? 'DEMO PROFILE, SAVED SNAPSHOT' : 'SAVED SNAPSHOT, NOT LIVE'
  const windowText = `${cal ? 'Last 6 months of contributions' : 'Last 90 days of public events'}: ${days[0].date} to ${days[days.length - 1].date}`

  const data: DrawData = {
    login: p.user.login,
    name: p.user.name ?? p.user.login,
    avatar: img,
    stats: [[fmt(p.user.public_repos), 'Repositories'], [fmt(stars), 'Stars'], [fmt(p.user.followers), 'Followers'], [`${st.best}d`, 'Longest streak']],
    langs: langList.slice(0, 5),
    days,
    heatLabel: cal ? 'CONTRIBUTIONS' : 'PUBLIC EVENTS',
    total,
    noun: cal ? 'contributions' : 'public events',
    top: top.map((r) => ({ name: r.name, stars: r.stargazers_count })),
  }

  useEffect(() => {
    const cv = ref.current; if (!cv) return
    const c = cv.getContext('2d')!
    drawReport(c, THEMES[theme], data, { date, window: windowText, saved: p.source === 'sample', demo, top: top.map((r) => ({ name: r.name, stars: r.stargazers_count, lang: r.language })) })
  }, [p, img, date, windowText, theme])

  const download = () => ref.current?.toBlob((b) => {
    if (!b) return
    const a = document.createElement('a'); a.href = URL.createObjectURL(b)
    a.download = `pulse-report-${p.user.login}-a4.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }, 'image/png')

  const cell = 12
  const pad = new Date(days[0].date + 'T00:00:00').getDay()
  const cells: ({ date: string; count: number } | null)[] = [...Array(pad).fill(null), ...days]
  const weeks: ({ date: string; count: number } | null)[][] = []
  cells.forEach((q, i) => { const w = Math.floor(i / 7); (weeks[w] ??= []).push(q) })

  return (
    <>
      <div className="no-print">
        <PageHeader title="Summary report" subtitle="One A4 page: profile, key numbers, languages, activity and top repositories. Download it as an image, or print it to PDF." action={
          <div className="flex flex-wrap gap-2">
            <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"><PrintIcon width={16} height={16} />Print / Save as PDF</button>
            <button onClick={download} className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"><DownloadIcon width={16} height={16} />Download PNG</button>
          </div>} />
        <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">The PDF comes from your browser's print dialog at A4 with 12 mm margins, so the text stays sharp and selectable. The PNG is a drawn image at {W} x {H} (A4 at 192 dpi). The sheet stays white in both themes because it is meant to print.</p>
      </div>

      <Panel className="report-sheet !bg-white !p-0 print:!border-0 print:!shadow-none">
        <div className="mx-auto max-w-[700px] bg-white px-8 py-8 text-slate-900 sm:px-10 sm:py-10 print:max-w-none print:px-0 print:py-0">
          <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-center gap-4">
              <img src={p.user.avatar_url} alt="" width={64} height={64} className="h-16 w-16 rounded-full" />
              <div className="min-w-0">
                <h1 className="text-2xl font-semibold tracking-tight">{p.user.name ?? p.user.login}</h1>
                <p className="text-sm text-slate-500">@{p.user.login} · github.com/{p.user.login}</p>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-sm font-semibold text-brand-700">Pulse for GitHub</p>
              <p className="text-xs text-slate-500">Profile report, {date}</p>
              {p.source === 'sample' && <p className="mt-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">{badge}</p>}
            </div>
          </header>

          <p className="mt-6 border-t border-slate-200 pt-4 text-sm text-slate-600">{windowText}. Public data from the GitHub API, read in the browser.</p>

          <section className="mt-5 grid grid-cols-2 gap-3">
            {data.stats.map(([v, l]) => (
              <div key={l} className="rounded-xl bg-brand-50 px-5 py-3">
                <p className="text-3xl font-semibold tabular-nums">{v}</p>
                <p className="text-xs text-slate-500">{l}</p>
              </div>
            ))}
          </section>

          <section className="mt-6">
            <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Top languages</h2>
            {langList.length === 0 ? <p className="mt-2 text-sm text-slate-500">No language detected yet.</p> : (
              <>
                <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full">
                  {langList.slice(0, 5).map((l) => <span key={l.name} style={{ width: `${l.pct}%`, background: langColor(l.name) }} className="h-full" />)}
                </div>
                <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  {langList.slice(0, 5).map((l) => <li key={l.name} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: langColor(l.name) }} />{l.name} <span className="text-slate-500">{l.pct}%</span></li>)}
                </ul>
              </>
            )}
          </section>

          <section className="mt-6">
            <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{cal ? 'Contributions' : 'Public events'} per day</h2>
            <div className="mt-3 flex gap-1">
              {weeks.map((wk, i) => (
                <div key={i} className="flex flex-col gap-1">
                  {Array.from({ length: 7 }, (_, r) => {
                    const q = wk[r]
                    const l = q ? level(q.count, maxDay) : -1
                    return <span key={r} style={{ width: cell, height: cell, background: l < 0 ? 'transparent' : ['#e2e8f0', '#c7d2fe', '#a5b4fc', '#6366f1', '#4338ca'][l] }} className="rounded-[3px]" />
                  })}
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-500">{total} {cal ? 'contributions' : 'public events'} across {active(days)} active days. Longest streak {st.best} days, current {st.current}.</p>
          </section>

          <section className="mt-6">
            <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Top repositories</h2>
            {top.length === 0 ? <p className="mt-2 text-sm text-slate-500">No original repositories yet.</p> : (
              <ul className="mt-2 divide-y divide-slate-100">
                {top.map((r) => (
                  <li key={r.id} className="grid grid-cols-1 gap-y-0.5 py-1.5 text-sm sm:flex sm:items-baseline sm:gap-3">
                    <span className="truncate font-medium sm:shrink-0 sm:whitespace-nowrap">{r.name}</span>
                    <span className="text-xs text-slate-500 sm:order-3 sm:ml-auto sm:shrink-0 sm:whitespace-nowrap">{r.language ?? 'No language'} · {r.stargazers_count} stars · {ago(r.pushed_at)}</span>
                    <span className="truncate text-xs text-slate-500 sm:order-2 sm:min-w-0 sm:flex-1">{r.description ?? 'No description'}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <footer className="mt-5 border-t border-slate-200 pt-3 text-xs text-slate-500">
            Generated by Pulse for GitHub on {date}. Stars count the repositories loaded (up to 300). {p.source === 'sample' ? 'This is a saved snapshot, not live data.' : 'Read live from api.github.com when this page opened.'}
          </footer>
        </div>
      </Panel>

      <canvas ref={ref} width={W} height={H} className="sr-only" aria-hidden="true" />
      <p className="no-print mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400"><ImageIcon width={14} height={14} />PNG {W} x {H}, ready for print at A4.</p>
    </>
  )
}
