import type { ReactNode } from 'react'
import { ArrowDownIcon, ArrowUpIcon } from './icons'

/** Same card as Pulse. The change badge only shows when the previous period is covered by real data. */
export function Kpi({ label, value, delta, note, icon }: { label: string; value: string; delta?: number | null; note?: string; icon?: ReactNode }) {
  const has = delta !== undefined && delta !== null
  const up = (delta ?? 0) >= 0
  const flat = has && Math.abs(delta!) < 0.05
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
        <p className="text-sm">{label}</p>{icon}
      </div>
      <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
      <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        {has && (
          <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium ${flat ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' : up ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300'}`}>
            {!flat && (up ? <ArrowUpIcon width={12} height={12} /> : <ArrowDownIcon width={12} height={12} />)}
            {(delta! > 0 ? '+' : '') + delta!.toFixed(1)}%
          </span>
        )}
        <span>{note}</span>
      </p>
    </div>
  )
}
export const pct = (cur: number, prev: number): number | null => (prev === 0 ? null : ((cur - prev) / prev) * 100)
