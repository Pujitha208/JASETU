import { createClient } from '@supabase/supabase-js'

export const SUPABASE_CONFIG = {
  url: import.meta.env?.VITE_SUPABASE_URL?.trim() || '',
  anonKey:
    import.meta.env?.VITE_SUPABASE_ANON_KEY?.trim() || '',
}

export function getSupabaseReadiness() {
  const missing = []

  if (!SUPABASE_CONFIG.url) missing.push('VITE_SUPABASE_URL')
  if (!SUPABASE_CONFIG.anonKey) missing.push('VITE_SUPABASE_ANON_KEY')

  let isValidUrl = false
  if (SUPABASE_CONFIG.url) {
    try {
      const url = new URL(SUPABASE_CONFIG.url)
      isValidUrl = url.protocol === 'https:' || url.protocol === 'http:'
      if (!isValidUrl) missing.push('VITE_SUPABASE_URL (invalid protocol)')
    } catch {
      missing.push('VITE_SUPABASE_URL (invalid URL)')
    }
  }

  return {
    isConfigured: missing.length === 0,
    isValidUrl,
    missing,
  }
}

let supabaseClient = null

export function getSupabaseClient() {
  const readiness = getSupabaseReadiness()
  if (!readiness.isConfigured) return null

  if (!supabaseClient) {
    supabaseClient = createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  }

  return supabaseClient
}
