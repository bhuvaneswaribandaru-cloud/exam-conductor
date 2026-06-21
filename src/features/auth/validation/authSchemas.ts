import { z } from 'zod'
import { emailSchema, passwordSchema, nameSchema } from '@/validation/commonSchemas'

export const signUpSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
})

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
})

export const adminSignUpSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  adminSecretKey: z.string().min(1, 'Admin secret key is required'),
})

export const adminSignInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
  adminSecretKey: z.string().min(1, 'Admin secret key is required'),
})

export type SignUpFormData = z.infer<typeof signUpSchema>
export type SignInFormData = z.infer<typeof signInSchema>
export type AdminSignUpFormData = z.infer<typeof adminSignUpSchema>
export type AdminSignInFormData = z.infer<typeof adminSignInSchema>
