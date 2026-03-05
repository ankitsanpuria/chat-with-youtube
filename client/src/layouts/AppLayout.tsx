import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/auth-context'
import {
  LayoutDashboard,
  Users,
  Building2,
  Shield,
  Zap,
  Layers,
  LogOut,
  Search,
  ChevronDown,
  Palette,
  Menu,
  X,
  Settings,
} from '../components/ui/icons'

const THEMES = ['default', 'emerald', 'rose', 'midnight', 'nightfall'] as const
type Theme = (typeof THEMES)[number]

interface ThemeMeta {
  color: string
  label: string
  dark: boolean
}

const THEME_META: Record<Theme, ThemeMeta> = {
  default:   { color: 'bg-blue-500',    label: 'Blue',      dark: false },
  emerald:   { color: 'bg-emerald-500', label: 'Emerald',   dark: false },
  rose:      { color: 'bg-rose-500',    label: 'Rose',      dark: false },
  midnight:  { color: 'bg-indigo-500',  label: 'Midnight',  dark: true },
  nightfall: { color: 'bg-violet-500',  label: 'Nightfall', dark: true },
}

const lightThemes = THEMES.filter((t) => !THEME_META[t].dark)
const darkThemes = THEMES.filter((t) => THEME_META[t].dark)

const navItems = [
  { to: '/', label: 'Dashboard', Icon: LayoutDashboard },
  { to: '/users', label: 'Users', Icon: Users },
  { to: '/organizations', label: 'Organizations', Icon: Building2 },
  { to: '/roles', label: 'Roles', Icon: Shield },
  { to: '/actions', label: 'Actions', Icon: Zap },
  { to: '/modules', label: 'Modules', Icon: Layers },
] as const

export function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === 'undefined') return 'default'
    return (localStorage.getItem('membership_theme') as Theme) ||
      (document.documentElement.getAttribute('data-theme') as Theme) ||
      'default'
  })
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('membership_theme', theme)
  }, [theme])

  const handleLogout = () => {
    logout()
    navigate('/login')
    setUserMenuOpen(false)
  }

  const displayName = user
    ? [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email
    : 'Account'

  const initials = user
    ? [user.firstName?.[0], user.lastName?.[0]].filter(Boolean).join('').toUpperCase() || user.email[0].toUpperCase()
    : '?'

  function ThemeDots({ themes }: { themes: readonly Theme[] }) {
    return (
      <div className="flex gap-1.5">
        {themes.map((t) => (
          <button
            key={t}
            type="button"
            aria-label={`${THEME_META[t].label} theme`}
            title={THEME_META[t].label}
            onClick={() => setTheme(t)}
            className={`flex h-7 w-7 items-center justify-center rounded-lg transition-all ${
              theme === t
                ? 'ring-2 ring-primary-500 ring-offset-2 ring-offset-surface-raised'
                : 'hover:ring-2 hover:ring-secondary-300 hover:ring-offset-1 hover:ring-offset-surface-raised'
            }`}
          >
            {/* <span className={`h-4 w-4 rounded-full ${THEME_META[t].color}`} /> */}
            <span className="relative h-4 w-4 overflow-hidden rounded-full">
              <span className={`absolute left-0 top-0 h-full w-1/2 ${THEME_META[t].color}`} />
              <span className={`absolute right-0 top-0 h-full w-1/2 ${THEME_META[t].dark ? 'bg-black' : 'bg-white'}`} />
            </span>
          </button>
        ))}
      </div>
    )
  }

  const sidebarContent = (
    <>
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-500 shadow-md shadow-primary-500/30">
          <span className="text-sm font-bold text-white">M</span>
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-semibold text-secondary-900">Membership</span>
          <span className="text-[11px] text-secondary-500">Management</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 pt-2">
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-secondary-400">
          Menu
        </p>
        {navItems.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-all ${
                isActive
                  ? 'bg-primary-50 text-primary-700 shadow-sm shadow-primary-500/5'
                  : 'text-secondary-600 hover:bg-secondary-100 hover:text-secondary-900'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  size={18}
                  className={
                    isActive
                      ? 'text-primary-600'
                      : 'text-secondary-400 group-hover:text-secondary-600'
                  }
                />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Theme picker */}
      <div className="border-t border-secondary-200 px-3 py-3">
        <div className="mb-2 flex items-center gap-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-secondary-400">
          <Palette size={14} />
          Theme
        </div>
        <div className="flex items-center gap-2 px-3">
            <ThemeDots themes={lightThemes} />
            <ThemeDots themes={darkThemes} />
        </div>
      </div>

      {/* User */}
      <div className="border-t border-secondary-200 p-3">
        <div className="flex items-center gap-3 rounded-lg px-3 py-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-primary-500 to-primary-600 text-xs font-semibold text-white shadow-sm">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-secondary-800">
              {displayName}
            </p>
            <p className="truncate text-[11px] text-secondary-500">{user?.email}</p>
          </div>
        </div>
      </div>
    </>
  )

  return (
    <div className="flex min-h-screen bg-surface">
      {/* Desktop sidebar */}
      <aside className="hidden w-[260px] shrink-0 flex-col border-r border-secondary-200 bg-surface-raised lg:flex">
        {sidebarContent}
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-secondary-950/30 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute left-0 top-0 flex h-full w-[280px] flex-col bg-surface-raised shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-secondary-400 hover:bg-secondary-100 hover:text-secondary-600"
            >
              <X size={18} />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-secondary-200 bg-surface-raised/80 px-4 backdrop-blur-md lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-secondary-500 hover:bg-secondary-100 lg:hidden"
            >
              <Menu size={20} />
            </button>
            <div className="relative hidden sm:block">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-secondary-400"
              />
              <input
                type="search"
                placeholder="Search anything…"
                className="h-9 w-64 rounded-lg border border-secondary-200 bg-surface-inset pl-9 pr-3 text-sm text-secondary-700 placeholder-secondary-400 transition focus:border-primary-400 focus:bg-surface-raised focus:ring-2 focus:ring-primary-500/20 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className="rounded-lg p-2 text-secondary-400 hover:bg-secondary-100 hover:text-secondary-600"
              aria-label="Settings"
            >
              <Settings size={18} />
            </button>
            <div className="mx-1 h-6 w-px bg-secondary-200" />
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-lg py-1.5 pl-1.5 pr-2 transition hover:bg-secondary-100"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-primary-600 text-xs font-semibold text-white">
                  {initials}
                </div>
                <span className="hidden text-sm font-medium text-secondary-700 md:inline">
                  {displayName}
                </span>
                <ChevronDown size={14} className="text-secondary-400" />
              </button>
              {userMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setUserMenuOpen(false)}
                  />
                  <div className="absolute right-0 top-full z-40 mt-2 w-56 rounded-xl border border-secondary-200 bg-surface-overlay py-1.5 shadow-lg shadow-secondary-950/10">
                    <div className="border-b border-secondary-100 px-4 py-3">
                      <p className="text-sm font-medium text-secondary-800">{displayName}</p>
                      <p className="text-xs text-secondary-500">{user?.email}</p>
                    </div>
                    <div className="py-1">
                      <Link
                        to="/"
                        className="flex items-center gap-2 px-4 py-2 text-sm text-secondary-700 hover:bg-secondary-100"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <LayoutDashboard size={15} className="text-secondary-400" />
                        Dashboard
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-red-500 hover:bg-red-500/10"
                      >
                        <LogOut size={15} />
                        Sign out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
