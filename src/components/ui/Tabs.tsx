import { forwardRef } from 'react'
import * as TabsPrimitive from '@radix-ui/react-tabs'
import { cn } from '@/utils/cn'

const Tabs = TabsPrimitive.Root

const TabsList = forwardRef<
  HTMLDivElement,
  TabsPrimitive.TabsListProps & { variant?: 'line' | 'pills' }
>(({ className, variant = 'line', ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      variant === 'line'
        ? 'flex items-center gap-0 border-b border-(--color-border)'
        : 'inline-flex items-center gap-1 rounded-lg bg-muted p-1',
      className
    )}
    {...props}
  />
))
TabsList.displayName = 'TabsList'

const TabsTrigger = forwardRef<
  HTMLButtonElement,
  TabsPrimitive.TabsTriggerProps & { variant?: 'line' | 'pills' }
>(({ className, variant = 'line', ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      'inline-flex items-center gap-2 whitespace-nowrap text-sm font-medium transition-all',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-ring) focus-visible:ring-offset-2',
      'disabled:pointer-events-none disabled:opacity-50',
      variant === 'line'
        ? [
            'border-b-2 border-transparent px-4 py-2.5 -mb-px text-muted-foreground',
            'hover:text-(--color-foreground)',
            'data-[state=active]:border-(--color-primary) data-[state=active]:text-(--color-primary)',
          ]
        : [
            'rounded-md px-3 py-1.5 text-muted-foreground',
            'hover:text-(--color-foreground)',
            'data-[state=active]:bg-(--color-background) data-[state=active]:text-(--color-foreground) data-[state=active]:shadow-sm',
          ],
      className
    )}
    {...props}
  />
))
TabsTrigger.displayName = 'TabsTrigger'

const TabsContent = forwardRef<HTMLDivElement, TabsPrimitive.TabsContentProps>(
  ({ className, ...props }, ref) => (
    <TabsPrimitive.Content
      ref={ref}
      className={cn(
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-ring) focus-visible:ring-offset-2',
        className
      )}
      {...props}
    />
  )
)
TabsContent.displayName = 'TabsContent'

export { Tabs, TabsList, TabsTrigger, TabsContent }
