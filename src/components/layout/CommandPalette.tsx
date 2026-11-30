import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTheme } from '../../context/ThemeContext'
import { useProfileState } from '../../context/ProfileContext'
import { SearchIcon } from '../ui/icons'

type Item = { id: string; label: string; hint: string; run: () => void }
const USER = /^@?[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNavigate()
  const { search } = useLocation()
  const { toggle, theme } = useTheme()
  const { login, profile } = useProfileState()
  const [text, setText] = useState('')
  const [index, setIndex] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { if (open) { setText(''); setIndex(0); setTimeout(() => input.current?.focus(), 0) } }, [open])
  useEffect(() => {
    if (!open) return
    const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f)
  }, [open, onClose])

  const items = useMemo<Item[]>(() => {
    const base = `/u/${login}`
    const go = (p: string) => () => nav({ pathname: p, search })
    const pages: Item[] = [
      { id: 'o', label: 'Go to Overview', hint: 'Page', run: go(base) }, { id: 'r', label: 'Go to Repositories', hint: 'Page', run: go(base + '/repos') },
      { id: 'a', label: 'Go to Activity', hint: 'Page', run: go(base + '/activity') }, { id: 'i', label: 'Go to Insights', hint: 'Page', run: go(base + '/insights') },
      { id: 'c', label: 'Go to Share card', hint: 'Page', run: go(base + '/card') }, { id: 's', label: 'Go to Settings', hint: 'Page', run: go(base + '/settings') },
      { id: 't', label: theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode', hint: 'Action', run: toggle },
    ]
    const q = text.trim().toLowerCase()
    if (!q) return pages
    const out = pages.filter((x) => x.label.toLowerCase().includes(q))
    const repos = (profile?.repos ?? []).filter((r) => r.name.toLowerCase().includes(q)).slice(0, 5).map<Item>((r) => ({ id: 'rp' + r.id, label: r.name, hint: 'Repository', run: () => nav({ pathname: base + '/repos', search: `?q=${encodeURIComponent(r.name)}` }) }))
    const out2 = [...out, ...repos]
    if (USER.test(text.trim())) { const u = text.trim().replace(/^@/, ''); out2.push({ id: 'u', label: `Open GitHub user @${u}`, hint: 'User', run: () => nav(`/u/${u}`) }) }
    return out2
  }, [text, nav, search, theme, toggle, login, profile])

  if (!open) return null
  const choose = (i: Item) => { onClose(); i.run() }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIndex((i) => Math.min(i + 1, items.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIndex((i) => Math.max(i - 1, 0)) }
    else if (e.key === 'Enter' && items[index]) choose(items[index])
  }
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 p-4 pt-[12vh]" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Search" onMouseDown={(e) => e.stopPropagation()} onKeyDown={onKey} className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 dark:border-slate-800">
          <SearchIcon width={18} height={18} className="text-slate-400" />
          <input ref={input} value={text} onChange={(e) => { setText(e.target.value); setIndex(0) }} aria-label="Search pages, repositories or type a GitHub username" placeholder="Search pages, repos, or type a GitHub username" className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-slate-400" />
          <kbd className="rounded border border-slate-300 px-1.5 text-[10px] text-slate-500 dark:border-slate-600">Esc</kbd>
        </div>
        <ul role="listbox" className="max-h-80 overflow-y-auto p-2">
          {items.length === 0 && <li className="px-3 py-6 text-center text-sm text-slate-500">Nothing found for "{text}"</li>}
          {items.map((it, i) => (
            <li key={it.id} role="option" aria-selected={i === index}>
              <button onMouseEnter={() => setIndex(i)} onClick={() => choose(it)} className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${i === index ? 'bg-brand-50 text-brand-700 dark:bg-brand-600/20 dark:text-brand-100' : ''}`}>
                <span>{it.label}</span><span className="text-xs text-slate-400">{it.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
