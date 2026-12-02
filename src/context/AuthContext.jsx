import { useEffect, useMemo, useState } from 'react'
import {
  getCurrentSession,
  signInWithEmailPassword,
  signOut,
  subscribeToAuthChanges,
} from '../services/authService'
import { AuthContext } from './authContext'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true
    let authEventReceived = false

    const subscription = subscribeToAuthChanges((nextSession) => {
      if (!active) return
      authEventReceived = true
      setSession(nextSession)
      setIsLoading(false)
    })

    const restoreSession = async () => {
      try {
        const currentSession = await getCurrentSession()
        if (active && !authEventReceived) setSession(currentSession)
      } catch {
        if (active && !authEventReceived) setSession(null)
      } finally {
        if (active) setIsLoading(false)
      }
    }

    restoreSession()

    return () => {
      active = false
      subscription?.unsubscribe()
    }
  }, [])

  const signIn = async (email, password) => {
    const nextSession = await signInWithEmailPassword(email, password)
    setSession(nextSession)
    return nextSession
  }

  const logout = async () => {
    try {
      await signOut()
    } finally {
      setSession(null)
    }
  }

  const value = useMemo(
    () => ({ session, isLoading, signIn, logout }),
    [session, isLoading]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
