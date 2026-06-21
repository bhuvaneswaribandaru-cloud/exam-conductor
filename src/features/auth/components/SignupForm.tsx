import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormField } from '@/components/ui/FormField'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { signUpSchema } from '../validation/authSchemas'
import type { SignUpFormData } from '../validation/authSchemas'
import { formatError } from '@/utils/errorFormatter'
import { EMAIL_CONFIRMATION_REQUIRED } from '../services/authService'

interface SignupFormProps {
  onSuccess?: () => void
}

function SignupForm({ onSuccess }: SignupFormProps) {
  const { signUp } = useAuth()
  const toast = useToast()
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpFormData>({
    resolver: zodResolver(signUpSchema),
  })

  const onSubmit = async (data: SignUpFormData) => {
    try {
      await signUp(data)
      toast.success('Account created!', 'Welcome to AI Exam Conductor.')
      onSuccess?.()
    } catch (error) {
      if ((error as Error).message === EMAIL_CONFIRMATION_REQUIRED) {
        toast.success('Account created!', 'Check your email to confirm your account, then sign in.')
      } else {
        toast.error('Sign up failed', formatError(error))
      }
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <FormField label="Full name" htmlFor="name" error={errors.name?.message} required>
        <Input
          id="name"
          type="text"
          autoComplete="name"
          placeholder="Jane Smith"
          error={!!errors.name}
          {...register('name')}
        />
      </FormField>

      <FormField label="Email address" htmlFor="email" error={errors.email?.message} required>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={!!errors.email}
          {...register('email')}
        />
      </FormField>

      <FormField
        label="Password"
        htmlFor="password"
        error={errors.password?.message}
        hint="Must be at least 8 characters with uppercase, lowercase, and a number"
        required
      >
        <div className="relative">
          <Input
            id="password"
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

      <Button
        type="submit"
        className="w-full"
        isLoading={isSubmitting}
        loadingText="Creating account..."
      >
        Create account
      </Button>
    </form>
  )
}

export { SignupForm }
