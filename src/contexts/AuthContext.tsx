import { createContext, useContext, useEffect, useReducer, useCallback } from 'react'
import type { ReactNode } from 'react'
import { supabase } from '@/supabase/client'
import { authService } from '@/features/auth/services/authService'
import { logError } from '@/utils/errorFormatter'
import type { AuthContextValue, AuthState, SignUpData, SignInData, AdminSignUpData, AdminSignInData } from '@/features/auth/types/auth.types'
import type { Profile } from '@/types'

type AuthAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_USER'; payload: { profile: Profile } }
  | { type: 'CLEAR_USER' }

const initialState: AuthState = {
  user: null,
  profile: null,
  role: null,
  isAuthenticated: false,
  isLoading: true,
}

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload }
    case 'SET_USER':
      return {
        ...state,
        profile: action.payload.profile,
        user: { id: action.payload.profile.userId, email: action.payload.profile.email },
        role: action.payload.profile.role,
        isAuthenticated: true,
        isLoading: false,
      }
    case 'CLEAR_USER':
      return { ...initialState, isLoading: false }
    default:
      return state
  }
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, initialState)

  const loadUserProfile = useCallback(async (userId: string) => {
    const profile = await authService.fetchProfile(userId)
    if (profile) {
      dispatch({ type: 'SET_USER', payload: { profile } })
    } else {
      dispatch({ type: 'CLEAR_USER' })
    }
  }, [])

  useEffect(() => {
    let mounted = true

    const initializeAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (!mounted) return

        if (session?.user) {
          await loadUserProfile(session.user.id)
        } else {
          dispatch({ type: 'CLEAR_USER' })
        }
      } catch (error) {
        logError('AuthContext.initializeAuth', error)
        if (mounted) dispatch({ type: 'CLEAR_USER' })
      }
    }

    void initializeAuth()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return

      if (event === 'SIGNED_OUT' || !session) {
        dispatch({ type: 'CLEAR_USER' })
        return
      }

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        if (session.user) {
          await loadUserProfile(session.user.id)
        }
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [loadUserProfile])

  const signUp = useCallback(async (data: SignUpData) => {
    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      const profile = await authService.signUp(data)
      dispatch({ type: 'SET_USER', payload: { profile } })
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false })
      throw error
    }
  }, [])

  const signIn = useCallback(async (data: SignInData) => {
    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      const profile = await authService.signIn(data)
      dispatch({ type: 'SET_USER', payload: { profile } })
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false })
      throw error
    }
  }, [])

  const adminSignUp = useCallback(async (data: AdminSignUpData) => {
    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      const profile = await authService.adminSignUp(data)
      dispatch({ type: 'SET_USER', payload: { profile } })
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false })
      throw error
    }
  }, [])

  const adminSignIn = useCallback(async (data: AdminSignInData) => {
    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      const profile = await authService.adminSignIn(data)
      dispatch({ type: 'SET_USER', payload: { profile } })
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false })
      throw error
    }
  }, [])

  const signOut = useCallback(async () => {
    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      await authService.signOut()
      dispatch({ type: 'CLEAR_USER' })
    } catch (error) {
      logError('AuthContext.signOut', error)
      dispatch({ type: 'CLEAR_USER' })
    }
  }, [])

  const value: AuthContextValue = {
    ...state,
    signUp,
    signIn,
    adminSignUp,
    adminSignIn,
    signOut,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuthContext(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuthContext must be used within an AuthProvider')
  }
  return context
}
