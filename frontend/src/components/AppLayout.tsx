import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import type { UserRole } from '../types/auth'

const ROLE_BADGE_STYLES: Record<UserRole, string> = {
  ADMIN: 'border-slate-300 bg-slate-900 text-white',
  FACULTY: 'border-blue-200 bg-blue-50 text-blue-700',
  STUDENT: 'border-emerald-200 bg-emerald-50 text-emerald-700',
}

interface NavItem {
  label: string
  to: string
  adminOnly?: boolean
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Resources', to: '/resources' },
  { label: 'Events & Notices', to: '/events' },
  { label: 'Faculty', to: '/admin/faculty', adminOnly: true },
]

export default function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [loggingOut, setLoggingOut] = useState(false)

  if (!user) {
    return null
  }

  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.adminOnly || user.role === 'ADMIN',
  )

  async function handleLogout() {
    setLoggingOut(true)
    try {
      await logout()
      navigate('/login', { replace: true })
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      <aside className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-slate-200 bg-white">
        <div className="flex h-16 items-center border-b border-slate-200 px-6">
          <span className="text-lg font-bold tracking-tight text-slate-900">
            CampusOS
          </span>
        </div>

        <nav aria-label="Primary navigation" className="flex md:flex-col gap-1.5 p-4 overflow-x-auto">
          {visibleNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `rounded-xl px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-slate-200 bg-white px-6 flex items-center justify-end gap-4">
          <div className="text-right min-w-0">
            <div className="flex items-center justify-end gap-2">
              <span className="truncate text-sm font-semibold text-slate-900">
                {user.fullName}
              </span>
              <span
                className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${ROLE_BADGE_STYLES[user.role]}`}
              >
                {user.role}
              </span>
            </div>
            {user.departmentName && (
              <p className="truncate text-xs text-slate-500">{user.departmentName}</p>
            )}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="shrink-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loggingOut ? 'Logging out...' : 'Logout'}
          </button>
        </header>

        <main className="flex-1 p-6 md:p-8">
          <div className="mx-auto max-w-5xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
