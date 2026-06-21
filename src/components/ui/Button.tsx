import { forwardRef } from 'react'
import type { ButtonHTMLAttributes } from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva } from 'class-variance-authority'
import type { VariantProps } from 'class-variance-authority'
import { Loader2 } from 'lucide-react'
import { cn } from '@/utils/cn'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-ring) focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 select-none',
  {
    variants: {
      variant: {
        primary:
          'bg-(--color-primary) text-primary-foreground shadow-md hover:bg-(--color-primary-700) active:scale-[0.98]',
        secondary:
          'bg-(--color-secondary) text-(--color-secondary-foreground) border border-(--color-border) hover:bg-muted active:scale-[0.98]',
        outline:
          'border border-(--color-border) bg-transparent text-(--color-foreground) hover:bg-muted active:scale-[0.98]',
        ghost:
          'bg-transparent text-(--color-foreground) hover:bg-muted active:scale-[0.98]',
        destructive:
          'bg-destructive text-(--color-destructive-foreground) shadow-md hover:opacity-90 active:scale-[0.98]',
        link: 'text-(--color-primary) underline-offset-4 hover:underline p-0 h-auto',
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-10 px-4',
        lg: 'h-11 px-6 text-base',
        xl: 'h-12 px-8 text-base',
        icon: 'h-10 w-10 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
)

interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean
  loadingText?: string
  asChild?: boolean
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant, size, isLoading, loadingText, children, disabled, asChild = false, ...props },
    ref
  ) => {
    const composedClass = cn(buttonVariants({ variant, size }), className)

    if (asChild) {
      return (
        <Slot ref={ref} className={composedClass} {...props}>
          {children}
        </Slot>
      )
    }

    return (
      <button
        ref={ref}
        className={composedClass}
        disabled={disabled ?? isLoading}
        aria-busy={isLoading}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {isLoading && loadingText ? loadingText : children}
      </button>
    )
  }
)

Button.displayName = 'Button'

export { Button, buttonVariants }
export type { ButtonProps }
