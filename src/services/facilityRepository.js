import { getSupabaseClient } from '../lib/supabase.js'

export const FACILITY_STATUSES = ['active', 'inactive']

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function validateFacilityInput(input = {}) {
  const errors = {}
  const name = String(input.name || '').trim()
  const facilityType = String(input.facility_type || '').trim()
  const location = String(input.location || '').trim()
  const status = String(input.status || 'active').trim().toLowerCase()
  const eventId = String(input.event_id || '').trim()
  const zoneId = String(input.zone_id || '').trim()

  if (!name) errors.name = 'Facility name is required.'
  if (!facilityType) errors.facility_type = 'Facility type is required.'
  if (!location) errors.location = 'Facility location is required.'
  if (!eventId || !UUID_PATTERN.test(eventId)) {
    errors.event_id = 'Select a valid event.'
  }
  if (zoneId && !UUID_PATTERN.test(zoneId)) {
    errors.zone_id = 'Select a valid zone.'
  }
  if (!FACILITY_STATUSES.includes(status)) {
    errors.status = 'Choose a valid facility status.'
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    value: {
      event_id: eventId,
      zone_id: zoneId || null,
      name,
      facility_type: facilityType,
      location,
      status,
    },
  }
}

export async function listFacilitiesByEvent(eventId) {
  const client = getSupabaseClient()
  if (!client) throw new Error('Supabase is not configured.')
  if (!eventId) return []

  const { data, error } = await client
    .from('facilities')
    .select('id, event_id, zone_id, name, facility_type, location, status, created_at')
    .eq('event_id', eventId)
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message || 'Unable to load facilities.')
  return data || []
}

export async function createFacility(payload) {
  const client = getSupabaseClient()
  if (!client) throw new Error('Supabase is not configured.')

  const validation = validateFacilityInput(payload)
  if (!validation.isValid) {
    const err = new Error('Please fix the facility form errors.')
    err.validationErrors = validation.errors
    throw err
  }

  const { data, error } = await client
    .from('facilities')
    .insert(validation.value)
    .select('id, event_id, zone_id, name, facility_type, location, status, created_at')
    .single()

  if (error) throw new Error(error.message || 'Unable to create facility.')
  return data
}

export async function updateFacility(facilityId, payload) {
  const client = getSupabaseClient()
  if (!client) throw new Error('Supabase is not configured.')
  if (!facilityId) throw new Error('Facility ID is required.')

  const validation = validateFacilityInput(payload)
  if (!validation.isValid) {
    const err = new Error('Please fix the facility form errors.')
    err.validationErrors = validation.errors
    throw err
  }

  const { data, error } = await client
    .from('facilities')
    .update(validation.value)
    .eq('id', facilityId)
    .select('id, event_id, zone_id, name, facility_type, location, status, created_at')
    .single()

  if (error) throw new Error(error.message || 'Unable to update facility.')
  return data
}
