import { useEffect, useRef } from 'react'
import { supabase } from '@/supabase/client'
import { useAuth } from './useAuth'
import { logError } from '@/utils/errorFormatter'

const ACTIVITY_UPDATE_INTERVAL_MS = 60_000 // 1 minute

export function useSession() {
  const { user, isAuthenticated } = useAuth()
  const lastUpdateRef = useRef<number>(0)

  useEffect(() => {
    if (!isAuthenticated || !user) return

    const updateLastActivity = async () => {
      const now = Date.now()
      if (now - lastUpdateRef.current < ACTIVITY_UPDATE_INTERVAL_MS) return
      lastUpdateRef.current = now

      try {
        await supabase
          .from('user_sessions')
          .update({ last_activity_at: new Date().toISOString() })
          .eq('user_id', user.id)
          .eq('is_active', true)
      } catch (error) {
        logError('useSession.updateLastActivity', error)
      }
    }

    const handleActivity = () => { void updateLastActivity() }

    window.addEventListener('click', handleActivity, { passive: true })
    window.addEventListener('keydown', handleActivity, { passive: true })

    return () => {
      window.removeEventListener('click', handleActivity)
      window.removeEventListener('keydown', handleActivity)
    }
  }, [isAuthenticated, user])
}
