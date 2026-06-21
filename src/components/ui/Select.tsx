import * as SelectPrimitive from '@radix-ui/react-select'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/utils/cn'

interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

interface SelectProps {
  value?: string
  onValueChange?: (value: string) => void
  /** Alias for onValueChange — convenience prop */
  onChange?: (value: string) => void
  placeholder?: string
  options: SelectOption[]
  disabled?: boolean
  error?: boolean
  className?: string
  id?: string
  'aria-label'?: string
}

function Select({
  value,
  onValueChange,
  onChange,
  placeholder = 'Select an option',
  options,
  disabled,
  error,
  className,
  id,
  'aria-label': ariaLabel,
}: SelectProps) {
  const handleChange = onValueChange ?? onChange

  return (
    <SelectPrimitive.Root value={value} onValueChange={handleChange} disabled={disabled}>
      <SelectPrimitive.Trigger
        id={id}
        aria-label={ariaLabel}
        className={cn(
          'flex h-10 w-full items-center justify-between rounded-lg border bg-(--color-background) px-3 py-2 text-sm shadow-sm',
          'placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-offset-1',
          'disabled:cursor-not-allowed disabled:opacity-50',
          'data-placeholder:text-muted-foreground',
          error
            ? 'border-destructive focus:ring-destructive'
            : 'border-(--color-input) focus:ring-(--color-ring)',
          className
        )}
        aria-invalid={error}
      >
        <SelectPrimitive.Value placeholder={placeholder} />
        <SelectPrimitive.Icon>
          <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          className={cn(
            'relative z-50 min-w-32 overflow-hidden rounded-xl border border-(--color-border) bg-(--color-popover) text-(--color-popover-foreground) shadow-lg',
            'data-[state=open]:animate-in data-[state=closed]:animate-out',
            'data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
            'data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95'
          )}
          position="popper"
          sideOffset={4}
        >
          <SelectPrimitive.Viewport className="p-1">
            {options.map((option) => (
              <SelectPrimitive.Item
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className={cn(
                  'relative flex cursor-default select-none items-center rounded-lg py-2 pl-8 pr-3 text-sm outline-none',
                  'focus:bg-(--color-accent) focus:text-(--color-accent-foreground)',
                  'data-disabled:pointer-events-none data-disabled:opacity-50'
                )}
              >
                <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
                  <SelectPrimitive.ItemIndicator>
                    <Check className="h-4 w-4" aria-hidden="true" />
                  </SelectPrimitive.ItemIndicator>
                </span>
                <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  )
}

export { Select }
export type { SelectOption }
