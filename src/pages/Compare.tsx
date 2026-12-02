import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../components/layout/PageHeader'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/StateViews'
import { Skeleton } from '../components/ui/Skeleton'
import { CheckIcon, ExternalIcon, StarIcon } from '../components/ui/icons'
import { ApiError, loadProfile } from '../lib/api'
import { active, addDays, dataEnd, dataStart, fmt, langColor, languages, series, streaks, sum, longDate } from '../lib/metrics'
import type { Profile, Repo } from '../lib/types'

type Range = { from: string; to: string }
type Side = { login: string; profile: Profile | null; loading: boolean; error: string }

const clean = (s: string) => s.trim().replace(/^@/, '').replace(/^https?:\/\/github\.com\//i, '').replace(/\/+$/, '')

function useSide(login: string, forceSample: boolean): Side {
  const [side, setSide] = useState<Side>({ login, profile: null, loading: !!login, error: '' })
  useEffect(() => {
    if (!login) { setSide({ login: '', profile: null, loading: false, error: '' }); return }
    let off = false
    setSide({ login, profile: null, loading: true, error: '' })
    loadProfile(login, forceSample)
      .then((p) => { if (!off) setSide({ login, profile: p, loading: false, error: '' }) })
      .catch((e) => { if (!off) setSide({ login, profile: null, loading: false, error: e instanceof ApiError ? e.message : 'Could not load this account.' }) })
    return () => { off = true }
  }, [login, forceSample])
  return side
}

/** One window for both accounts, so the activity rows compare the same days. */
function commonRange(a: Profile, b: Profile): Range {
  const from = [dataStart(a), dataStart(b)].sort()[1]
  const to = [dataEnd(a), dataEnd(b)].sort()[0]
  return to < from ? { from: addDays(to, -89), to } : { from, to }
}

function stats(p: Profile, r: Range) {
  const days = series(p, r)
  const repos = p.repos.filter((x) => !x.fork)
  const top = [...repos].sort((a, b) => b.stargazers_count - a.stargazers_count || +new Date(b.pushed_at) - +new Date(a.pushed_at))[0] ?? null
  return {
    events: sum(days),
    activeDays: active(days),
    bestStreak: streaks(days).best,
    stars: repos.reduce((a, x) => a + x.stargazers_count, 0),
    langs: languages(p.repos).slice(0, 3),
    top,
    loadedRepos: p.repos.length,
    hasCalendar: !!p.calendar,
  }
}

type Row = { label: string; note?: string; a: ReactNode; b: ReactNode; winner?: 'a' | 'b' | null }

export default function Compare() {
  const { login = '' } = useParams()
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const other = sp.get('b') ?? ''
  const forceSample = sp.get('sample') === '1'
  const [aInput, setAInput] = useState(login)
  const [bInput, setBInput] = useState(other)
  useEffect(() => { setAInput(login); setBInput(other) }, [login, other])
  const A = useSide(login, forceSample)
  const B = useSide(other, false)

  const range = useMemo(() => (A.profile && B.profile ? commonRange(A.profile, B.profile) : null), [A.profile, B.profile])
  const sa = useMemo(() => (A.profile && range ? stats(A.profile, range) : null), [A.profile, range])
  const sb = useMemo(() => (B.profile && range ? stats(B.profile, range) : null), [B.profile, range])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const na = clean(aInput), nb = clean(bInput)
    if (!na || !nb) return
    nav(`/u/${encodeURIComponent(na)}/compare?b=${encodeURIComponent(nb)}`)
  }

  const higher = (x: number, y: number): 'a' | 'b' | null => (x === y ? null : x > y ? 'a' : 'b')
  const rows: Row[] = []
  if (A.profile && B.profile && sa && sb) {
    rows.push({ label: 'Public repositories', a: fmt(A.profile.user.public_repos), b: fmt(B.profile.user.public_repos), winner: higher(A.profile.user.public_repos, B.profile.user.public_repos), note: sa.loadedRepos < A.profile.user.public_repos || sb.loadedRepos < B.profile.user.public_repos ? 'stars count only the repositories GitHub returned (up to 300 per account)' : undefined })
    rows.push({ label: 'Stars earned', a: fmt(sa.stars), b: fmt(sb.stars), winner: higher(sa.stars, sb.stars) })
    rows.push({ label: 'Followers', a: fmt(A.profile.user.followers), b: fmt(B.profile.user.followers), winner: higher(A.profile.user.followers, B.profile.user.followers) })
    rows.push({ label: 'Longest streak', a: `${sa.bestStreak} days`, b: `${sb.bestStreak} days`, winner: higher(sa.bestStreak, sb.bestStreak) })
    rows.push({ label: 'Active days', a: String(sa.activeDays), b: String(sb.activeDays), winner: higher(sa.activeDays, sb.activeDays) })
    rows.push({
      label: 'Language mix',
      a: <LangMix langs={sa.langs} empty="No languages detected" />,
      b: <LangMix langs={sb.langs} empty="No languages detected" />,
      winner: null,
    })
    rows.push({ label: 'Top repository', a: <TopRepo repo={sa.top} />, b: <TopRepo repo={sb.top} />, winner: higher(sa.top?.stargazers_count ?? 0, sb.top?.stargazers_count ?? 0) })
    rows.push({ label: 'Member since', a: new Date(A.profile.user.created_at).getFullYear().toString(), b: new Date(B.profile.user.created_at).getFullYear().toString(), winner: null })
  }

  const field = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900'
  const heads: { side: Side; input: string; set: (v: string) => void; label: string }[] = [
    { side: A, input: aInput, set: setAInput, label: 'First account' },
    { side: B, input: bInput, set: setBInput, label: 'Second account' },
  ]

  return (
    <>
      <PageHeader title="Compare" subtitle="Two GitHub accounts on the same day range. Activity comes from public events, so it covers about the last 90 days." />
      <Card>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          {heads.map(({ input, set, label }, i) => (
            <div key={label}>
              <label className="text-sm font-medium" htmlFor={i === 0 ? 'cmp-a' : 'cmp-b'}>{label}</label>
              <input id={i === 0 ? 'cmp-a' : 'cmp-b'} className={field} placeholder="GitHub username" autoComplete="off" spellCheck={false} value={input} onChange={(e) => set(e.target.value)} />
            </div>
          ))}
          <button disabled={!clean(aInput) || !clean(bInput)} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50">Compare</button>
        </form>
        {range && <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Both sides count the same window: {longDate(range.from)} to {longDate(range.to)}.</p>}
      </Card>

      {!other ? (
        <Card className="mt-6">
          <EmptyState title="Pick a second account" text="Type a username next to the first one. Both are loaded live from the public GitHub API, nothing is stored." />
        </Card>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {heads.map(({ side, label }) => (
            <Card key={label}>
              {side.loading ? (
                <div aria-busy="true" className="space-y-3"><Skeleton className="h-10 w-10 rounded-full" /><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-24" /></div>
              ) : side.error ? (
                <div role="alert" className="text-sm"><p className="font-semibold">@{side.login}</p><p className="mt-1 text-rose-600 dark:text-rose-400">{side.error}</p></div>
              ) : side.profile ? (
                <div className="flex items-center gap-3">
                  <img src={side.profile.user.avatar_url} alt="" width={44} height={44} className="h-11 w-11 rounded-full" />
                  <div className="min-w-0">
                    <a href={side.profile.user.html_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold hover:underline">{side.profile.user.name ?? side.profile.user.login}<ExternalIcon width={12} height={12} /></a>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">@{side.profile.user.login}{side.profile.source === 'sample' ? ' - saved snapshot' : ''}</p>
                  </div>
                </div>
              ) : null}
            </Card>
          ))}
        </div>
      )}

      {A.profile && B.profile && sa && sb && (
        <Card className="mt-6" title="Side by side" subtitle="The stronger number on each row is in full contrast, with a tick. Ties stay even.">
          <div>
            {rows.map((r, i) => (
              <div key={r.label} className={`grid grid-cols-2 items-center gap-x-4 gap-y-1 py-3 sm:grid-cols-[1fr_9rem_1fr] sm:gap-y-0 ${i === 0 ? '' : 'border-t border-slate-100 dark:border-slate-800'}`}>
                <p className="order-1 col-span-2 text-center text-[11px] font-medium uppercase tracking-wide text-slate-500 sm:order-2 sm:col-span-1 dark:text-slate-400">{r.label}</p>
                <div className="order-2 min-w-0 text-center sm:order-1 sm:text-right">
                  <Value win={r.winner === 'a'} muted={!!r.winner && r.winner !== 'a'} side="a">{r.a}</Value>
                </div>
                <div className="order-2 min-w-0 text-center sm:order-3 sm:text-left">
                  <Value win={r.winner === 'b'} muted={!!r.winner && r.winner !== 'b'} side="b">{r.b}</Value>
                </div>
              </div>
            ))}
            {rows[0]?.note && <p className="border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">{rows[0].note}</p>}
          </div>
        </Card>
      )}

      {A.profile && B.profile && sa && sb && (
        <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
          Streaks and active days count {sa.hasCalendar && sb.hasCalendar ? 'contributions' : 'public events'} inside the window above. Events are what GitHub publishes publicly; private work is not included unless the account shares it. Read live from api.github.com when this page loaded.
        </p>
      )}
    </>
  )
}

function Value({ children, win, muted, side }: { children: ReactNode; win: boolean; muted: boolean; side: 'a' | 'b' }) {
  const tick = win ? <CheckIcon width={13} height={13} className="shrink-0 text-brand-600 dark:text-brand-100" /> : null
  return (
    <span className={`inline-flex max-w-full items-center gap-1.5 text-lg font-semibold tabular-nums ${muted ? 'text-slate-400 dark:text-slate-500' : 'text-slate-900 dark:text-slate-50'}`}>
      {side === 'a' && tick}
      <span className="truncate">{children}</span>
      {side === 'b' && tick}
    </span>
  )
}

function LangMix({ langs, empty }: { langs: { name: string; count: number; pct: number }[]; empty: string }) {
  if (!langs.length) return <span className="text-sm text-slate-400 dark:text-slate-500">{empty}</span>
  return (
    <span className="flex flex-col items-center gap-1">
      {langs.map((l) => (
        <span key={l.name} className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
          <span className="h-2 w-2 rounded-full" style={{ background: langColor(l.name) }} />{l.name} <span className="tabular-nums text-slate-500 dark:text-slate-400">{l.pct}%</span>
        </span>
      ))}
    </span>
  )
}

function TopRepo({ repo }: { repo: Repo | null }) {
  if (!repo) return <span className="text-sm text-slate-400 dark:text-slate-500">No original repositories</span>
  return (
    <span className="flex flex-col items-center">
      <a href={repo.html_url} target="_blank" rel="noreferrer" className="truncate text-sm font-medium text-brand-700 hover:underline dark:text-brand-100">{repo.name}</a>
      <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400"><StarIcon width={11} height={11} />{repo.stargazers_count}</span>
    </span>
  )
}
