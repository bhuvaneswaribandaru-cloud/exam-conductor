import type { UserRole } from '@/types'

export const ROLES = {
  USER: 'user' as UserRole,
  ADMIN: 'admin' as UserRole,
} as const

export const ROLE_LABELS: Record<UserRole, string> = {
  user: 'Student',
  admin: 'Administrator',
}
