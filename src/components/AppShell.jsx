import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { RoleBadge } from './ui'

export default function AppShell() {
  const { user, isManager, logout } = useAuth()

  const linkClass = ({ isActive }) =>
    `flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
      isActive ? 'bg-amber-soft text-amber' : 'text-fog hover:bg-ink hover:text-bone'
    }`

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : '?'

  return (
    <div className="flex min-h-screen bg-ink">
      <aside className="flex w-60 shrink-0 flex-col border-r border-ink-line bg-ink-soft px-4 py-6">
        <div className="mb-8 px-2">
          <p className="font-display text-lg font-semibold tracking-tight text-bone">
            branch<span className="text-amber">/</span>desk
          </p>
          <p className="mt-0.5 text-xs text-fog">Gestion de projets</p>
        </div>

        <nav className="flex flex-1 flex-col gap-1">
          <NavLink to="/projects" className={linkClass}>
            <span className="font-mono text-xs text-fog">01</span> Projets
          </NavLink>
          <NavLink to="/tasks" className={linkClass}>
            <span className="font-mono text-xs text-fog">02</span> Tâches
          </NavLink>
          {isManager && (
            <NavLink to="/users" className={linkClass}>
              <span className="font-mono text-xs text-fog">03</span> Équipe
            </NavLink>
          )}
        </nav>

        <div className="mt-auto border-t border-ink-line pt-4">
          <button
            onClick={logout}
            className="w-full rounded-md px-3 py-2 text-left text-sm text-fog hover:bg-ink hover:text-coral"
          >
            Se déconnecter
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-end gap-4 border-b border-ink-line bg-ink-soft px-8 py-3.5">
          <button
            type="button"
            aria-label="Notifications"
            className="relative rounded-full p-2 text-fog hover:bg-ink hover:text-bone"
          >
            <BellIcon />
            <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-amber" />
          </button>
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-soft text-xs font-semibold text-amber">
              {initials}
            </div>
            <div className="hidden sm:block">
              <p className="text-sm font-medium leading-tight text-bone">{user?.name}</p>
              <RoleBadge role={user?.role} />
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-6xl px-8 py-10">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

function BellIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path
        d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M13.7 21a2 2 0 0 1-3.4 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}
