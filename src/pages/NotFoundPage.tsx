import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Home, SearchX } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ROUTES } from '@/constants/routes'

function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-(--color-background) p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center max-w-md"
      >
        <div className="mb-6 flex justify-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-muted">
            <SearchX className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
          </div>
        </div>

        <h1 className="text-6xl font-bold text-(--color-primary)">404</h1>
        <h2 className="mt-3 text-xl font-semibold text-(--color-foreground)">
          Page not found
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you are looking for doesn&apos;t exist or has been moved.
        </p>

        <Button asChild className="mt-8">
          <Link to={ROUTES.LOGIN}>
            <Home className="mr-2 h-4 w-4" aria-hidden="true" />
            Back to home
          </Link>
        </Button>
      </motion.div>
    </div>
  )
}

export { NotFoundPage }
