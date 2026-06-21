import type { ReactNode, HTMLAttributes } from 'react'
import { Label } from './Label'
import { cn } from '@/utils/cn'

interface FormFieldProps extends HTMLAttributes<HTMLDivElement> {
  label?: string
  htmlFor?: string
  error?: string
  hint?: string
  required?: boolean
  children: ReactNode
}

function FormField({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
  className,
  ...props
}: FormFieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)} {...props}>
      {label && (
        <Label htmlFor={htmlFor} required={required}>
          {label}
        </Label>
      )}
      {children}
      {hint && !error && (
        <p className="text-xs text-muted-foreground">{hint}</p>
      )}
      {error && (
        <p className="text-xs text-destructive flex items-center gap-1" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export { FormField }
