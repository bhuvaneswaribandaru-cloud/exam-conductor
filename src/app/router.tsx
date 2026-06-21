import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { ProtectedRoute, AdminRoute } from '@/components/common/ProtectedRoute'
import { PublicLayout } from '@/layouts/PublicLayout'
import { PageLoader } from '@/components/ui/Loader'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/features/auth/hooks/useAuth'

// ─── Lazy page imports ────────────────────────────────────────────────────────

const LoginPage = lazy(() => import('@/pages/LoginPage').then((m) => ({ default: m.LoginPage })))
const SignupPage = lazy(() => import('@/pages/SignupPage').then((m) => ({ default: m.SignupPage })))

const AuthenticatedLayout = lazy(() =>
  import('@/layouts/AuthenticatedLayout').then((m) => ({ default: m.AuthenticatedLayout }))
)
const AdminLayout = lazy(() =>
  import('@/layouts/AdminLayout').then((m) => ({ default: m.AdminLayout }))
)

// User pages
const UserDashboardPage = lazy(() =>
  import('@/pages/UserDashboardPage').then((m) => ({ default: m.UserDashboardPage }))
)
const ExamPage = lazy(() =>
  import('@/pages/ExamPage').then((m) => ({ default: m.ExamPage }))
)

// Admin pages
const AdminDashboardPage = lazy(() =>
  import('@/features/admin/pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
)
const AdminQuestionsPage = lazy(() =>
  import('@/features/admin/pages/AdminQuestionsPage').then((m) => ({ default: m.AdminQuestionsPage }))
)
const AdminImportPage = lazy(() =>
  import('@/features/admin/pages/AdminImportPage').then((m) => ({ default: m.AdminImportPage }))
)
const AdminTopicsPage = lazy(() =>
  import('@/features/admin/pages/AdminTopicsPage').then((m) => ({ default: m.AdminTopicsPage }))
)
const AdminSubtopicsPage = lazy(() =>
  import('@/features/admin/pages/AdminSubtopicsPage').then((m) => ({ default: m.AdminSubtopicsPage }))
)
const AdminResourcesPage = lazy(() =>
  import('@/features/admin/pages/AdminResourcesPage').then((m) => ({ default: m.AdminResourcesPage }))
)
const AdminAnalyticsPage = lazy(() =>
  import('@/features/admin/pages/AdminAnalyticsPage').then((m) => ({ default: m.AdminAnalyticsPage }))
)
const AdminUsersPage = lazy(() =>
  import('@/features/admin/pages/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
)
const AdminReportsPage = lazy(() =>
  import('@/features/admin/pages/AdminReportsPage').then((m) => ({ default: m.AdminReportsPage }))
)
const AdminSettingsPage = lazy(() =>
  import('@/features/admin/pages/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
)

const NotFoundPage = lazy(() =>
  import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
)

// ─── Root redirect ────────────────────────────────────────────────────────────

function RootRedirect() {
  const { isAuthenticated, isLoading, role } = useAuth()
  const location = useLocation()
  const state = location.state as { redirect?: string } | null

  if (isLoading) return <PageLoader />
  if (!isAuthenticated) return <Navigate to={ROUTES.LOGIN} replace />
  if (role === 'admin') return <Navigate to={ROUTES.ADMIN.DASHBOARD} replace />

  const destination = state?.redirect ?? ROUTES.DASHBOARD
  return <Navigate to={destination} replace />
}

// ─── Router ───────────────────────────────────────────────────────────────────

function AppRouter() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Root redirect */}
          <Route path="/" element={<RootRedirect />} />

          {/* Public routes */}
          <Route element={<PublicLayout />}>
            <Route path={ROUTES.LOGIN} element={<LoginPage />} />
            <Route path={ROUTES.SIGNUP} element={<SignupPage />} />
          </Route>

          {/* Authenticated user routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AuthenticatedLayout />}>
              <Route path={ROUTES.DASHBOARD} element={<UserDashboardPage />} />
              <Route path={ROUTES.EXAM} element={<ExamPage />} />
            </Route>
          </Route>

          {/* Admin routes */}
          <Route element={<AdminRoute />}>
            <Route element={<AdminLayout />}>
              <Route path={ROUTES.ADMIN.ROOT} element={<Navigate to={ROUTES.ADMIN.DASHBOARD} replace />} />
              <Route path={ROUTES.ADMIN.DASHBOARD} element={<AdminDashboardPage />} />
              <Route path={ROUTES.ADMIN.QUESTIONS} element={<AdminQuestionsPage />} />
              <Route path={ROUTES.ADMIN.EXCEL_IMPORT} element={<AdminImportPage />} />
              <Route path={ROUTES.ADMIN.TOPICS} element={<AdminTopicsPage />} />
              <Route path={ROUTES.ADMIN.SUBTOPICS} element={<AdminSubtopicsPage />} />
              <Route path={ROUTES.ADMIN.RESOURCES} element={<AdminResourcesPage />} />
              <Route path={ROUTES.ADMIN.ANALYTICS} element={<AdminAnalyticsPage />} />
              <Route path={ROUTES.ADMIN.USERS} element={<AdminUsersPage />} />
              <Route path={ROUTES.ADMIN.REPORTS} element={<AdminReportsPage />} />
              <Route path={ROUTES.ADMIN.SETTINGS} element={<AdminSettingsPage />} />
            </Route>
          </Route>

          {/* 404 */}
          <Route path={ROUTES.NOT_FOUND} element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

export { AppRouter }
