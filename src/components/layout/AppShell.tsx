import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { CommandPalette } from './CommandPalette'
import { ProfileProvider, useProfileState } from '../../context/ProfileContext'
import { ErrorState } from '../ui/StateViews'
import { Skeleton } from '../ui/Skeleton'

function Body() {
  const { loading, error, reload, profile, login } = useProfileState()
  const [sp] = useSearchParams()
  useEffect(() => { document.title = profile ? `${profile.user.name ?? profile.user.login} - Pulse for GitHub` : 'Pulse for GitHub' }, [profile])
  if (loading) return (<div aria-busy="true" aria-label="Loading" className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-16 w-full" /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32" />)}</div><Skeleton className="h-80 w-full" /></div>)
  if (error) return (
    <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <ErrorState message={`@${login}: ${error}`} onRetry={reload} />
      <div className="flex flex-wrap justify-center gap-2 border-t border-slate-200 p-4 text-sm dark:border-slate-800">
        <Link className="rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800" to="/u/gaearon?sample=1">Open a demo profile</Link>
        <Link className="rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800" to="/">Back home</Link>
      </div>
    </div>
  )
  return (
    <>
      {profile?.source === 'sample' && (
        <div role="status" className="mb-6 rounded-xl border border-amber-300 print:hidden bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200">
          You are viewing a saved snapshot of this profile{sp.get('sample') === '1' ? '' : ' because GitHub is rate limiting anonymous requests'}. The numbers are real but not live.{' '}
          <Link className="font-medium underline" to={`/u/${login}`}>Load live data</Link>, or connect a token in Settings for a higher limit.
        </div>
      )}
      <Outlet />
    </>
  )
}

export function AppShell() {
  const { login = '' } = useParams()
  const [sp] = useSearchParams()
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => { setMenuOpen(false); window.scrollTo(0, 0) }, [pathname])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen(true) }
    }
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <ProfileProvider login={login} forceSample={sp.get('sample') === '1'}>
      <div className="min-h-screen">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-white">Skip to content</a>
        <div className="print:hidden"><Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} /></div>
        <div className="lg:pl-64 print:pl-0">
          <div className="print:hidden"><Topbar onMenu={() => setMenuOpen(true)} onSearch={() => setSearchOpen(true)} /></div>
          <main id="main" className="mx-auto max-w-7xl px-4 py-6 sm:px-6"><Body /></main>
        </div>
        <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
      </div>
    </ProfileProvider>
  )
}
