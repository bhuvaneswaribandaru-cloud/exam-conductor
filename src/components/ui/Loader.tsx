import { Loader2 } from 'lucide-react'
import { cn } from '@/utils/cn'

interface LoaderProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
  label?: string
}

const sizeMap = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
}

function Loader({ size = 'md', className, label = 'Loading...' }: LoaderProps) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cn('flex items-center justify-center', className)}
    >
      <Loader2
        className={cn('animate-spin text-(--color-primary)', sizeMap[size])}
        aria-hidden="true"
      />
      <span className="sr-only">{label}</span>
    </div>
  )
}

interface PageLoaderProps {
  message?: string
}

function PageLoader({ message = 'Loading...' }: PageLoaderProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-(--color-background)">
      <div className="flex flex-col items-center gap-4">
        <Loader size="lg" label={message} />
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
    </div>
  )
}

export { Loader, PageLoader }
