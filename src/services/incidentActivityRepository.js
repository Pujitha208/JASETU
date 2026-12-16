import { getSupabaseClient } from '../lib/supabase.js'

export async function listRecentIncidentActivity(limit = 10) {
  const client = getSupabaseClient()

  if (!client) {
    throw new Error('Supabase is not configured.')
  }

  const { data, error } = await client
    .from('incident_updates')
    .select(`
      id,
      incident_id,
      status,
      message,
      created_at,
      profiles (
        full_name
      )
    `)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(error.message)
  }

  return (data || []).map((item) => ({
    id: item.id,
    incidentId: item.incident_id,
    status: item.status,
    message: item.message,
    updatedBy: item.profiles?.full_name || 'System',
    createdAt: item.created_at,
  }))
}

const ACTION_LABELS = {
  open: 'Incident reported',
  assigned: 'Volunteer assigned',
  acknowledged: 'Assignment acknowledged',
  responding: 'Volunteer responding',
  resolved: 'Incident resolved',
}

export function buildIncidentTimeline(incident, updates = []) {
  const entries = []

  if (incident?.createdAt) {
    entries.push({
      id: `created-${incident.id}`,
      action: 'Incident reported',
      status: 'OPEN',
      actor: 'Reporter',
      description: incident.description || incident.type || 'Incident created.',
      timestamp: incident.createdAt,
    })
  }

  const seenIds = new Set()
  for (const item of updates || []) {
    if (item?.id && seenIds.has(item.id)) continue
    if (item?.id) seenIds.add(item.id)

    const statusKey = String(item.status || '').toLowerCase()
    entries.push({
      id: item.id,
      action: ACTION_LABELS[statusKey] || 'Status updated',
      status: statusKey ? statusKey.toUpperCase() : 'UPDATE',
      actor: item.updatedBy || 'System',
      description: item.message || '',
      timestamp: item.createdAt,
    })
  }

  return entries.sort((a, b) => {
    const ta = a.timestamp ? Date.parse(a.timestamp) : 0
    const tb = b.timestamp ? Date.parse(b.timestamp) : 0
    return (Number.isNaN(ta) ? 0 : ta) - (Number.isNaN(tb) ? 0 : tb)
  })
}

export async function listIncidentTimeline(incidentId) {
  const client = getSupabaseClient()
  if (!client) {
    throw new Error('Supabase is not configured.')
  }
  if (!incidentId) return []

  const { data, error } = await client
    .from('incident_updates')
    .select(`
      id,
      incident_id,
      status,
      message,
      created_at,
      profiles (
        full_name
      )
    `)
    .eq('incident_id', incidentId)
    .order('created_at', { ascending: true })

  if (error) {
    throw new Error(error.message || 'Unable to load incident timeline.')
  }

  return (data || []).map((item) => ({
    id: item.id,
    incidentId: item.incident_id,
    status: item.status,
    message: item.message,
    updatedBy: item.profiles?.full_name || 'System',
    createdAt: item.created_at,
  }))
}