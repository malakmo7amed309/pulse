import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { PageHeader } from '../components/layout/PageHeader'
import { FilterBar } from '../components/layout/FilterBar'
import { Card } from '../components/ui/Card'
import { Kpi } from '../components/ui/Kpi'
import { EmptyState } from '../components/ui/StateViews'
import { useChartColors } from '../components/charts/theme'
import { useProfile } from '../context/ProfileContext'
import { useFilters } from '../hooks/useFilters'
import { active, ago, eventsIn, hourCounts, series, streaks, warnings, weekdayCounts } from '../lib/metrics'
import { getToken, hasReadme } from '../lib/api'
import type { Repo } from '../lib/types'

export default function Insights() {
  const p = useProfile()
  const f = useFilters()
  const c = useChartColors()
  const cur = series(p, f.range)
  const st = streaks(cur)
  const evs = eventsIn(p.events, f.range)
  const wd = weekdayCounts(evs), hr = hourCounts(evs)
  const bestDay = [...wd].sort((a, b) => b.count - a.count)[0], bestHr = [...hr].sort((a, b) => b.count - a.count)[0]
  const tip = { contentStyle: { background: c.tooltipBg, border: `1px solid ${c.tooltipBorder}`, borderRadius: 12, color: c.text }, labelStyle: { color: c.text, fontWeight: 600 } }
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

      <WorthFixing repos={p.repos} />
    </>
  )
}

/** A short, capped list with plain reasons. No score, and no request per repository beyond the six shown. */
function WorthFixing({ repos }: { repos: Repo[] }) {
  const all = useMemo(() => warnings(repos), [repos])
  const counted = useMemo(() => repos.filter((r) => !r.fork && !r.archived).length, [repos])
  const weight = (reasons: string[]) => reasons.reduce((n, r) => n + (r === 'No description' ? 3 : r === 'No README' ? 3 : r === 'No license' ? 2 : r === 'Not pushed in over a year' ? 3 : 1), 0)
  const top = useMemo(
    () => [...all].sort((a, b) => weight(b.reasons) - weight(a.reasons) || +new Date(b.repo.pushed_at) - +new Date(a.repo.pushed_at)).slice(0, 6),
    [all],
  )
  const names = top.map((w) => w.repo.full_name)
  const [readme, setReadme] = useState<Record<string, boolean>>({})
  const [checking, setChecking] = useState(false)
  const check = async () => {
    setChecking(true)
    await Promise.all(names.map(async (full) => {
      const ok = await hasReadme(full, getToken()).catch(() => true)
      setReadme((m) => (m[full] === ok ? m : { ...m, [full]: ok }))
    }))
    setChecking(false)
  }
  const rows = top.map((w) => ({ ...w, reasons: readme[w.repo.full_name] === false ? [...w.reasons, 'No README'] : w.reasons }))
  return (
    <Card className="mt-6" title="Worth fixing" subtitle="What a visitor notices first, said in words. Forks and archived repositories are not counted."
      action={<div className="text-right"><p className="text-3xl font-semibold tabular-nums">{all.length}</p><p className="text-xs text-slate-500 dark:text-slate-400">of {counted} repositories</p></div>}>
      {all.length === 0 ? <p className="text-sm text-emerald-700 dark:text-emerald-300">Nothing to fix on this account.</p> : (
        <>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {rows.map((w) => (
              <li key={w.repo.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2.5 text-sm">
                <a className="font-medium text-brand-700 hover:underline dark:text-brand-100" href={w.repo.html_url} target="_blank" rel="noreferrer">{w.repo.name}</a>
                <span className="text-slate-500 dark:text-slate-400">{w.reasons.join(' · ')}</span>
                <span className="ml-auto text-xs text-slate-500 dark:text-slate-400">{ago(w.repo.pushed_at)}</span>
              </li>))}
          </ul>
          {all.length > rows.length && <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">and {all.length - rows.length} more with at least one warning. Showing the {rows.length} with the most.</p>}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
            <button onClick={check} disabled={checking} className="rounded-lg border border-slate-300 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">{checking ? 'Checking...' : `Check these ${rows.length} for READMEs`}</button>
            <span>{Object.keys(readme).length ? 'Checked just now, one request each.' : 'GitHub does not say whether a repo has a README, so this costs one request each and only runs when you ask.'}</span>
          </div>
        </>
      )}
    </Card>
  )
}
