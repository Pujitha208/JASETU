import { useEffect, useMemo, useState } from 'react'
import {
  getCurrentSession,
  getUserProfile,
  signInWithEmailPassword,
  signOut,
  subscribeToAuthChanges,
} from '../services/authService'
import { AuthContext } from './authContext'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [profileError, setProfileError] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true
    let authEventReceived = false

    const syncSessionAndProfile = async (nextSession) => {
      if (!active) return
      setSession(nextSession)

      if (!nextSession?.user?.id) {
        setProfile(null)
        setProfileError('')
        setIsLoading(false)
        return
      }

      try {
        const userProfile = await getUserProfile(nextSession.user.id)
        if (!active) return
        setProfile(userProfile)
        setProfileError(userProfile ? '' : 'User profile not found.')
      } catch (error) {
        if (!active) return
        setProfile(null)
        setProfileError(error?.message || 'Unable to load user profile.')
      } finally {
        if (active) setIsLoading(false)
      }
    }

    const subscription = subscribeToAuthChanges((nextSession) => {
      if (!active) return
      authEventReceived = true
      setIsLoading(true)
      syncSessionAndProfile(nextSession)
    })

    const restoreSession = async () => {
      try {
        const currentSession = await getCurrentSession()
        if (active && !authEventReceived) {
          await syncSessionAndProfile(currentSession)
        }
      } catch {
        if (active && !authEventReceived) {
          setSession(null)
          setProfile(null)
          setProfileError('')
          setIsLoading(false)
        }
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
    let nextProfile = null
    if (nextSession?.user?.id) {
      nextProfile = await getUserProfile(nextSession.user.id)
      setProfile(nextProfile)
      setProfileError(nextProfile ? '' : 'User profile not found.')
    }
    return { session: nextSession, profile: nextProfile }
  }

  const logout = async () => {
    try {
      await signOut()
    } finally {
      setSession(null)
      setProfile(null)
      setProfileError('')
    }
  }

  const role = profile?.role || null

  const value = useMemo(
    () => ({ session, profile, role, profileError, isLoading, signIn, logout }),
    [session, profile, role, profileError, isLoading]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
