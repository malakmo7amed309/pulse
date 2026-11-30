import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../components/layout/PageHeader'
import { Card } from '../components/ui/Card'
import { useTheme } from '../context/ThemeContext'
import { useProfile } from '../context/ProfileContext'
import { ApiError, clearToken, getToken, setToken, whoAmI } from '../lib/api'

export default function Settings() {
  const { theme, setTheme } = useTheme()
  const p = useProfile()
  const nav = useNavigate()
  const [tok, setTok] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [has, setHas] = useState(!!getToken())
  const field = 'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900'
  const connect = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { const me = await whoAmI(tok.trim()); setToken(tok.trim()); setHas(true); setTok(''); nav(`/u/${me}`) }
    catch (x) { setErr(x instanceof ApiError ? x.message : 'Could not connect.') } finally { setBusy(false) }
  }
  return (
    <>
      <PageHeader title="Settings" subtitle="Appearance, GitHub connection and what this app stores." />
      <div className="grid max-w-3xl gap-6">
        <Card title="Appearance" subtitle="Saved in this browser. The first visit follows your system setting.">
          <div role="group" aria-label="Theme" className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {(['light', 'dark'] as const).map((t) => <button key={t} onClick={() => setTheme(t)} aria-pressed={theme === t} className={`rounded-md px-4 py-1.5 text-sm font-medium capitalize ${theme === t ? 'bg-white text-brand-700 shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-600 dark:text-slate-300'}`}>{t}</button>)}
          </div>
        </Card>
        <Card title="Connect GitHub" subtitle="Optional. Unlocks the full contribution calendar for a year and a much higher request limit.">
          {has ? (
            <div className="flex flex-wrap items-center gap-3 text-sm"><span className="rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">Token connected for this tab</span>
              <button onClick={() => { clearToken(); setHas(false); window.location.reload() }} className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">Disconnect and erase</button></div>
          ) : (
            <form onSubmit={connect}>
              <label className="text-sm font-medium" htmlFor="tok">Personal access token</label>
              <input id="tok" type="password" autoComplete="off" className={field} placeholder="ghp_... or github_pat_..." value={tok} onChange={(e) => setTok(e.target.value)} />
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">This is a pasted token, not "Sign in with GitHub": real GitHub sign-in needs a server, and this app has none. The token stays in this browser tab (session storage) and is sent only to api.github.com. Closing the tab erases it. No scopes are needed: <a className="underline" href="https://github.com/settings/tokens/new?description=Pulse%20for%20GitHub" target="_blank" rel="noreferrer">create one</a>.</p>
              <div aria-live="polite" className="mt-2 min-h-5 text-sm text-rose-600 dark:text-rose-400">{err}</div>
              <button disabled={busy || tok.trim().length < 20} className="mt-1 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50">{busy ? 'Checking...' : 'Connect'}</button>
            </form>)}
        </Card>
        <Card title="Where the data comes from">
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-600 dark:text-slate-300">
            <li>Profile and repositories: the public GitHub REST API, loaded when you open a profile ({p.source === 'live' ? 'live now' : 'currently a saved snapshot'}).</li>
            <li>Activity: public events only, which GitHub limits to the last ~90 days and 300 events. The "1 year" range and the full calendar need a token.</li>
            <li>Changes versus the previous period are shown only when that earlier period is inside the data we have. Otherwise no percentage is shown.</li>
            <li>Stars count only the repositories loaded (up to 300). Health scores are a simple checklist, not a GitHub metric.</li>
            <li>Nothing is sent to any server of ours. There is none.</li>
          </ul>
        </Card>
      </div>
    </>
  )
}
