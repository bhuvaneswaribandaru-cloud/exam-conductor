import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { PageLoader } from '@/components/ui/Loader'
import { ROUTES } from '@/constants/routes'
import { buildRedirectUrl } from '@/utils/routeHelpers'

function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <PageLoader message="Verifying your session..." />
  }

  if (!isAuthenticated) {
    return <Navigate to={buildRedirectUrl(location.pathname)} replace />
  }

  return <Outlet />
}

function AdminRoute() {
  const { isAuthenticated, isLoading, role } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <PageLoader message="Verifying admin access..." />
  }

  if (!isAuthenticated) {
    return <Navigate to={buildRedirectUrl(location.pathname)} replace />
  }

  if (role !== 'admin') {
    return <Navigate to={ROUTES.DASHBOARD} replace />
  }

  return <Outlet />
}

export { ProtectedRoute, AdminRoute }
