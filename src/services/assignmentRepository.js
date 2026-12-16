import { getSupabaseClient } from '../lib/supabase.js'

export class AssignmentContractNotAvailableError extends Error {
  constructor() {
    super('Assignment backend contract is not approved')
    this.name = 'AssignmentContractNotAvailableError'
  }
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function assignVolunteerToIncident(incidentId, volunteerId) {
  const client = getSupabaseClient()
  if (!client) {
    throw new Error('Supabase is not configured.')
  }
  if (!UUID_PATTERN.test(String(incidentId || ''))) {
    throw new Error('Invalid incident ID.')
  }
  if (!UUID_PATTERN.test(String(volunteerId || ''))) {
    throw new Error('Invalid volunteer ID.')
  }

  const { data, error } = await client.rpc('admin_assign_volunteer', {
    p_incident_id: incidentId,
    p_volunteer_id: volunteerId,
  })

  if (error) {
    throw new Error(error.message || 'Unable to assign volunteer.')
  }

  return data
}

export async function acknowledgeVolunteerAssignment(assignmentId) {
  const client = getSupabaseClient()
  if (!client) {
    throw new Error('Supabase is not configured.')
  }

  const { data, error } = await client.rpc('volunteer_acknowledge_assignment', {
    p_assignment_id: assignmentId,
  })

  if (error) {
    throw new Error(error.message || 'Unable to acknowledge assignment.')
  }

  return data
}

export async function updateVolunteerResponse(assignmentId, newStatus) {
  const client = getSupabaseClient()
  if (!client) {
    throw new Error('Supabase is not configured.')
  }

  const { data, error } = await client.rpc('volunteer_update_response_status', {
    p_assignment_id: assignmentId,
    p_new_status: newStatus,
  })

  if (error) {
    throw new Error(error.message || 'Unable to update response status.')
  }

  return data
}

export async function listAssignments() {
  throw new AssignmentContractNotAvailableError()
}

export async function createAssignment() {
  throw new AssignmentContractNotAvailableError()
}

export async function acknowledgeAssignment() {
  throw new AssignmentContractNotAvailableError()
}

export async function startAssignment() {
  throw new AssignmentContractNotAvailableError()
}

export async function completeAssignment() {
  throw new AssignmentContractNotAvailableError()
}

export async function reassignAssignment() {
  throw new AssignmentContractNotAvailableError()
}

export async function cancelAssignment() {
  throw new AssignmentContractNotAvailableError()
}
