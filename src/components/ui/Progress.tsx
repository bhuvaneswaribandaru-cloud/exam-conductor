import { forwardRef } from 'react'
import * as ProgressPrimitive from '@radix-ui/react-progress'
import { cn } from '@/utils/cn'

interface ProgressProps extends ProgressPrimitive.ProgressProps {
  showLabel?: boolean
  size?: 'sm' | 'md' | 'lg'
  color?: 'primary' | 'success' | 'warning' | 'destructive'
}

const heightMap = {
  sm: 'h-1.5',
  md: 'h-2.5',
  lg: 'h-4',
}

const colorMap = {
  primary: 'bg-(--color-primary)',
  success: 'bg-success',
  warning: 'bg-warning',
  destructive: 'bg-destructive',
}

const Progress = forwardRef<HTMLDivElement, ProgressProps>(
  ({ className, value, showLabel, size = 'md', color = 'primary', ...props }, ref) => (
    <div className="flex items-center gap-3">
      <ProgressPrimitive.Root
        ref={ref}
        value={value}
        className={cn(
          'relative flex-1 overflow-hidden rounded-full bg-muted',
          heightMap[size],
          className
        )}
        {...props}
      >
        <ProgressPrimitive.Indicator
          className={cn('h-full w-full flex-1 transition-all duration-500 ease-out rounded-full', colorMap[color])}
          style={{ transform: `translateX(-${100 - (value ?? 0)}%)` }}
        />
      </ProgressPrimitive.Root>
      {showLabel && (
        <span className="text-sm font-medium tabular-nums text-muted-foreground w-10 text-right">
          {Math.round(value ?? 0)}%
        </span>
      )}
    </div>
  )
)
Progress.displayName = 'Progress'

export { Progress }
export type { ProgressProps }
