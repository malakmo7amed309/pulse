import { useMemo } from 'react'
import { Area, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { PageHeader } from '../components/layout/PageHeader'
import { FilterBar } from '../components/layout/FilterBar'
import { Card } from '../components/ui/Card'
import { Kpi, pct } from '../components/ui/Kpi'
import { EmptyState } from '../components/ui/StateViews'
import { ExternalIcon, ForkIcon, StarIcon } from '../components/ui/icons'
import { useChartColors } from '../components/charts/theme'
import { useProfile } from '../context/ProfileContext'
import { useFilters } from '../hooks/useFilters'
import { active, ago, eventsIn, fmt, langColor, languages, series, shortDate, streaks, sum, typeCounts } from '../lib/metrics'
import { Heat } from '../components/Heat'

export default function Overview() {
  const p = useProfile()
  const f = useFilters()
  const c = useChartColors()
  const cur = useMemo(() => series(p, f.range), [p, f.range])
  const prev = useMemo(() => (f.prev ? series(p, f.prev) : null), [p, f.prev])
  const evs = useMemo(() => eventsIn(p.events, f.range), [p.events, f.range])
  const repos = useMemo(() => p.repos.filter((r) => !r.fork && (!f.lang || r.language === f.lang)), [p.repos, f.lang])
  const stars = repos.reduce((a, r) => a + r.stargazers_count, 0)
  const total = sum(cur), pTotal = prev ? sum(prev) : null
  const act = active(cur), pAct = prev ? active(prev) : null
  const st = streaks(cur)
  const noun = p.calendar ? 'contributions' : 'public events'
  const chart = cur.map((d, i) => ({ label: shortDate(d.date), count: d.count, previous: prev?.[i]?.count }))
  const langs = languages(p.repos).slice(0, 6)
  const types = typeCounts(evs).slice(0, 6)
  const pushedIn = p.repos.filter((r) => !r.fork && r.pushed_at.slice(0, 10) >= f.range.from && r.pushed_at.slice(0, 10) <= f.range.to && (!f.lang || r.language === f.lang)).length
  const top = [...repos].sort((a, b) => b.stargazers_count - a.stargazers_count || +new Date(b.pushed_at) - +new Date(a.pushed_at)).slice(0, 5)
  const tip = { contentStyle: { background: c.tooltipBg, border: `1px solid ${c.tooltipBorder}`, borderRadius: 12, color: c.text }, labelStyle: { color: c.text, fontWeight: 600 } }

  return (
    <>
      <PageHeader title="Overview" subtitle={p.calendar ? 'Your contribution calendar and repositories, from GitHub.' : 'Public activity and repositories, from GitHub. Connect a token in Settings for the full contribution calendar.'} />
      <FilterBar />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={p.calendar ? 'Contributions' : 'Public events'} value={fmt(total)} delta={pTotal === null ? null : pct(total, pTotal)} note={pTotal === null ? `in ${f.days} days` : `vs previous period (${fmt(pTotal)})`} />
        <Kpi label="Active days" value={String(act)} delta={pAct === null ? null : pct(act, pAct)} note={pAct === null ? `of ${f.days} days, best streak ${st.best}` : `vs previous period (${pAct})`} />
        <Kpi label="Repos pushed to" value={String(pushedIn)} note={`of ${repos.length} ${f.lang || 'public'} repos (latest push)`} />
        <Kpi label="Stars earned" value={fmt(stars)} note={p.repos.length < p.user.public_repos ? `across ${p.repos.length} loaded repos` : `${fmt(p.user.followers)} followers`} />
      </div>

      <Card className="mt-6" title={`Daily ${noun}`} subtitle={prev ? 'This period against the period right before it' : 'There is no earlier data to compare with for this range'}>
        {total === 0 ? <EmptyState title="No activity in this range" text="Pick a longer range, or look at a different user." /> : (
          <div role="img" aria-label={`Daily ${noun} chart`} style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chart} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs><linearGradient id="gh" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={c.brand} stopOpacity={0.35} /><stop offset="100%" stopColor={c.brand} stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke={c.grid} vertical={false} />
                <XAxis dataKey="label" stroke={c.axis} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} minTickGap={24} />
                <YAxis stroke={c.axis} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} width={36} allowDecimals={false} />
                <Tooltip {...tip} />
                {prev && <Legend iconType="plainline" wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />}
                <Area isAnimationActive={false} type="monotone" dataKey="count" name="This period" stroke={c.brand} strokeWidth={2} fill="url(#gh)" />
                {prev && <Line isAnimationActive={false} type="monotone" dataKey="previous" name="Previous period" stroke={c.muted} strokeWidth={1.5} strokeDasharray="5 4" dot={false} />}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Languages" subtitle="Share of original (non-fork) repositories by main language">
          {langs.length === 0 ? <EmptyState title="No language data" text="GitHub has not detected a language for these repositories." /> : (
            <div className="flex flex-col items-center gap-4 sm:flex-row">
              <div role="img" aria-label="Languages donut" className="h-48 w-48 shrink-0">
                <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={langs} dataKey="count" nameKey="name" innerRadius={52} outerRadius={84} paddingAngle={2} stroke="none" isAnimationActive={false}>{langs.map((l) => <Cell key={l.name} fill={langColor(l.name)} />)}</Pie><Tooltip {...tip} /></PieChart></ResponsiveContainer>
              </div>
              <ul className="w-full space-y-2 text-sm">
                {langs.map((l) => (<li key={l.name} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: langColor(l.name) }} />{l.name}<span className="ml-auto tabular-nums text-slate-500 dark:text-slate-400">{l.count} repos ({l.pct}%)</span></li>))}
              </ul>
            </div>
          )}
        </Card>
        <Card title="What happened" subtitle={`Public events by type in this range (${evs.length})`}>
          {types.length === 0 ? <EmptyState title="No events in this range" text="Pushes, pull requests and reviews show up here." /> : (
            <div role="img" aria-label="Events by type" style={{ height: 210 }}>
              <ResponsiveContainer width="100%" height="100%"><BarChart data={types} layout="vertical" margin={{ left: 8, right: 16 }}>
                <CartesianGrid stroke={c.grid} horizontal={false} /><XAxis type="number" stroke={c.axis} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} /><YAxis type="category" dataKey="name" stroke={c.axis} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={96} />
                <Tooltip {...tip} cursor={{ fill: c.grid }} /><Bar dataKey="count" name="Events" radius={[0, 6, 6, 0]} isAnimationActive={false}>{types.map((t, i) => <Cell key={t.name} fill={c.channel[i % c.channel.length]} />)}</Bar>
              </BarChart></ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card title="Activity heatmap" subtitle={p.calendar ? 'Contributions per day in the selected range' : 'Public events per day in the selected range'}><Heat days={cur} /></Card>
        <Card title="Top repositories" subtitle="By stars, then by latest push">
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {top.map((r) => (
              <li key={r.id} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <a href={r.html_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline dark:text-brand-100">{r.name}<ExternalIcon width={12} height={12} /></a>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">{r.description ?? 'No description'}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1"><StarIcon width={12} height={12} />{r.stargazers_count}</span>
                  <span className="hidden items-center gap-1 sm:inline-flex"><ForkIcon width={12} height={12} />{r.forks_count}</span>
                  <span>{ago(r.pushed_at)}</span>
                </div>
              </li>
            ))}
            {top.length === 0 && <li className="py-6 text-center text-sm text-slate-500">No repositories for this filter.</li>}
          </ul>
        </Card>
      </div>
    </>
  )
}
