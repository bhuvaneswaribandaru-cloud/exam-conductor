import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormField } from '@/components/ui/FormField'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { adminSignUpSchema } from '../validation/authSchemas'
import type { AdminSignUpFormData } from '../validation/authSchemas'
import { formatError } from '@/utils/errorFormatter'
import { EMAIL_CONFIRMATION_REQUIRED } from '../services/authService'

interface AdminSignupFormProps {
  onSuccess?: () => void
}

function AdminSignupForm({ onSuccess }: AdminSignupFormProps) {
  const { adminSignUp } = useAuth()
  const toast = useToast()
  const [showPassword, setShowPassword] = useState(false)
  const [showSecret, setShowSecret] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AdminSignUpFormData>({
    resolver: zodResolver(adminSignUpSchema),
  })

  const onSubmit = async (data: AdminSignUpFormData) => {
    try {
      await adminSignUp(data)
      toast.success('Admin account created!', 'Welcome to the admin panel.')
      onSuccess?.()
    } catch (error) {
      if ((error as Error).message === EMAIL_CONFIRMATION_REQUIRED) {
        toast.success('Admin account created!', 'Check your email to confirm your account, then sign in.')
      } else {
        toast.error('Admin sign up failed', formatError(error))
      }
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div className="flex items-center gap-2 rounded-lg bg-primary-50 border border-primary-200 px-3 py-2 mb-2">
        <ShieldCheck className="h-4 w-4 text-(--color-primary)" aria-hidden="true" />
        <p className="text-xs text-primary-700 font-medium">
          Administrator registration — requires secret key
        </p>
      </div>

      <FormField label="Full name" htmlFor="admin-name" error={errors.name?.message} required>
        <Input
          id="admin-name"
          type="text"
          autoComplete="name"
          placeholder="Admin Name"
          error={!!errors.name}
          {...register('name')}
        />
      </FormField>

      <FormField label="Email address" htmlFor="admin-reg-email" error={errors.email?.message} required>
        <Input
          id="admin-reg-email"
          type="email"
          autoComplete="email"
          placeholder="admin@example.com"
          error={!!errors.email}
          {...register('email')}
        />
      </FormField>

      <FormField
        label="Password"
        htmlFor="admin-reg-password"
        error={errors.password?.message}
        hint="Must be at least 8 characters with uppercase, lowercase, and a number"
        required
      >
        <div className="relative">
          <Input
            id="admin-reg-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Create a strong password"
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
        htmlFor="admin-reg-secret"
        error={errors.adminSecretKey?.message}
        required
      >
        <div className="relative">
          <Input
            id="admin-reg-secret"
            type={showSecret ? 'text' : 'password'}
            autoComplete="off"
            placeholder="Enter the admin secret key"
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
        loadingText="Creating admin account..."
      >
        Create admin account
      </Button>
    </form>
  )
}

export { AdminSignupForm }
