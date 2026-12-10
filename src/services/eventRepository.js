import { getSupabaseClient } from '../lib/supabase.js'

export const EVENT_STATUSES = ['upcoming', 'active', 'completed', 'cancelled']

export function validateEventInput(input = {}) {
  const errors = {}
  const name = String(input.name || '').trim()
  const description = String(input.description || '').trim()
  const location = String(input.location || '').trim()
  const status = String(input.status || 'active').trim().toLowerCase()
  const startDate = input.start_date ? String(input.start_date).trim() : ''
  const endDate = input.end_date ? String(input.end_date).trim() : ''

  if (!name) errors.name = 'Event name is required.'
  if (!EVENT_STATUSES.includes(status)) {
    errors.status = 'Choose a valid event status.'
  }

  if (startDate && Number.isNaN(Date.parse(startDate))) {
    errors.start_date = 'Enter a valid start date.'
  }
  if (endDate && Number.isNaN(Date.parse(endDate))) {
    errors.end_date = 'Enter a valid end date.'
  }
  if (
    startDate &&
    endDate &&
    !errors.start_date &&
    !errors.end_date &&
    Date.parse(endDate) < Date.parse(startDate)
  ) {
    errors.end_date = 'End date must be on or after the start date.'
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    value: {
      name,
      description: description || null,
      location: location || null,
      start_date: startDate ? new Date(startDate).toISOString() : null,
      end_date: endDate ? new Date(endDate).toISOString() : null,
      status,
    },
  }
}

export async function listEvents() {
  const client = getSupabaseClient()
  if (!client) throw new Error('Supabase is not configured.')

  const { data, error } = await client
    .from('events')
    .select('id, name, description, location, start_date, end_date, status, created_at')
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message || 'Unable to load events.')
  return data || []
}

export async function createEvent(payload) {
  const client = getSupabaseClient()
  if (!client) throw new Error('Supabase is not configured.')

  const validation = validateEventInput(payload)
  if (!validation.isValid) {
    const err = new Error('Please fix the event form errors.')
    err.validationErrors = validation.errors
    throw err
  }

  const { data, error } = await client
    .from('events')
    .insert(validation.value)
    .select('id, name, description, location, start_date, end_date, status, created_at')
    .single()

  if (error) throw new Error(error.message || 'Unable to create event.')
  return data
}

export async function updateEvent(eventId, payload) {
  const client = getSupabaseClient()
  if (!client) throw new Error('Supabase is not configured.')
  if (!eventId) throw new Error('Event ID is required.')

  const validation = validateEventInput(payload)
  if (!validation.isValid) {
    const err = new Error('Please fix the event form errors.')
    err.validationErrors = validation.errors
    throw err
  }

  const { data, error } = await client
    .from('events')
    .update(validation.value)
    .eq('id', eventId)
    .select('id, name, description, location, start_date, end_date, status, created_at')
    .single()

  if (error) throw new Error(error.message || 'Unable to update event.')
  return data
}
