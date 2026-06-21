import type { Profile, UserRole } from '@/types'

export interface AuthUser {
  id: string
  email: string
}

export interface AuthState {
  user: AuthUser | null
  profile: Profile | null
  role: UserRole | null
  isAuthenticated: boolean
  isLoading: boolean
}

export interface SignUpData {
  name: string
  email: string
  password: string
}

export interface SignInData {
  email: string
  password: string
}

export interface AdminSignUpData extends SignUpData {
  adminSecretKey: string
}

export interface AdminSignInData extends SignInData {
  adminSecretKey: string
}

export interface AuthContextValue extends AuthState {
  signUp: (data: SignUpData) => Promise<void>
  signIn: (data: SignInData) => Promise<void>
  adminSignUp: (data: AdminSignUpData) => Promise<void>
  adminSignIn: (data: AdminSignInData) => Promise<void>
  signOut: () => Promise<void>
}
