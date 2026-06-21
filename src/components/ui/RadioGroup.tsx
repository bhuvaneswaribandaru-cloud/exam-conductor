import { forwardRef } from 'react'
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group'
import { cn } from '@/utils/cn'

const RadioGroup = forwardRef<
  HTMLDivElement,
  RadioGroupPrimitive.RadioGroupProps
>(({ className, ...props }, ref) => (
  <RadioGroupPrimitive.Root
    ref={ref}
    className={cn('flex flex-col gap-2', className)}
    {...props}
  />
))
RadioGroup.displayName = 'RadioGroup'

interface RadioGroupItemProps extends RadioGroupPrimitive.RadioGroupItemProps {
  label?: string
}

const RadioGroupItem = forwardRef<HTMLButtonElement, RadioGroupItemProps>(
  ({ className, label, id, value, ...props }, ref) => {
    const itemId = id ?? `radio-${value}`
    return (
      <div className="flex items-center gap-2.5">
        <RadioGroupPrimitive.Item
          ref={ref}
          id={itemId}
          value={value}
          className={cn(
            'h-4 w-4 rounded-full border border-(--color-border) bg-(--color-background)',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-ring) focus-visible:ring-offset-2',
            'disabled:cursor-not-allowed disabled:opacity-50',
            'data-[state=checked]:border-(--color-primary)',
            'transition-colors',
            className
          )}
          {...props}
        >
          <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
            <div className="h-2 w-2 rounded-full bg-(--color-primary)" />
          </RadioGroupPrimitive.Indicator>
        </RadioGroupPrimitive.Item>
        {label && (
          <label
            htmlFor={itemId}
            className="text-sm font-medium leading-none cursor-pointer select-none text-(--color-foreground)"
          >
            {label}
          </label>
        )}
      </div>
    )
  }
)
RadioGroupItem.displayName = 'RadioGroupItem'

export { RadioGroup, RadioGroupItem }
