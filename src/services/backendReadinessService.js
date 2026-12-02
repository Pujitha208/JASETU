import { getSupabaseReadiness } from '../lib/supabase.js'

export const BACKEND_CONTRACT_STATUS = Object.freeze({
  NOT_APPROVED: 'NOT_APPROVED',
})

export function getBackendReadiness() {
  const supabase = getSupabaseReadiness()

  return {
    supabaseConfigured: supabase.isConfigured,
    supabaseMissing: supabase.missing,
    incidentContractStatus: BACKEND_CONTRACT_STATUS.NOT_APPROVED,
    assignmentContractStatus: BACKEND_CONTRACT_STATUS.NOT_APPROVED,
    incidentPersistenceReady: false,
    assignmentPersistenceReady: false,
  }
}
