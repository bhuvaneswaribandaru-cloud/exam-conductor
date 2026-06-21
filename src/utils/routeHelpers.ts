import { ROUTES } from '@/constants/routes'

export function getRedirectPath(searchParams: URLSearchParams): string {
  const redirect = searchParams.get('redirect')
  if (redirect && redirect.startsWith('/') && !redirect.startsWith('//')) {
    return redirect
  }
  return ROUTES.DASHBOARD
}

export function buildRedirectUrl(intendedPath: string): string {
  return `${ROUTES.LOGIN}?redirect=${encodeURIComponent(intendedPath)}`
}

export function isAdminRoute(pathname: string): boolean {
  return pathname.startsWith(ROUTES.ADMIN.ROOT)
}

export function isPublicRoute(pathname: string): boolean {
  return pathname === ROUTES.LOGIN || pathname === ROUTES.SIGNUP
}
