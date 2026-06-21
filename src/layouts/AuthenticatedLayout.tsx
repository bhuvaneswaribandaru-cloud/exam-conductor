import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { GraduationCap, LayoutDashboard, LogOut, Menu, X, User } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { useSession } from '@/features/auth/hooks/useSession'
import { useToast } from '@/hooks/useToast'
import { Button } from '@/components/ui/Button'
import { ROUTES } from '@/constants/routes'
import { APP_CONFIG } from '@/constants/appConfig'
import { cn } from '@/utils/cn'

interface NavItem {
  label: string
  to: string
  icon: typeof LayoutDashboard
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: ROUTES.DASHBOARD, icon: LayoutDashboard },
]

function AuthenticatedLayout() {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)

  useSession()

  const handleSignOut = async () => {
    setIsSigningOut(true)
    try {
      await signOut()
      toast.success('Signed out successfully')
      void navigate(ROUTES.LOGIN)
    } catch {
      toast.error('Failed to sign out. Please try again.')
    } finally {
      setIsSigningOut(false)
    }
  }

  return (
    <div className="min-h-screen bg-(--color-background)">
      {/* Top navigation bar */}
      <header className="sticky top-0 z-40 border-b border-(--color-border) bg-(--color-background)/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <NavLink
            to={ROUTES.DASHBOARD}
            className="flex items-center gap-2.5 text-(--color-foreground) hover:opacity-80 transition-opacity"
            aria-label={`${APP_CONFIG.name} home`}
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-(--color-primary)">
              <GraduationCap className="h-5 w-5 text-white" aria-hidden="true" />
            </div>
            <span className="text-base font-semibold hidden sm:block">{APP_CONFIG.name}</span>
          </NavLink>

          {/* Desktop navigation */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {NAV_ITEMS.map(({ label, to, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary-50 text-(--color-primary)'
                      : 'text-muted-foreground hover:bg-muted hover:text-(--color-foreground)'
                  )
                }
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>

          {/* Right: user info + sign out */}
          <div className="flex items-center gap-3">
            {profile && (
              <div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-50">
                  <User className="h-4 w-4 text-(--color-primary)" aria-hidden="true" />
                </div>
                <span className="max-w-35 truncate font-medium text-(--color-foreground)">
                  {profile.name}
                </span>
              </div>
            )}

            <Button
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              isLoading={isSigningOut}
              className="hidden sm:flex text-muted-foreground hover:text-(--color-foreground)"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4 mr-1" aria-hidden="true" />
              Sign out
            </Button>

            {/* Mobile menu toggle */}
            <button
              className="md:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-(--color-border) text-(--color-foreground) hover:bg-muted transition-colors"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-(--color-border) md:hidden"
            >
              <nav className="px-4 py-3 space-y-1" aria-label="Mobile navigation">
                {NAV_ITEMS.map(({ label, to, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-primary-50 text-(--color-primary)'
                          : 'text-muted-foreground hover:bg-muted hover:text-(--color-foreground)'
                      )
                    }
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {label}
                  </NavLink>
                ))}
                {profile && (
                  <div className="pt-2 border-t border-(--color-border) mt-2">
                    <div className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground">
                      <User className="h-4 w-4" aria-hidden="true" />
                      <span className="truncate">{profile.name}</span>
                    </div>
                    <button
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-(--color-foreground) transition-colors"
                      onClick={handleSignOut}
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Sign out
                    </button>
                  </div>
                )}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Page content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  )
}

export { AuthenticatedLayout }
