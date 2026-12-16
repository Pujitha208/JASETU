import { getSupabaseClient, getSupabaseReadiness } from '../lib/supabase'

export class AuthenticationNotConfiguredError extends Error {
  constructor() {
    super('Supabase authentication is not configured')
    this.name = 'AuthenticationNotConfiguredError'
  }
}

export async function signInWithEmailPassword(email, password) {
  const client = getSupabaseClient()
  if (!client) throw new AuthenticationNotConfiguredError()

  const { data, error } = await client.auth.signInWithPassword({
    email,
    password,
  })

  if (error) throw error
  return data.session
}

export async function getCurrentSession() {
  const client = getSupabaseClient()
  if (!client) return null

  const { data, error } = await client.auth.getSession()
  if (error) throw error
  return data.session
}

export async function getUserProfile(userId) {
  const client = getSupabaseClient()
  if (!client || !userId) return null

  const { data, error } = await client
    .from('profiles')
    .select('id, full_name, role')
    .eq('id', userId)
    .maybeSingle()

  if (error) throw error
  return data || null
}

export async function signOut() {
  const client = getSupabaseClient()
  if (!client) return

  const { error } = await client.auth.signOut()
  if (error) throw error
}

export function subscribeToAuthChanges(callback) {
  const client = getSupabaseClient()
  if (!client) return null

  const { data } = client.auth.onAuthStateChange((_event, session) => {
    callback(session)
  })

  return data.subscription
}

export function getAuthenticationReadiness() {
  return getSupabaseReadiness()
}

export function getAuthErrorMessage(error) {
  if (error instanceof AuthenticationNotConfiguredError) {
    return 'Supabase sign-in is not configured. Add the public project settings before trying to sign in.'
  }

  const code = error?.code
  if (code === 'invalid_credentials') {
    return 'The email or password is incorrect.'
  }
  if (code === 'email_not_confirmed') {
    return 'This email address has not been confirmed yet.'
  }
  if (code === 'too_many_requests') {
    return 'Too many sign-in attempts. Please wait and try again.'
  }

  return 'Sign-in could not be completed. Please check your details and try again.'
}
