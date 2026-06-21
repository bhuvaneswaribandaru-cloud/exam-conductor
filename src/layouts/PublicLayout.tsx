import { Outlet } from 'react-router-dom'
import { motion } from 'framer-motion'
import { GraduationCap } from 'lucide-react'
import { APP_CONFIG } from '@/constants/appConfig'

function PublicLayout() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-(--color-background) to-primary-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="mb-8 text-center"
        >
          <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-(--color-primary) shadow-lg mb-4">
            <GraduationCap className="h-7 w-7 text-white" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-(--color-foreground)">
            {APP_CONFIG.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {APP_CONFIG.description}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut', delay: 0.1 }}
        >
          <Outlet />
        </motion.div>
      </div>
    </div>
  )
}

export { PublicLayout }
