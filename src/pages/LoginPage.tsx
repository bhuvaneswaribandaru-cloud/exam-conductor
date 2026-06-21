import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { LoginForm } from '@/features/auth/components/LoginForm'
import { AdminLoginForm } from '@/features/auth/components/AdminLoginForm'
import { AdminSignupForm } from '@/features/auth/components/AdminSignupForm'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { ROUTES } from '@/constants/routes'
import { getRedirectPath } from '@/utils/routeHelpers'
import { cn } from '@/utils/cn'

type LoginMode = 'user' | 'admin-signin' | 'admin-signup'

function LoginPage() {
  const [mode, setMode] = useState<LoginMode>('user')
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  // Navigate to root and let RootRedirect handle role-based routing.
  // This avoids reading stale auth state from the pre-dispatch closure.
  const handleSuccess = () => {
    const redirectTarget = getRedirectPath(searchParams)
    void navigate('/', { replace: true, state: { redirect: redirectTarget } })
  }

  const modeConfig = {
    user: {
      title: 'Sign in',
      description: 'Welcome back! Sign in to continue learning.',
    },
    'admin-signin': {
      title: 'Admin sign in',
      description: 'Sign in to the administrator panel.',
    },
    'admin-signup': {
      title: 'Admin registration',
      description: 'Create an administrator account.',
    },
  }

  const config = modeConfig[mode]

  return (
    <Card className="shadow-xl border-(--color-border)">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl">{config.title}</CardTitle>
        <CardDescription>{config.description}</CardDescription>
      </CardHeader>

      <CardContent>
        <AnimatePresence mode="wait">
          <motion.div
            key={mode}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {mode === 'user' && <LoginForm onSuccess={handleSuccess} />}
            {mode === 'admin-signin' && <AdminLoginForm onSuccess={handleSuccess} />}
            {mode === 'admin-signup' && <AdminSignupForm onSuccess={handleSuccess} />}
          </motion.div>
        </AnimatePresence>

        {/* Links section */}
        <div className="mt-5 space-y-3">
          {mode === 'user' ? (
            <>
              <p className="text-center text-sm text-muted-foreground">
                Don&apos;t have an account?{' '}
                <Link
                  to={ROUTES.SIGNUP}
                  className="font-medium text-(--color-primary) hover:underline"
                >
                  Create account
                </Link>
              </p>
              <div className="relative">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="w-full border-t border-(--color-border)" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-(--color-card) px-3 text-xs text-muted-foreground">
                    Administrator
                  </span>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setMode('admin-signin')}
                  className={cn(
                    'flex-1 rounded-lg border border-(--color-border) py-2 text-xs font-medium transition-colors',
                    'text-muted-foreground hover:bg-muted hover:text-(--color-foreground)'
                  )}
                >
                  Admin sign in
                </button>
                <button
                  onClick={() => setMode('admin-signup')}
                  className={cn(
                    'flex-1 rounded-lg border border-(--color-border) py-2 text-xs font-medium transition-colors',
                    'text-muted-foreground hover:bg-muted hover:text-(--color-foreground)'
                  )}
                >
                  Admin sign up
                </button>
              </div>
            </>
          ) : (
            <button
              onClick={() => setMode('user')}
              className="block w-full text-center text-sm text-(--color-primary) hover:underline font-medium"
            >
              ← Back to user sign in
            </button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export { LoginPage }
