import type { Day } from '../lib/types'
import { parse } from '../lib/metrics'

export const level = (n: number, max: number) => (n <= 0 ? 0 : n / max > 0.75 ? 4 : n / max > 0.5 ? 3 : n / max > 0.25 ? 2 : 1)
const CELL = ['bg-slate-100 dark:bg-slate-800', 'bg-indigo-200 dark:bg-indigo-900', 'bg-indigo-300 dark:bg-indigo-700', 'bg-indigo-500 dark:bg-indigo-500', 'bg-indigo-700 dark:bg-indigo-300']

export function Heat({ days }: { days: Day[] }) {
  if (!days.length) return null
  const max = Math.max(1, ...days.map((d) => d.count))
  const pad = parse(days[0].date).getDay()
  const cells: (Day | null)[] = [...Array(pad).fill(null), ...days]
  const weeks: (Day | null)[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return (
    <div className="overflow-x-auto pb-1">
      <div className="flex gap-[3px]" role="img" aria-label="Activity heatmap, one square per day">
        {weeks.map((w, wi) => (
          <div key={wi} className="flex flex-col gap-[3px]">
            {w.map((d, di) => d ? <div key={di} title={`${d.count} on ${d.date}`} className={`h-3.5 w-3.5 rounded-[3px] ${CELL[level(d.count, max)]}`} /> : <div key={di} className="h-3.5 w-3.5" />)}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-xs text-slate-500 dark:text-slate-400">Less {CELL.map((c, i) => <span key={i} className={`h-3 w-3 rounded-[3px] ${c}`} />)} More</div>
    </div>
  )
}
