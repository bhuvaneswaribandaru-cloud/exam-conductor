import { forwardRef } from 'react'
import * as CheckboxPrimitive from '@radix-ui/react-checkbox'
import { Check, Minus } from 'lucide-react'
import { cn } from '@/utils/cn'

interface CheckboxProps extends CheckboxPrimitive.CheckboxProps {
  label?: string
  indeterminate?: boolean
}

const Checkbox = forwardRef<HTMLButtonElement, CheckboxProps>(
  ({ className, label, indeterminate, id, ...props }, ref) => {
    const checkboxId = id ?? label?.toLowerCase().replace(/\s+/g, '-')

    return (
      <div className="flex items-center gap-2">
        <CheckboxPrimitive.Root
          ref={ref}
          id={checkboxId}
          checked={indeterminate ? 'indeterminate' : props.checked}
          className={cn(
            'peer h-4 w-4 shrink-0 rounded-[4px] border border-(--color-border) bg-(--color-background)',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-ring) focus-visible:ring-offset-2',
            'disabled:cursor-not-allowed disabled:opacity-50',
            'data-[state=checked]:bg-(--color-primary) data-[state=checked]:border-(--color-primary) data-[state=checked]:text-primary-foreground',
            'data-[state=indeterminate]:bg-(--color-primary) data-[state=indeterminate]:border-(--color-primary) data-[state=indeterminate]:text-primary-foreground',
            'transition-colors',
            className
          )}
          {...props}
        >
          <CheckboxPrimitive.Indicator className="flex items-center justify-center text-current">
            {indeterminate ? (
              <Minus className="h-3 w-3" />
            ) : (
              <Check className="h-3 w-3" />
            )}
          </CheckboxPrimitive.Indicator>
        </CheckboxPrimitive.Root>
        {label && (
          <label
            htmlFor={checkboxId}
            className="text-sm font-medium leading-none cursor-pointer select-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-(--color-foreground)"
          >
            {label}
          </label>
        )}
      </div>
    )
  }
)

Checkbox.displayName = 'Checkbox'

export { Checkbox }
export type { CheckboxProps }
