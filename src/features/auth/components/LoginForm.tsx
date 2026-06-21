import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormField } from '@/components/ui/FormField'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { signInSchema } from '../validation/authSchemas'
import type { SignInFormData } from '../validation/authSchemas'
import { formatError } from '@/utils/errorFormatter'

interface LoginFormProps {
  onSuccess?: () => void
}

function LoginForm({ onSuccess }: LoginFormProps) {
  const { signIn } = useAuth()
  const toast = useToast()
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInFormData>({
    resolver: zodResolver(signInSchema),
  })

  const onSubmit = async (data: SignInFormData) => {
    try {
      await signIn(data)
      toast.success('Welcome back!', 'You have successfully signed in.')
      onSuccess?.()
    } catch (error) {
      toast.error('Sign in failed', formatError(error))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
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

      <FormField label="Password" htmlFor="password" error={errors.password?.message} required>
        <div className="relative">
          <Input
            id="password"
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

      <Button
        type="submit"
        className="w-full"
        isLoading={isSubmitting}
        loadingText="Signing in..."
      >
        Sign in
      </Button>
    </form>
  )
}

export { LoginForm }
