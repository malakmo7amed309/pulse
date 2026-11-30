import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '../components/layout/PageHeader'
import { Card } from '../components/ui/Card'
import { Pagination } from '../components/ui/Pagination'
import { EmptyState } from '../components/ui/StateViews'
import { ArrowDownIcon, ArrowUpIcon, CloseIcon, DownloadIcon, ExternalIcon, SearchIcon } from '../components/ui/icons'
import { useProfile } from '../context/ProfileContext'
import { ago, health, langColor, languages, type Health } from '../lib/metrics'

const PAGE = 10
const field = 'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900'
type Key = 'name' | 'stars' | 'pushed' | 'score'
const cell = (v: string | number) => { const s = String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }

export default function Repos() {
  const p = useProfile()
  const [sp, setSp] = useSearchParams()
  const q = sp.get('q') ?? '', lang = sp.get('lang') ?? ''
  const [text, setText] = useState(q)
  const [sort, setSort] = useState<Key>('pushed'); const [dir, setDir] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1); const [forks, setForks] = useState(false)
  const [sel, setSel] = useState<Health | null>(null)
  const all = useMemo(() => health(p.repos), [p.repos])
  const forkRepos = p.repos.filter((r) => r.fork).length
  const langs = languages(p.repos)
  useEffect(() => { const t = setTimeout(() => setSp((o) => { const n = new URLSearchParams(o); text ? n.set('q', text) : n.delete('q'); return n }, { replace: true }), 200); return () => clearTimeout(t) }, [text, setSp])
  useEffect(() => setPage(1), [q, lang, forks, sort, dir])
  useEffect(() => { if (!sel) return; const f = (e: KeyboardEvent) => e.key === 'Escape' && setSel(null); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f) }, [sel])

  const rows = useMemo(() => {
    const base = forks ? p.repos.map((r) => all.find((h) => h.repo.id === r.id) ?? { repo: r, score: 0, issues: ['Fork'] }) : all
    const f = base.filter((h) => (!lang || h.repo.language === lang) && (h.repo.name + ' ' + (h.repo.description ?? '') + ' ' + h.repo.topics.join(' ')).toLowerCase().includes(q.toLowerCase()))
    const m = dir === 'asc' ? 1 : -1
    return f.sort((a, b) => m * (sort === 'name' ? a.repo.name.localeCompare(b.repo.name) : sort === 'stars' ? a.repo.stargazers_count - b.repo.stargazers_count : sort === 'score' ? a.score - b.score : +new Date(a.repo.pushed_at) - +new Date(b.repo.pushed_at)))
  }, [all, p.repos, forks, lang, q, sort, dir])
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE))
  const view = rows.slice((page - 1) * PAGE, page * PAGE)
  const sortBy = (k: Key) => { if (sort === k) setDir(dir === 'asc' ? 'desc' : 'asc'); else { setSort(k); setDir(k === 'name' ? 'asc' : 'desc') } }
  const clear = () => { setText(''); setSp((o) => { const n = new URLSearchParams(o); n.delete('q'); n.delete('lang'); return n }, { replace: true }) }
  const exportCsv = () => {
    const head = ['Name', 'Description', 'Language', 'Stars', 'Forks', 'License', 'Last push', 'Health', 'Issues', 'URL']
    const lines = rows.map((h) => [h.repo.name, h.repo.description ?? '', h.repo.language ?? '', h.repo.stargazers_count, h.repo.forks_count, h.repo.license ?? '', h.repo.pushed_at.slice(0, 10), h.score, h.issues.join('; '), h.repo.html_url].map(cell).join(','))
    const url = URL.createObjectURL(new Blob([[head.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a'); a.href = url; a.download = `${p.user.login}-repositories.csv`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const Th = ({ k, label, right, cls = '' }: { k: Key; label: string; right?: boolean; cls?: string }) => (
    <th scope="col" aria-sort={sort === k ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'} className={`px-4 py-3 font-medium ${cls}`}>
      <button onClick={() => sortBy(k)} className={`inline-flex items-center gap-1 uppercase tracking-wide hover:text-slate-900 dark:hover:text-white ${right ? 'float-right' : ''} ${sort === k ? 'text-slate-900 dark:text-white' : ''}`}>{label}{sort === k && (dir === 'asc' ? <ArrowUpIcon width={12} height={12} /> : <ArrowDownIcon width={12} height={12} />)}</button>
    </th>)
  const tone = (s: number) => s >= 80 ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : s >= 55 ? 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
  const filtered = q !== '' || lang !== ''

  return (
    <>
      <PageHeader title="Repositories" subtitle="Search, filter and sort every repository. Health is how complete a repo looks to a visitor." />
      <Card className="overflow-hidden !p-0">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row md:items-center dark:border-slate-800">
          <div className="relative flex-1">
            <SearchIcon width={16} height={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <label htmlFor="rs" className="sr-only">Search repositories</label>
            <input id="rs" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search name, description or topic" className={`${field} w-full pl-9`} />
          </div>
          <div className="flex flex-wrap gap-3">
            <label className="sr-only" htmlFor="rl">Language</label>
            <select id="rl" className={`${field} flex-1`} value={lang} onChange={(e) => setSp((o) => { const n = new URLSearchParams(o); e.target.value ? n.set('lang', e.target.value) : n.delete('lang'); return n }, { replace: true })}>
              <option value="">All languages</option>{langs.map((l) => <option key={l.name}>{l.name}</option>)}
            </select>
            {forkRepos > 0 && <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><input type="checkbox" checked={forks} onChange={(e) => setForks(e.target.checked)} />Include forks</label>}
            <button onClick={exportCsv} className={`${field} inline-flex items-center gap-2 font-medium hover:bg-slate-50 dark:hover:bg-slate-800`}><DownloadIcon width={16} height={16} />Export CSV</button>
          </div>
        </div>
        {rows.length === 0 ? (
          <EmptyState title="No repositories match" text="Nothing matches the current search and filters." action={filtered ? <button onClick={clear} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">Clear filters</button> : undefined} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400"><tr>
                <Th k="name" label="Repository" /><th scope="col" className="hidden px-4 py-3 font-medium sm:table-cell">Language</th><Th k="stars" label="Stars" right cls="hidden md:table-cell" /><Th k="pushed" label="Pushed" cls="hidden lg:table-cell" /><Th k="score" label="Health" right />
              </tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {view.map((h) => (
                  <tr key={h.repo.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="max-w-[16rem] px-4 py-3"><button onClick={() => setSel(h)} className="text-left font-medium text-brand-700 hover:underline dark:text-brand-100">{h.repo.name}</button><div className="truncate text-xs text-slate-500 dark:text-slate-400">{h.repo.description ?? 'No description'}</div></td>
                    <td className="hidden px-4 py-3 sm:table-cell">{h.repo.language ? <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: langColor(h.repo.language) }} />{h.repo.language}</span> : <span className="text-slate-400">-</span>}</td>
                    <td className="hidden px-4 py-3 text-right tabular-nums md:table-cell">{h.repo.stargazers_count}</td>
                    <td className="hidden px-4 py-3 text-slate-500 lg:table-cell dark:text-slate-400">{ago(h.repo.pushed_at)}</td>
                    <td className="px-4 py-3 text-right"><span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${h.repo.fork ? 'bg-slate-100 text-slate-500 dark:bg-slate-800' : tone(h.score)}`}>{h.repo.fork ? 'Fork' : h.score}</span></td>
                  </tr>))}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > 0 && <Pagination page={page} pageCount={pageCount} total={rows.length} pageSize={PAGE} onPage={setPage} />}
      </Card>

      {sel && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50" onMouseDown={() => setSel(null)}>
          <aside role="dialog" aria-modal="true" aria-label={`${sel.repo.name} details`} onMouseDown={(e) => e.stopPropagation()} className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-2xl dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div><h2 className="text-lg font-semibold">{sel.repo.name}</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{sel.repo.description ?? 'No description'}</p></div>
              <button onClick={() => setSel(null)} aria-label="Close" className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"><CloseIcon /></button>
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
              {[['Language', sel.repo.language ?? '-'], ['License', sel.repo.license ?? 'None'], ['Stars', sel.repo.stargazers_count], ['Forks', sel.repo.forks_count], ['Open issues', sel.repo.open_issues_count], ['Last push', ago(sel.repo.pushed_at)], ['Created', sel.repo.created_at.slice(0, 10)], ['Health score', sel.repo.fork ? 'Fork' : sel.score]].map(([a, b]) => <div key={String(a)}><dt className="text-xs text-slate-500 dark:text-slate-400">{a}</dt><dd className="font-medium">{b}</dd></div>)}
            </dl>
            {sel.repo.topics.length > 0 && <div className="mt-5 flex flex-wrap gap-1.5">{sel.repo.topics.map((t) => <span key={t} className="rounded-full bg-brand-50 px-2 py-0.5 text-xs text-brand-700 dark:bg-brand-600/20 dark:text-brand-100">{t}</span>)}</div>}
            <h3 className="mt-6 text-sm font-semibold">What to fix</h3>
            {sel.issues.length === 0 ? <p className="mt-2 text-sm text-emerald-700 dark:text-emerald-300">Nothing. This repository looks complete.</p> : <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{sel.issues.map((i) => <li key={i}>{i}</li>)}</ul>}
            <div className="mt-6 flex flex-wrap gap-2">
              <a className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700" href={sel.repo.html_url} target="_blank" rel="noreferrer">Open on GitHub <ExternalIcon width={14} height={14} /></a>
              {sel.repo.homepage && <a className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800" href={sel.repo.homepage} target="_blank" rel="noreferrer">Live demo <ExternalIcon width={14} height={14} /></a>}
            </div>
          </aside>
        </div>
      )}
    </>
  )
}
