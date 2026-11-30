import { useMemo, useState } from 'react'
import { PageHeader } from '../components/layout/PageHeader'
import { FilterBar } from '../components/layout/FilterBar'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/StateViews'
import { useProfile } from '../context/ProfileContext'
import { useFilters } from '../hooks/useFilters'
import { eventsIn, labelOf } from '../lib/metrics'
import type { Ev } from '../lib/types'

const verb = (e: Ev) => {
  switch (e.type) {
    case 'PushEvent': return 'Pushed to'
    case 'CreateEvent': return `Created ${e.ref_type ?? 'something'} in`
    case 'PullRequestEvent': return `${e.action === 'closed' ? 'Closed' : 'Opened'} a pull request in`
    case 'PullRequestReviewEvent': case 'PullRequestReviewCommentEvent': return 'Reviewed a pull request in'
    case 'IssueCommentEvent': return 'Commented in'
    case 'IssuesEvent': return `${e.action === 'closed' ? 'Closed' : 'Opened'} an issue in`
    case 'WatchEvent': return 'Starred'
    case 'ForkEvent': return 'Forked'
    case 'ReleaseEvent': return 'Published a release in'
    case 'DeleteEvent': return 'Deleted a branch in'
    default: return labelOf(e.type) + ' in'
  }
}

export default function Activity() {
  const p = useProfile()
  const f = useFilters()
  const [type, setType] = useState('')
  const inRange = useMemo(() => eventsIn(p.events, f.range), [p.events, f.range])
  const labels = [...new Set(inRange.map((e) => labelOf(e.type)))]
  const list = inRange.filter((e) => !type || labelOf(e.type) === type)
  const groups = useMemo(() => {
    const m = new Map<string, Ev[]>()
    list.forEach((e) => { const k = new Date(e.created_at).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }); m.set(k, [...(m.get(k) ?? []), e]) })
    return [...m.entries()]
  }, [list])
  return (
    <>
      <PageHeader title="Activity" subtitle="Your public GitHub events, newest first. GitHub only shares the latest 300 events from about the last 90 days." />
      <FilterBar showLang={false} />
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Event type">
        {['', ...labels].map((l) => <button key={l || 'all'} onClick={() => setType(l)} aria-pressed={type === l} className={`rounded-full border px-3 py-1 text-sm ${type === l ? 'border-brand-600 bg-brand-50 text-brand-700 dark:bg-brand-600/20 dark:text-brand-100' : 'border-slate-300 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'}`}>{l || `All (${inRange.length})`}</button>)}
      </div>
      {list.length === 0 ? <Card><EmptyState title="No events in this range" text="Pick a longer range or another event type." /></Card> : (
        <div className="space-y-6">
          {groups.map(([day, evs]) => (
            <section key={day}>
              <h2 className="mb-2 text-sm font-semibold text-slate-500 dark:text-slate-400">{day}</h2>
              <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-sm dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                {evs.slice(0, 30).map((e) => (
                  <li key={e.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                    <span className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700 dark:bg-brand-600/20 dark:text-brand-100">{labelOf(e.type)}</span>
                    <div className="min-w-0 flex-1"><span className="text-slate-500 dark:text-slate-400">{verb(e)} </span><a className="font-medium hover:underline" href={`https://github.com/${e.repo}`} target="_blank" rel="noreferrer">{e.repo.split('/')[1] ?? e.repo}</a>{e.title && <div className="truncate text-xs text-slate-500 dark:text-slate-400">{e.title}</div>}</div>
                    <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">{new Date(e.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </li>))}
              </ul>
              {evs.length > 30 && <p className="mt-1 text-xs text-slate-500">and {evs.length - 30} more</p>}
            </section>))}
        </div>
      )}
    </>
  )
}
