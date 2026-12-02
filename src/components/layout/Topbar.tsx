import { useLocation } from 'react-router-dom'
import { MenuIcon, MoonIcon, SearchIcon, SunIcon } from '../ui/icons'
import { useTheme } from '../../context/ThemeContext'
import { useProfileState } from '../../context/ProfileContext'

const NAMES: Record<string, string> = { repos: 'Repositories', activity: 'Activity', insights: 'Insights', compare: 'Compare', card: 'Share card', report: 'Summary report', settings: 'Settings' }

export function Topbar({ onMenu, onSearch }: { onMenu: () => void; onSearch: () => void }) {
  const { theme, toggle } = useTheme()
  const { login, profile } = useProfileState()
  const { pathname } = useLocation()
  const page = NAMES[pathname.split('/')[3] ?? ''] ?? 'Overview'
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/80 px-4 backdrop-blur sm:px-6 dark:border-slate-800 dark:bg-slate-900/80">
      <button onClick={onMenu} aria-label="Open menu" aria-controls="sidebar" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"><MenuIcon /></button>
      <p className="hidden text-sm text-slate-500 lg:block dark:text-slate-400">@{login} <span aria-hidden="true">/</span> {page}</p>
      <div className="flex items-center gap-2">
        <button onClick={onSearch} aria-label="Open search" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800">
          <SearchIcon width={16} height={16} /><span className="hidden sm:inline">Search or open a user</span><kbd className="hidden rounded border border-slate-300 px-1 text-[10px] sm:inline dark:border-slate-600">Ctrl K</kbd>
        </button>
        <button onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">{theme === 'dark' ? <SunIcon /> : <MoonIcon />}</button>
        {profile ? <img src={profile.user.avatar_url} alt={profile.user.login} width={36} height={36} className="h-9 w-9 rounded-full" /> : <span className="h-9 w-9 rounded-full bg-slate-200 dark:bg-slate-700" />}
      </div>
    </header>
  )
}
