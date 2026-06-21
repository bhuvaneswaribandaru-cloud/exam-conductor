import type { HTMLAttributes } from 'react'
import { cva } from 'class-variance-authority'
import type { VariantProps } from 'class-variance-authority'
import { cn } from '@/utils/cn'

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-(--color-ring) focus:ring-offset-2',
  {
    variants: {
      variant: {
        default:
          'border-transparent bg-(--color-primary) text-primary-foreground',
        secondary:
          'border-transparent bg-muted text-muted-foreground',
        outline:
          'border-(--color-border) text-(--color-foreground)',
        success:
          'border-transparent bg-success text-(--color-success-foreground)',
        destructive:
          'border-transparent bg-destructive text-(--color-destructive-foreground)',
        warning:
          'border-transparent bg-warning text-(--color-warning-foreground)',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
