import { z } from 'zod'

export const uuidSchema = z.string().uuid()

export const urlSchema = z
  .string()
  .url('Please enter a valid URL starting with http:// or https://')

export const emailSchema = z
  .string()
  .min(1, 'Email is required')
  .email('Please enter a valid email address')
  .transform((v) => v.trim().toLowerCase())

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')

export const nameSchema = z
  .string()
  .min(2, 'Name must be at least 2 characters')
  .max(100, 'Name must be less than 100 characters')
  .transform((v) => v.trim().replace(/\s+/g, ' '))
