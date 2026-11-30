import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useProfile } from '../context/ProfileContext'
import { addDays, dataEnd, dataStart, dayDiff, parse, prevRange, type Range } from '../lib/metrics'

export type Preset = '7d' | '30d' | '90d' | '1y' | 'all' | 'custom'

export function useFilters() {
  const p = useProfile()
  const [sp, setSp] = useSearchParams()
  const end = dataEnd(p), start = dataStart(p)
  const hasYear = !!p.calendar
  const presets: { id: Preset; label: string }[] = [
    { id: '7d', label: '7 days' }, { id: '30d', label: '30 days' }, { id: '90d', label: '90 days' },
    ...(hasYear ? [{ id: '1y' as Preset, label: '1 year' }] : []),
    { id: 'all', label: 'All data' },
  ]
  const from = sp.get('from'), to = sp.get('to')
  const valid = (s: string | null) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(+parse(s))
  const custom = valid(from) && valid(to) && from! <= to!
  const raw = (sp.get('range') ?? '30d') as Preset
  const preset: Preset = custom ? 'custom' : presets.some((x) => x.id === raw) ? raw : '30d'

  const range: Range = useMemo(() => {
    if (preset === 'custom') return { from: from! < start ? start : from!, to: to! > end ? end : to! }
    if (preset === 'all') return { from: start, to: end }
    const n = preset === '7d' ? 7 : preset === '30d' ? 30 : preset === '90d' ? 90 : 365
    const f = addDays(end, -(n - 1))
    return { from: f < start ? start : f, to: end }
  }, [preset, from, to, start, end])

  const prev = useMemo(() => {
    if (preset === 'all') return null
    const r = prevRange(range)
    return r.from >= start ? r : null
  }, [range, preset, start])

  const lang = sp.get('lang') ?? ''
  const set = useCallback((patch: Record<string, string | null>) => {
    setSp((old) => { const n = new URLSearchParams(old); Object.entries(patch).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k))); return n }, { replace: true })
  }, [setSp])

  return {
    range, prev, preset, presets, lang, start, end, days: dayDiff(range.from, range.to) + 1,
    setPreset: (id: Preset) => set({ range: id, from: null, to: null }),
    setCustom: (f: string, t: string) => set({ from: f, to: t, range: null }),
    setLang: (l: string) => set({ lang: l || null }),
  }
}
