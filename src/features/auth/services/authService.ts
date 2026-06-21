import { supabase } from '@/supabase/client'
import { formatAuthError, logError } from '@/utils/errorFormatter'
import { normalizeEmail, normalizeName } from '@/utils/validators'
import type { Profile } from '@/types'
import type { SignUpData, SignInData, AdminSignUpData, AdminSignInData } from '../types/auth.types'

// Sentinel thrown when signUp() succeeds but email confirmation is required.
// The caller should show a success/confirmation message rather than an error.
export const EMAIL_CONFIRMATION_REQUIRED = 'EMAIL_CONFIRMATION_REQUIRED' as const

function validateAdminSecret(providedKey: string): boolean {
  const expectedKey = import.meta.env.VITE_ADMIN_SECRET as string | undefined
  if (!expectedKey) {
    logError('AuthService', 'VITE_ADMIN_SECRET is not configured')
    return false
  }
  return providedKey === expectedKey
}

// profileId must be profiles.id (NOT auth.users.id).
// user_sessions.user_id is a FK to profiles(id), not to auth.users(id).
async function createSession(profileId: string): Promise<void> {
  const sessionToken = crypto.randomUUID()

  // Deactivate existing sessions for this profile. RLS (user_sessions_update_own)
  // automatically scopes the UPDATE to the current authenticated user, but we
  // also filter by user_id to be explicit and avoid touching other users' rows.
  await supabase
    .from('user_sessions')
    .update({ is_active: false })
    .eq('user_id', profileId)
    .eq('is_active', true)

  const { error } = await supabase.from('user_sessions').insert({
    user_id: profileId,
    session_token: sessionToken,
    is_active: true,
    last_activity_at: new Date().toISOString(),
  })

  if (error) {
    logError('AuthService.createSession', error)
  }
}

async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null
    logError('AuthService.fetchProfile', error)
    return null
  }

  if (!data) return null

  return {
    id: data.id,
    userId: data.user_id,
    name: data.name,
    email: data.email,
    role: data.role,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  }
}

export const authService = {
  async signUp(data: SignUpData): Promise<Profile> {
    const { data: authData, error } = await supabase.auth.signUp({
      email: normalizeEmail(data.email),
      password: data.password,
      options: {
        // Pass name and role in metadata so the handle_new_user() trigger
        // can read them when it creates the profiles row.
        data: {
          name: normalizeName(data.name),
          role: 'user',
        },
      },
    })

    if (error) throw new Error(formatAuthError(error))
    if (!authData.user) throw new Error('Sign up failed. Please try again.')

    // When email confirmation is enabled, signUp() returns session=null.
    // The trigger has already created the profile row, but the client has
    // no JWT so fetchProfile() would return 401.
    // The user must confirm their email, then sign in normally.
    if (!authData.session) {
      throw new Error(EMAIL_CONFIRMATION_REQUIRED)
    }

    // Profile created by the handle_new_user() trigger — just fetch it.
    const profile = await fetchProfile(authData.user.id)
    if (!profile) throw new Error('Failed to load profile after sign up.')

    await createSession(profile.id)
    return profile
  },

  async signIn(data: SignInData): Promise<Profile> {
    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email: normalizeEmail(data.email),
      password: data.password,
    })

    if (error) throw new Error(formatAuthError(error))
    if (!authData.user) throw new Error('Sign in failed. Please try again.')

    const profile = await fetchProfile(authData.user.id)
    if (!profile) throw new Error('User profile not found. Please contact support.')
    if (profile.role !== 'user') throw new Error('This account is not a standard user account.')

    await createSession(profile.id)
    return profile
  },

  async adminSignUp(data: AdminSignUpData): Promise<Profile> {
    if (!validateAdminSecret(data.adminSecretKey)) {
      throw new Error('Invalid admin secret key. Please verify your credentials.')
    }

    const { data: authData, error } = await supabase.auth.signUp({
      email: normalizeEmail(data.email),
      password: data.password,
      options: {
        data: {
          name: normalizeName(data.name),
          role: 'admin',
        },
      },
    })

    if (error) throw new Error(formatAuthError(error))
    if (!authData.user) throw new Error('Admin sign up failed. Please try again.')

    if (!authData.session) {
      throw new Error(EMAIL_CONFIRMATION_REQUIRED)
    }

    const profile = await fetchProfile(authData.user.id)
    if (!profile) throw new Error('Failed to load admin profile after sign up.')

    await createSession(profile.id)
    return profile
  },

  async adminSignIn(data: AdminSignInData): Promise<Profile> {
    if (!validateAdminSecret(data.adminSecretKey)) {
      throw new Error('Invalid admin secret key. Please verify your credentials.')
    }

    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email: normalizeEmail(data.email),
      password: data.password,
    })

    if (error) throw new Error(formatAuthError(error))
    if (!authData.user) throw new Error('Admin sign in failed. Please try again.')

    const profile = await fetchProfile(authData.user.id)
    if (!profile) throw new Error('Admin profile not found. Please contact support.')
    if (profile.role !== 'admin') {
      await supabase.auth.signOut()
      throw new Error('This account does not have administrator privileges.')
    }

    await createSession(profile.id)
    return profile
  },

  async signOut(): Promise<void> {
    // The RLS policy user_sessions_update_own scopes the UPDATE to the current
    // user's rows (WHERE user_id = profiles.id for auth.uid()). No explicit
    // user_id filter needed — and passing auth.users.id would match nothing
    // since user_sessions.user_id stores profiles.id.
    await supabase
      .from('user_sessions')
      .update({ is_active: false })
      .eq('is_active', true)

    const { error } = await supabase.auth.signOut()
    if (error) {
      logError('AuthService.signOut', error)
    }
  },

  fetchProfile,

  async getCurrentUser() {
    const { data: { user } } = await supabase.auth.getUser()
    return user
  },
}
