import { useFilters } from '../../hooks/useFilters'
import { languages, longDate } from '../../lib/metrics'
import { useProfile } from '../../context/ProfileContext'

const field = 'rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'

export function FilterBar({ showLang = true }: { showLang?: boolean }) {
  const f = useFilters()
  const p = useProfile()
  const langs = languages(p.repos)
  return (
    <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Date range" className="inline-flex flex-wrap rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {f.presets.map((x) => (
            <button key={x.id} onClick={() => f.setPreset(x.id)} aria-pressed={f.preset === x.id}
              className={`rounded-md px-3 py-1 text-sm font-medium transition-colors ${f.preset === x.id ? 'bg-white text-brand-700 shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'}`}>
              {x.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
          <label className="sr-only" htmlFor="from">From</label>
          <input id="from" type="date" className={field} value={f.range.from} min={f.start} max={f.range.to} onChange={(e) => e.target.value && f.setCustom(e.target.value, f.range.to)} />
          <span aria-hidden="true">to</span>
          <label className="sr-only" htmlFor="to">To</label>
          <input id="to" type="date" className={field} value={f.range.to} min={f.range.from} max={f.end} onChange={(e) => e.target.value && f.setCustom(f.range.from, e.target.value)} />
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 lg:justify-end">
        <p className="text-xs text-slate-500 dark:text-slate-400">{longDate(f.range.from)} - {longDate(f.range.to)}</p>
        {showLang && (
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            Language
            <select className={field} value={f.lang} onChange={(e) => f.setLang(e.target.value)}>
              <option value="">All</option>
              {langs.map((l) => <option key={l.name} value={l.name}>{l.name}</option>)}
            </select>
          </label>
        )}
      </div>
    </div>
  )
}
