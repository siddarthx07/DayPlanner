import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { signOut } from '../lib/supabase'
import {
  LayoutDashboard, CheckSquare, Repeat2, Clock3,
  Moon, Settings, LogOut, Menu, X
} from 'lucide-react'
import { useState } from 'react'

const NAV = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/tasks', icon: CheckSquare, label: 'Task Inbox' },
  { to: '/habits', icon: Repeat2, label: 'Habits' },
  { to: '/timeblock', icon: Clock3, label: 'Time Block' },
  { to: '/review', icon: Moon, label: 'Review' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

export default function Layout() {
  const { user } = useApp()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleSignOut = async () => {
    await signOut()
    navigate('/auth')
  }

  const NavItems = () => (
    <>
      {NAV.map(({ to, icon: Icon, label, end }) => (
        <NavLink key={to} to={to} end={end}
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium group
            ${isActive
              ? 'bg-accent/10 text-accent border border-accent/20'
              : 'text-text-muted hover:text-text hover:bg-bg-hover'
            }`
          }>
          <Icon size={17} className="shrink-0" />
          <span>{label}</span>
        </NavLink>
      ))}
    </>
  )

  return (
    <div className="flex h-screen bg-bg overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-60 bg-bg-card border-r border-bg-border p-4 shrink-0">
        {/* Logo */}
        <div className="mb-8 px-2">
          <h1 className="font-display text-xl font-semibold text-text">
            Tomorrow<span className="text-accent">Board</span>
          </h1>
          <p className="text-text-dim text-xs font-mono mt-0.5">plan tonight. win tomorrow.</p>
        </div>

        {/* Nav */}
        <nav className="flex flex-col gap-1 flex-1">
          <NavItems />
        </nav>

        {/* User */}
        <div className="border-t border-bg-border pt-4 mt-4">
          <p className="text-text-muted text-xs font-mono truncate px-2 mb-2">{user?.email}</p>
          <button onClick={handleSignOut}
            className="flex items-center gap-2 text-text-muted hover:text-coral transition-colors px-2 py-2 text-sm w-full">
            <LogOut size={15} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-64 bg-bg-card border-r border-bg-border p-4 flex flex-col z-50">
            <div className="flex items-center justify-between mb-8 px-2">
              <h1 className="font-display text-xl font-semibold text-text">
                Tomorrow<span className="text-accent">Board</span>
              </h1>
              <button onClick={() => setMobileOpen(false)} className="text-text-muted">
                <X size={20} />
              </button>
            </div>
            <nav className="flex flex-col gap-1 flex-1">
              <NavItems />
            </nav>
            <div className="border-t border-bg-border pt-4">
              <p className="text-text-muted text-xs font-mono truncate px-2 mb-2">{user?.email}</p>
              <button onClick={handleSignOut}
                className="flex items-center gap-2 text-text-muted hover:text-coral text-sm px-2 py-2 w-full">
                <LogOut size={15} />Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile header */}
        <header className="md:hidden flex items-center justify-between px-4 py-3 border-b border-bg-border bg-bg-card shrink-0">
          <button onClick={() => setMobileOpen(true)} className="text-text-muted">
            <Menu size={22} />
          </button>
          <h1 className="font-display text-lg font-semibold text-text">
            Tomorrow<span className="text-accent">Board</span>
          </h1>
          <div className="w-8" />
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
