import type { AuthError } from '@supabase/supabase-js'

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  'Invalid login credentials': 'The email or password you entered is incorrect.',
  'Email not confirmed': 'Please check your email and confirm your account before logging in.',
  'User already registered': 'An account with this email address already exists.',
  'Password should be at least 6 characters': 'Your password must be at least 8 characters long.',
  'Unable to validate email address: invalid format': 'Please enter a valid email address.',
  'Email rate limit exceeded': 'Too many attempts. Please wait a few minutes and try again.',
  'signup_disabled': 'New registrations are temporarily disabled. Please try again later.',
}

export function formatAuthError(error: AuthError | Error): string {
  const message = error.message

  for (const [pattern, friendly] of Object.entries(AUTH_ERROR_MESSAGES)) {
    if (message.includes(pattern)) return friendly
  }

  return 'Something went wrong. Please try again.'
}

export function formatError(error: unknown): string {
  if (error instanceof Error) {
    return formatAuthError(error)
  }

  if (typeof error === 'string') return error

  return 'An unexpected error occurred. Please try again.'
}

export function logError(context: string, error: unknown): void {
  console.error(`[${context}]`, error)
}
