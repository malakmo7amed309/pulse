import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { PageHeader } from '../components/layout/PageHeader'
import { FilterBar } from '../components/layout/FilterBar'
import { Card } from '../components/ui/Card'
import { Kpi } from '../components/ui/Kpi'
import { EmptyState } from '../components/ui/StateViews'
import { useChartColors } from '../components/charts/theme'
import { useProfile } from '../context/ProfileContext'
import { useFilters } from '../hooks/useFilters'
import { active, eventsIn, health, hourCounts, series, streaks, weekdayCounts } from '../lib/metrics'

export default function Insights() {
  const p = useProfile()
  const f = useFilters()
  const c = useChartColors()
  const cur = series(p, f.range)
  const st = streaks(cur)
  const evs = eventsIn(p.events, f.range)
  const wd = weekdayCounts(evs), hr = hourCounts(evs)
  const bestDay = [...wd].sort((a, b) => b.count - a.count)[0], bestHr = [...hr].sort((a, b) => b.count - a.count)[0]
  const hl = health(p.repos).sort((a, b) => a.score - b.score)
  const avg = hl.length ? Math.round(hl.reduce((a, h) => a + h.score, 0) / hl.length) : 0
  const miss = (s: string) => hl.filter((h) => h.issues.includes(s)).length
  const needs = hl.filter((h) => h.score < 80).slice(0, 8)
  const tip = { contentStyle: { background: c.tooltipBg, border: `1px solid ${c.tooltipBorder}`, borderRadius: 12, color: c.text }, labelStyle: { color: c.text, fontWeight: 600 } }
  const scoreTone = avg >= 80 ? 'text-emerald-600 dark:text-emerald-400' : avg >= 55 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'
  return (
    <>
      <PageHeader title="Insights" subtitle="Streaks, your busiest times, and what a visitor sees first in your repositories." />
      <FilterBar showLang={false} />
      <div className="grid gap-4 md:grid-cols-3">
        <Kpi label="Active days" value={String(active(cur))} note={`of ${f.days} days in this range`} />
        <Kpi label="Longest streak" value={`${st.best} days`} note={`current streak ${st.current} days`} />
        <Kpi label="Most active" value={evs.length ? `${bestDay.name}, ${bestHr.name}:00` : 'No data'} note="from public events, your local time" />
      </div>
      {evs.length > 0 ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {[['Busiest weekdays', wd, bestDay.name, 'Weekday'], ['Hours of the day', hr, bestHr.name, 'Hour']].map(([title, data, best, name]) => (
            <Card key={title as string} title={title as string} subtitle="Public events in this range">
              <div role="img" aria-label={title as string} style={{ height: 220 }}>
                <ResponsiveContainer width="100%" height="100%"><BarChart data={data as { name: string; count: number }[]}>
                  <CartesianGrid stroke={c.grid} vertical={false} /><XAxis dataKey="name" stroke={c.axis} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} interval={title === 'Hours of the day' ? 2 : 0} /><YAxis stroke={c.axis} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} width={28} allowDecimals={false} />
                  <Tooltip {...tip} cursor={{ fill: c.grid }} />
                  <Bar dataKey="count" name={`${name} events`} radius={[4, 4, 0, 0]} isAnimationActive={false}>{(data as { name: string }[]).map((x) => <Cell key={x.name} fill={x.name === best ? c.brand : c.muted} />)}</Bar>
                </BarChart></ResponsiveContainer>
              </div>
            </Card>))}
        </div>
      ) : <Card className="mt-6"><EmptyState title="No events in this range" text="Pick a longer range to see your busiest days and hours." /></Card>}

      <Card className="mt-6" title="Repository health" subtitle="Description, topics, demo link, license and freshness. Forks and archived repos are not counted."
        action={<div className="text-right"><p className={`text-3xl font-semibold tabular-nums ${scoreTone}`}>{avg}</p><p className="text-xs text-slate-500 dark:text-slate-400">average of {hl.length} repos</p></div>}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[['Missing description', miss('No description')], ['Missing topics', miss('No topics')], ['No demo link', miss('No live demo link')], ['No license', miss('No license')]].map(([a, b]) => (
            <div key={a as string} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800"><p className="text-2xl font-semibold tabular-nums">{b as number}</p><p className="text-xs text-slate-500 dark:text-slate-400">{a as string}</p></div>))}
        </div>
        {needs.length === 0 ? <p className="mt-4 text-sm text-emerald-700 dark:text-emerald-300">Every repository looks complete.</p> : (
          <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {needs.map((h) => <li key={h.repo.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm"><a className="font-medium text-brand-700 hover:underline dark:text-brand-100" href={h.repo.html_url} target="_blank" rel="noreferrer">{h.repo.name}</a><span className="text-slate-500 dark:text-slate-400">{h.issues.join(', ')}</span><span className="ml-auto font-semibold tabular-nums">{h.score}</span></li>)}
          </ul>)}
      </Card>
    </>
  )
}
