import { getSupabaseClient } from '../lib/supabase.js'

export class IncidentContractNotAvailableError extends Error {
  constructor() {
    super('Incident backend contract is not approved')
    this.name = 'IncidentContractNotAvailableError'
  }
}

export async function listIncidents() {
  throw new IncidentContractNotAvailableError()
}

export async function getIncident() {
  throw new IncidentContractNotAvailableError()
}

export async function createIncident() {
  throw new IncidentContractNotAvailableError()
}

export async function updateIncidentStatus() {
  throw new IncidentContractNotAvailableError()
}

export function getIncidentRepositoryReadiness() {
  const client = getSupabaseClient()
  return {
    supabaseClientAvailable: Boolean(client),
    incidentContractAvailable: false,
  }
}
