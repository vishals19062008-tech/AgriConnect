import { useState, type ReactNode } from 'react'
import {
  Bell,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Shield,
  Store,
  Truck,
  X,
} from 'lucide-react'
import { useAuth } from '../../lib/auth'
import { Link, useRouter } from '../../lib/router'
import { Brand } from './Brand'

export function Layout({ children }: { children: ReactNode }) {
  const { pathname, navigate } = useRouter()
  const { user, profile, unreadCount, signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  const dashboardPath =
    profile?.role === 'farmer'
      ? '/farmer'
      : profile?.role === 'transporter'
        ? '/transport'
        : profile?.role === 'admin'
          ? '/admin'
          : '/buyer'

  const primaryNav = [
    { label: 'Marketplace', to: '/marketplace', icon: Store },
    { label: 'Orders', to: '/orders', icon: Package },
    { label: 'Transport', to: '/transport', icon: Truck },
    { label: 'Support', to: '/support', icon: HelpCircle },
  ]

  function isActive(to: string) {
    if (to === '/') return pathname === '/'
    return pathname === to || pathname.startsWith(`${to}/`)
  }

  async function handleSignOut() {
    setMenuOpen(false)
    await signOut()
    navigate('/')
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F6EE] text-[#2E3A2F]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[2px] focus:bg-[#2E3A2F] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#F8F6EE]"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-[#BFA98D] bg-[#2E3A2F] text-[#F8F6EE]">
        <div className="mx-auto grid max-w-[1400px] grid-cols-4 items-center gap-4 px-4 py-3.5 sm:px-6 lg:grid-cols-12 lg:px-10">
          <div className="col-span-2 flex items-center lg:col-span-3">
            <Link to="/" onClick={() => setMenuOpen(false)} aria-label="AgriConnect home">
              <Brand tone="light" />
            </Link>
          </div>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center justify-center gap-7 lg:col-span-5 lg:flex"
          >
            {primaryNav.map((item) => {
              const active = isActive(item.to)
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative inline-flex items-center gap-1.5 py-2 text-sm font-medium transition-colors duration-150 ${
                    active ? 'text-[#F8F6EE]' : 'text-[#D9C9B2] hover:text-[#F8F6EE]'
                  }`}
                >
                  <item.icon
                    className={`size-4 ${active ? 'text-[#C96F4F]' : 'text-[#6B7F5B]'}`}
                    aria-hidden="true"
                  />
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[15px] h-[2px] bg-[#C96F4F]"
                    />
                  )}
                </Link>
              )
            })}
            {profile?.role === 'admin' && (
              <Link
                to="/admin"
                className={`relative inline-flex items-center gap-1.5 py-2 text-sm font-medium transition-colors duration-150 ${
                  isActive('/admin') ? 'text-[#F8F6EE]' : 'text-[#D9C9B2] hover:text-[#F8F6EE]'
                }`}
              >
                <Shield
                  className={`size-4 ${isActive('/admin') ? 'text-[#C96F4F]' : 'text-[#6B7F5B]'}`}
                  aria-hidden="true"
                />
                Admin
              </Link>
            )}
          </nav>

          <div className="col-span-2 flex items-center justify-end gap-2.5 lg:col-span-4">
            {user ? (
              <>
                <Link
                  to="/notifications"
                  aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
                  className={`relative inline-flex size-10 items-center justify-center rounded-[2px] border transition-colors duration-150 ${
                    isActive('/notifications')
                      ? 'border-[#C96F4F] bg-[#2E3A2F] text-[#F8F6EE]'
                      : 'border-[#6B7F5B] text-[#F8F6EE] hover:border-[#D9C9B2]'
                  }`}
                >
                  <Bell className="size-4" aria-hidden="true" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex min-w-[18px] items-center justify-center rounded-[2px] bg-[#C96F4F] px-1 text-[11px] font-semibold leading-4 text-[#F8F6EE] tabular-nums">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Link>
                <Link
                  to={dashboardPath}
                  className="hidden items-center gap-2 rounded-[2px] border border-[#6B7F5B] bg-[#2E3A2F] px-3.5 py-2 text-sm font-medium text-[#F8F6EE] transition-colors duration-150 hover:border-[#D9C9B2] sm:inline-flex"
                >
                  <LayoutDashboard className="size-4 text-[#6B7F5B]" aria-hidden="true" />
                  <span>
                    {profile?.role === 'farmer'
                      ? 'Farmer Desk'
                      : profile?.role === 'transporter'
                        ? 'Dispatch Desk'
                        : profile?.role === 'admin'
                          ? 'Admin'
                          : 'Buyer Desk'}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="hidden items-center gap-1.5 rounded-[2px] border border-[#D9C9B2]/40 px-3 py-2 text-sm text-[#D9C9B2] transition-colors duration-150 hover:border-[#F8F6EE] hover:text-[#F8F6EE] lg:inline-flex"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden rounded-[2px] border border-[#6B7F5B] px-3.5 py-2 text-sm font-medium text-[#F8F6EE] transition-colors duration-150 hover:border-[#D9C9B2] sm:inline-flex"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="hidden items-center justify-center rounded-[2px] border border-[#C96F4F] bg-[#C96F4F] px-4 py-2 text-[18px] font-semibold leading-tight text-[#F8F6EE] transition-colors duration-150 hover:border-[#F8F6EE] hover:bg-[#F8F6EE] hover:text-[#2E3A2F] sm:inline-flex"
                >
                  Register
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex size-10 items-center justify-center rounded-[2px] border border-[#6B7F5B] text-[#F8F6EE] transition-colors duration-150 hover:border-[#D9C9B2] lg:hidden"
            >
              {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>

        {/* Smooth mobile menu */}
        <div
          className={`overflow-hidden border-t border-[#6B7F5B]/45 bg-[#2E3A2F] transition-all duration-200 lg:hidden ${
            menuOpen ? 'max-h-[460px] opacity-100' : 'max-h-0 border-t-0 opacity-0'
          }`}
        >
          <div className="mx-auto max-w-[1400px] space-y-1 px-4 py-4 sm:px-6">
            {primaryNav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center justify-between border-b border-[#6B7F5B]/30 py-3 text-sm font-medium ${
                  isActive(item.to) ? 'text-[#F8F6EE]' : 'text-[#D9C9B2]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <item.icon className="size-4 text-[#C96F4F]" aria-hidden="true" />
                  {item.label}
                </span>
                {isActive(item.to) && <span className="text-xs text-[#D9C9B2]">Active</span>}
              </Link>
            ))}

            {user ? (
              <div className="space-y-2 pt-3">
                <Link
                  to={dashboardPath}
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center justify-between rounded-[2px] border border-[#6B7F5B] px-3 py-2.5 text-sm font-medium text-[#F8F6EE]"
                >
                  <span>My Dashboard ({profile?.role ?? 'member'})</span>
                  <LayoutDashboard className="size-4 text-[#6B7F5B]" />
                </Link>
                {profile?.role === 'admin' && (
                  <Link
                    to="/admin"
                    onClick={() => setMenuOpen(false)}
                    className="flex w-full items-center justify-between rounded-[2px] border border-[#6B7F5B] px-3 py-2.5 text-sm font-medium text-[#F8F6EE]"
                  >
                    <span>Admin Control</span>
                    <Shield className="size-4 text-[#C96F4F]" />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex w-full items-center justify-center gap-2 rounded-[2px] border border-[#D9C9B2]/50 px-3 py-2.5 text-sm text-[#D9C9B2]"
                >
                  <LogOut className="size-4" />
                  Sign out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 pt-3">
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-center rounded-[2px] border border-[#6B7F5B] px-3 py-2.5 text-sm font-medium text-[#F8F6EE]"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-center rounded-[2px] border border-[#C96F4F] bg-[#C96F4F] px-3 py-2 text-[18px] font-semibold text-[#F8F6EE]"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <footer className="border-t border-[#BFA98D] bg-[#2E3A2F] text-[#F8F6EE]">
        <div className="mx-auto grid max-w-[1400px] grid-cols-4 gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-10">
          <div className="col-span-4 lg:col-span-4">
            <Brand tone="light" compact />
            <p className="mt-4 max-w-sm text-sm leading-6 text-[#D9C9B2]">
              Direct agricultural wholesale exchange connecting verified growers,
              institutional buyers, and regional freight operators.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 border-l-2 border-[#C96F4F] pl-3 text-xs text-[#D9C9B2]">
              Powered by Supabase · Auth, Postgres RLS, Storage & Realtime
            </p>
          </div>

          <div className="col-span-2 lg:col-span-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D9C9B2]">
              Trade
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/marketplace" className="text-[#F8F6EE] hover:text-[#D9C9B2]">
                  Marketplace
                </Link>
              </li>
              <li>
                <Link to="/orders" className="text-[#F8F6EE] hover:text-[#D9C9B2]">
                  Orders ledger
                </Link>
              </li>
              <li>
                <Link to="/transport" className="text-[#F8F6EE] hover:text-[#D9C9B2]">
                  Transport dispatch
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-span-2 lg:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D9C9B2]">
              Workspaces
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/farmer" className="text-[#F8F6EE] hover:text-[#D9C9B2]">
                  Farmer dashboard
                </Link>
              </li>
              <li>
                <Link to="/buyer" className="text-[#F8F6EE] hover:text-[#D9C9B2]">
                  Buyer dashboard
                </Link>
              </li>
              <li>
                <Link to="/notifications" className="text-[#F8F6EE] hover:text-[#D9C9B2]">
                  Notifications
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-span-4 lg:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D9C9B2]">
              Governance & Help
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/support" className="text-[#F8F6EE] hover:text-[#D9C9B2]">
                  Support desk
                </Link>
              </li>
              <li>
                <Link to="/admin" className="text-[#F8F6EE] hover:text-[#D9C9B2]">
                  Admin verification
                </Link>
              </li>
              <li>
                <Link to="/register?role=farmer" className="text-[#F8F6EE] hover:text-[#D9C9B2]">
                  Onboard as supplier
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#6B7F5B]/45">
          <div className="mx-auto flex max-w-[1400px] flex-col justify-between gap-3 px-4 py-4 text-xs text-[#D9C9B2] sm:flex-row sm:items-center sm:px-6 lg:px-10">
            <span>AgriConnect Trade Network · Built for transparent origin-to-mandi logistics</span>
            <span>Row Level Security enforced per user role</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
