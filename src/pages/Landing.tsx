import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogoIcon, MoonIcon, SunIcon } from '../components/ui/icons'
import { useTheme } from '../context/ThemeContext'

export default function Landing() {
  const nav = useNavigate(); const { theme, toggle } = useTheme()
  const [v, setV] = useState(''); const [err, setErr] = useState('')
  const go = (e: FormEvent) => {
    e.preventDefault()
    const u = v.trim().replace(/^@/, '').replace(/^https?:\/\/github\.com\//i, '').replace(/\/.*$/, '')
    if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/.test(u)) { setErr('Enter a GitHub username, like torvalds.'); return }
    nav(`/u/${u}`)
  }
  const chip = 'rounded-full border border-slate-300 px-3 py-1 text-sm hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800'
  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col px-5">
      <header className="flex h-16 items-center justify-between">
        <span className="flex items-center gap-2.5"><span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white"><LogoIcon width={18} height={18} /></span><span className="text-lg font-semibold tracking-tight">Pulse</span><span className="rounded-md bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-700 dark:bg-brand-600/20 dark:text-brand-100">GitHub</span></span>
        <button onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">{theme === 'dark' ? <SunIcon /> : <MoonIcon />}</button>
      </header>
      <main className="flex flex-1 flex-col justify-center pb-24">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Your GitHub work, as a dashboard.</h1>
        <p className="mt-4 max-w-xl text-lg text-slate-600 dark:text-slate-300">Type any public GitHub username to see contributions, languages, streaks, repository health and a card you can share. Real data from the GitHub API.</p>
        <form onSubmit={go} className="mt-8 flex max-w-xl flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="u">GitHub username</label>
          <input id="u" value={v} onChange={(e) => { setV(e.target.value); setErr('') }} placeholder="GitHub username, e.g. torvalds" autoComplete="off" autoCapitalize="off" spellCheck={false} className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-base dark:border-slate-700 dark:bg-slate-900" />
          <button className="rounded-lg bg-brand-600 px-6 py-3 font-medium text-white hover:bg-brand-700" type="submit">Analyze</button>
        </form>
        <div aria-live="polite" className="mt-2 min-h-5 text-sm text-rose-600 dark:text-rose-400">{err}</div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400">Saved snapshots to try:
          <button className={chip} onClick={() => nav('/u/gaearon?sample=1')}>gaearon</button><button className={chip} onClick={() => nav('/u/malakmo7amed309?sample=1')}>malakmo7amed309</button>
        </div>
        <p className="mt-10 max-w-xl text-sm text-slate-500 dark:text-slate-400">Anonymous use is limited by GitHub to 60 requests per hour. You can paste an optional token in Settings for the full-year calendar and a higher limit. It stays in your browser tab. No server, no sign-up, not affiliated with GitHub.</p>
      </main>
    </div>
  )
}
