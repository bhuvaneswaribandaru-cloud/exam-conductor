import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormField } from '@/components/ui/FormField'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { adminSignInSchema } from '../validation/authSchemas'
import type { AdminSignInFormData } from '../validation/authSchemas'
import { formatError } from '@/utils/errorFormatter'

interface AdminLoginFormProps {
  onSuccess?: () => void
}

function AdminLoginForm({ onSuccess }: AdminLoginFormProps) {
  const { adminSignIn } = useAuth()
  const toast = useToast()
  const [showPassword, setShowPassword] = useState(false)
  const [showSecret, setShowSecret] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AdminSignInFormData>({
    resolver: zodResolver(adminSignInSchema),
  })

  const onSubmit = async (data: AdminSignInFormData) => {
    try {
      await adminSignIn(data)
      toast.success('Welcome, Administrator!', 'You have signed in to the admin panel.')
      onSuccess?.()
    } catch (error) {
      toast.error('Admin sign in failed', formatError(error))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div className="flex items-center gap-2 rounded-lg bg-primary-50 border border-primary-200 px-3 py-2 mb-2">
        <ShieldCheck className="h-4 w-4 text-(--color-primary)" aria-hidden="true" />
        <p className="text-xs text-primary-700 font-medium">
          Administrator access only
        </p>
      </div>

      <FormField label="Email address" htmlFor="admin-email" error={errors.email?.message} required>
        <Input
          id="admin-email"
          type="email"
          autoComplete="email"
          placeholder="admin@example.com"
          error={!!errors.email}
          {...register('email')}
        />
      </FormField>

      <FormField label="Password" htmlFor="admin-password" error={errors.password?.message} required>
        <div className="relative">
          <Input
            id="admin-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Enter your password"
            error={!!errors.password}
            className="pr-10"
            {...register('password')}
          />
          <button
            type="button"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-(--color-foreground) transition-colors"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </FormField>

      <FormField
        label="Admin secret key"
        htmlFor="admin-secret"
        error={errors.adminSecretKey?.message}
        required
      >
        <div className="relative">
          <Input
            id="admin-secret"
            type={showSecret ? 'text' : 'password'}
            autoComplete="off"
            placeholder="Enter your admin secret key"
            error={!!errors.adminSecretKey}
            className="pr-10"
            {...register('adminSecretKey')}
          />
          <button
            type="button"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-(--color-foreground) transition-colors"
            onClick={() => setShowSecret((prev) => !prev)}
            aria-label={showSecret ? 'Hide secret key' : 'Show secret key'}
          >
            {showSecret ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </FormField>

      <Button
        type="submit"
        className="w-full"
        isLoading={isSubmitting}
        loadingText="Signing in..."
      >
        Sign in as Administrator
      </Button>
    </form>
  )
}

export { AdminLoginForm }
