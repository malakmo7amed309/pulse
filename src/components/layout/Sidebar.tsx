import type { ComponentType, SVGProps } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { BulbIcon, CloseIcon, CompareIcon, DashboardIcon, FolderIcon, ImageIcon, LogoIcon, PrintIcon, RevenueIcon, SettingsIcon } from '../ui/icons'
import { useProfileState } from '../../context/ProfileContext'

const NAV: { to: string; label: string; icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { to: '', label: 'Overview', icon: DashboardIcon },
  { to: 'repos', label: 'Repositories', icon: FolderIcon },
  { to: 'activity', label: 'Activity', icon: RevenueIcon },
  { to: 'insights', label: 'Insights', icon: BulbIcon },
  { to: 'compare', label: 'Compare', icon: CompareIcon },
  { to: 'card', label: 'Share card', icon: ImageIcon },
  { to: 'report', label: 'Summary report', icon: PrintIcon },
  { to: 'settings', label: 'Settings', icon: SettingsIcon },
]

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { login, profile } = useProfileState()
  const { search } = useLocation()
  const base = `/u/${login}`
  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden" onClick={onClose} aria-hidden="true" />}
      <aside id="sidebar" className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:translate-x-0 dark:border-slate-800 dark:bg-slate-900 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center justify-between px-5">
          <a href="#/" className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white"><LogoIcon width={18} height={18} /></span>
            <span className="text-lg font-semibold tracking-tight">Pulse</span>
            <span className="rounded-md bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-700 dark:bg-brand-600/20 dark:text-brand-100">GitHub</span>
          </a>
          <button onClick={onClose} aria-label="Close menu" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"><CloseIcon width={20} height={20} /></button>
        </div>
        <nav aria-label="Main" className="flex-1 space-y-1 px-3 py-2">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={label} to={{ pathname: to ? `${base}/${to}` : base, search: to === 'settings' ? '' : search }} end={!to} onClick={onClose}
              className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${isActive ? 'bg-brand-50 text-brand-700 dark:bg-brand-600/20 dark:text-brand-100' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}>
              <Icon width={18} height={18} />{label}
            </NavLink>
          ))}
        </nav>
        <div className="m-3 rounded-xl bg-slate-100 p-4 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {profile ? (
            <>
              <div className="flex items-center gap-2.5">
                <img src={profile.user.avatar_url} alt="" width={32} height={32} className="h-8 w-8 rounded-full" />
                <div className="min-w-0"><p className="truncate font-medium text-slate-900 dark:text-slate-100">{profile.user.name ?? profile.user.login}</p><p className="truncate">@{profile.user.login}</p></div>
              </div>
              <p className="mt-3 leading-relaxed">{profile.source === 'live' ? (profile.authed ? 'Live data from GitHub, signed in with your token.' : 'Live data from the public GitHub API.') : 'Saved snapshot, not live data.'}</p>
            </>
          ) : <p>Loading profile...</p>}
        </div>
      </aside>
    </>
  )
}
