import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import {
  GraduationCap,
  LayoutDashboard,
  FileSpreadsheet,
  HelpCircle,
  BarChart3,
  Users,
  FileDown,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  BookOpen,
  Layers,
  Link2,
  Settings,
  ChevronLeft,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { useSession } from '@/features/auth/hooks/useSession'
import { useToast } from '@/hooks/useToast'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { ROUTES } from '@/constants/routes'
import { APP_CONFIG } from '@/constants/appConfig'
import { cn } from '@/utils/cn'
import type { Profile } from '@/types'

interface AdminNavItem {
  label: string
  to: string
  icon: typeof LayoutDashboard
}

interface NavSection {
  title: string
  items: AdminNavItem[]
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', to: ROUTES.ADMIN.DASHBOARD, icon: LayoutDashboard },
    ],
  },
  {
    title: 'Content',
    items: [
      { label: 'Question Bank', to: ROUTES.ADMIN.QUESTIONS, icon: HelpCircle },
      { label: 'Excel Import', to: ROUTES.ADMIN.EXCEL_IMPORT, icon: FileSpreadsheet },
      { label: 'Topics', to: ROUTES.ADMIN.TOPICS, icon: BookOpen },
      { label: 'Subtopics', to: ROUTES.ADMIN.SUBTOPICS, icon: Layers },
      { label: 'Resources', to: ROUTES.ADMIN.RESOURCES, icon: Link2 },
    ],
  },
  {
    title: 'Insights',
    items: [
      { label: 'Analytics', to: ROUTES.ADMIN.ANALYTICS, icon: BarChart3 },
      { label: 'Users', to: ROUTES.ADMIN.USERS, icon: Users },
      { label: 'Reports', to: ROUTES.ADMIN.REPORTS, icon: FileDown },
    ],
  },
  {
    title: 'System',
    items: [
      { label: 'Settings', to: ROUTES.ADMIN.SETTINGS, icon: Settings },
    ],
  },
]

function NavItems({ collapsed = false, onItemClick }: { collapsed?: boolean; onItemClick?: () => void }) {
  return (
    <nav aria-label="Admin navigation" className="flex-1 overflow-y-auto py-4">
      {NAV_SECTIONS.map((section) => (
        <div key={section.title} className={cn('mb-4', collapsed ? 'px-2' : 'px-3')}>
          {!collapsed && (
            <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {section.title}
            </p>
          )}
          <div className="space-y-0.5">
            {section.items.map(({ label, to, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={onItemClick}
                title={collapsed ? label : undefined}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-lg py-2 text-sm font-medium transition-colors',
                    collapsed ? 'justify-center px-2' : 'px-3',
                    isActive
                      ? 'bg-(--color-primary) text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:bg-muted hover:text-(--color-foreground)'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && label}
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  )
}

interface SidebarContentProps {
  collapsed?: boolean
  profile: Profile | null
  onSignOut: () => void
  isSigningOut: boolean
  onItemClick?: () => void
}

function SidebarContent({ collapsed = false, profile, onSignOut, isSigningOut, onItemClick }: SidebarContentProps) {
  return (
    <div className="flex flex-col h-full">
      <div className={cn(
        'flex items-center border-b border-(--color-border)',
        collapsed ? 'justify-center px-2 py-4' : 'gap-2.5 px-4 py-4'
      )}>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-(--color-primary)">
          <GraduationCap className="h-5 w-5 text-white" aria-hidden="true" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="text-sm font-semibold text-(--color-foreground) truncate">{APP_CONFIG.name}</p>
            <Badge variant="secondary" className="mt-0.5 text-[10px] px-1.5 py-0">
              Admin Panel
            </Badge>
          </div>
        )}
      </div>

      <NavItems collapsed={collapsed} onItemClick={onItemClick} />

      <div className={cn('border-t border-(--color-border) py-3', collapsed ? 'px-2' : 'px-3')}>
        {profile && !collapsed && (
          <div className="flex items-center gap-2 px-2 py-2 mb-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 shrink-0">
              <ShieldCheck className="h-4 w-4 text-(--color-primary)" aria-hidden="true" />
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-medium text-(--color-foreground) truncate">{profile.name}</p>
              <p className="text-xs text-muted-foreground truncate">{profile.email}</p>
            </div>
          </div>
        )}
        <Button
          variant="ghost"
          size={collapsed ? 'icon' : 'sm'}
          className={cn(
            'text-muted-foreground hover:text-(--color-foreground)',
            collapsed ? 'w-full' : 'w-full justify-start'
          )}
          onClick={onSignOut}
          isLoading={isSigningOut}
          aria-label="Sign out"
        >
          <LogOut className={cn('h-4 w-4', !collapsed && 'mr-2')} aria-hidden="true" />
          {!collapsed && 'Sign out'}
        </Button>
      </div>
    </div>
  )
}

function AdminLayout() {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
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
    <div className="flex h-screen overflow-hidden bg-(--color-background)">
      <aside
        className={cn(
          'hidden lg:flex shrink-0 flex-col border-r border-(--color-border) bg-(--color-card) transition-all duration-300',
          sidebarCollapsed ? 'w-14' : 'w-60'
        )}
      >
        <SidebarContent
          collapsed={sidebarCollapsed}
          profile={profile}
          onSignOut={handleSignOut}
          isSigningOut={isSigningOut}
        />
        <button
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 hidden lg:flex h-6 w-6 items-center justify-center rounded-full border border-(--color-border) bg-(--color-card) text-muted-foreground hover:text-(--color-foreground) shadow-sm"
          style={{ left: sidebarCollapsed ? '3.25rem' : '14.75rem' }}
          onClick={() => setSidebarCollapsed((prev) => !prev)}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <ChevronLeft
            className={cn('h-3.5 w-3.5 transition-transform duration-300', sidebarCollapsed && 'rotate-180')}
          />
        </button>
      </aside>

      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 bg-black/40 lg:hidden"
              onClick={() => setSidebarOpen(false)}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: -240 }}
              animate={{ x: 0 }}
              exit={{ x: -240 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="fixed inset-y-0 left-0 z-50 w-60 border-r border-(--color-border) bg-(--color-card) flex flex-col lg:hidden"
            >
              <button
                className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg hover:bg-muted text-muted-foreground"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
              <SidebarContent
                profile={profile}
                onSignOut={handleSignOut}
                isSigningOut={isSigningOut}
                onItemClick={() => setSidebarOpen(false)}
              />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center border-b border-(--color-border) bg-(--color-background) px-4 lg:hidden">
          <button
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-(--color-border) text-(--color-foreground) hover:bg-muted transition-colors"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
            aria-expanded={sidebarOpen}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="ml-3 flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-(--color-primary)">
              <GraduationCap className="h-4 w-4 text-white" aria-hidden="true" />
            </div>
            <span className="text-sm font-semibold text-(--color-foreground)">
              {APP_CONFIG.name}
            </span>
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Admin</Badge>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export { AdminLayout }
