import { getSupabaseClient } from '../lib/supabase.js'

export class IncidentContractNotAvailableError extends Error {
  constructor(message = 'Incident backend is not available') {
    super(message)
    this.name = 'IncidentContractNotAvailableError'
  }
}

const priorityToDb = (value) =>
  String(value || 'Medium').toLowerCase()

const priorityToUi = (value) =>
  ({
    critical: 'Critical',
    high: 'High',
    medium: 'Medium',
    low: 'Low',
  })[String(value || 'medium').toLowerCase()] || 'Medium'

const statusToUi = (value) => {
  const status = String(value || 'open').toLowerCase()

  if (status === 'acknowledged' || status === 'assigned') {
    return 'ASSIGNED'
  }

  if (status === 'responding') return 'RESPONDING'
  if (status === 'resolved') return 'RESOLVED'

  return 'OPEN'
}

const toIncident = (row) => ({
  id: row.id,
  type: row.incident_type || row.title || 'General assistance',
  category: row.incident_type || 'General assistance',
  title: row.title,
  zone: row.zone_name || 'Unassigned',
  location: row.location || '',
  locationName: row.location || '',
  coordinates:
    row.latitude != null && row.longitude != null
      ? [Number(row.longitude), Number(row.latitude)]
      : null,
  priority: priorityToUi(row.priority),
  status: statusToUi(row.status),
  responder: row.status === 'open' ? 'Unassigned' : 'Assigned',
  description: row.description || '',
  contact: null,
  time: row.created_at
    ? new Date(row.created_at).toLocaleString()
    : 'Just now',
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

const requireClient = () => {
  const client = getSupabaseClient()

  if (!client) {
    throw new IncidentContractNotAvailableError(
      'Supabase is not configured. Check your .env file.'
    )
  }

  return client
}

const getDetailedError = (error) => {
  const message = error?.message || 'Unknown database error'
  const details = error?.details ? ` Details: ${error.details}` : ''
  const hint = error?.hint ? ` Hint: ${error.hint}` : ''
  const code = error?.code ? ` Code: ${error.code}` : ''

  return new Error(`${message}${code}${details}${hint}`)
}

// Resolve zone UUIDs into readable zone names.
async function attachZoneNames(client, rows) {
  const zoneIds = [
    ...new Set(
      rows.map((row) => row.zone_id).filter(Boolean)
    ),
  ]

  if (zoneIds.length === 0) {
    return rows
  }

  const { data: zones, error } = await client
    .from('zones')
    .select('id, name')
    .in('id', zoneIds)

  if (error) {
    console.error('Zone lookup failed:', error)
    return rows
  }

  const zoneMap = new Map(
    (zones || []).map((zone) => [zone.id, zone.name])
  )

  return rows.map((row) => ({
    ...row,
    zone_name:
      zoneMap.get(row.zone_id) ||
      row.zone_name ||
      null,
  }))
}

export async function listIncidents() {
  const client = requireClient()

  const { data, error } = await client
    .from('incidents')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    throw getDetailedError(error)
  }

  const enrichedRows = await attachZoneNames(
    client,
    data || []
  )

  return enrichedRows.map(toIncident)
}

export async function getIncident(id) {
  const client = requireClient()

  const { data, error } = await client
    .from('incidents')
    .select('*')
    .eq('id', id)
    .single()

  if (error) {
    throw getDetailedError(error)
  }

  const [enrichedRow] = await attachZoneNames(
    client,
    [data]
  )

  return toIncident(enrichedRow)
}

export async function createIncident(payload = {}) {
  const client = requireClient()

  const {
    data: userData,
    error: userError,
  } = await client.auth.getUser()

  if (userError) {
    throw getDetailedError(userError)
  }

  const user = userData?.user

  if (!user) {
    throw new IncidentContractNotAvailableError(
      'Please log in before reporting an incident.'
    )
  }

  const category =
    payload.category === 'Overcrowding' ||
    payload.type === 'crowd_density'
      ? 'Crowd congestion'
      : payload.category ||
        payload.type ||
        'General assistance'

  const location =
    payload.locationName ||
    payload.location ||
    payload.zone ||
    'Location not specified'

  const coordinates = Array.isArray(payload.coordinates)
    ? payload.coordinates
    : []

  const now = new Date().toISOString()

  const row = {
    id: crypto.randomUUID(),
    reported_by: user.id,
    title: payload.title || category,
    description:
      payload.description ||
      'Incident reported through JASETU.',
    incident_type: category,
    priority: priorityToDb(
      payload.priority || payload.severity || 'Medium'
    ),
    status: 'open',
    location,
    latitude:
      coordinates.length === 2
        ? Number(coordinates[1])
        : null,
    longitude:
      coordinates.length === 2
        ? Number(coordinates[0])
        : null,
    created_at: now,
    updated_at: now,
  }

  const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const eventId = payload.event_id || payload.eventId
let zoneId = payload.zone_id || payload.zoneId

if (eventId && uuidPattern.test(eventId)) {
  row.event_id = eventId
}

// Resolve zone name (Zone A) to its database UUID.
if (!zoneId && payload.zone) {
  const zoneName = String(payload.zone).trim()

  const { data: zones, error: zoneError } = await client
    .from('zones')
    .select('id, name')

  if (zoneError) {
    throw getDetailedError(zoneError)
  }

 const normalizeZone = (value) =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/^zone\s*/, '')

const matchedZone = (zones || []).find(
  (zone) =>
    normalizeZone(zone.name) === normalizeZone(zoneName)
)

zoneId = matchedZone?.id || null
}

if (zoneId && uuidPattern.test(zoneId)) {
  row.zone_id = zoneId
}

  const { error } = await client
    .from('incidents')
    .insert(row)

  if (error) {
    console.error('Supabase incident insert error:', error)
    throw getDetailedError(error)
  }

  const [enrichedRow] = await attachZoneNames(client, [
  {
    ...row,
    zone_name: null,
  },
])

return toIncident(enrichedRow)
}

export async function createPublicIncident(payload = {}) {
  const client = requireClient()

  const category =
    payload.category === 'Overcrowding' ||
    payload.type === 'crowd_density'
      ? 'Crowd congestion'
      : payload.category ||
        payload.type ||
        'General assistance'

  const location =
    payload.locationName ||
    payload.location ||
    payload.zone ||
    'Location not specified'

  const coordinates = Array.isArray(payload.coordinates)
    ? payload.coordinates
    : []

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

  const rawEventId = payload.event_id || payload.eventId
  const rawZoneId = payload.zone_id || payload.zoneId

  const { data, error } = await client.rpc('report_public_incident', {
    p_incident_type: category,
    p_description: payload.description || '',
    p_location: location,
    p_zone_id: rawZoneId && uuidPattern.test(rawZoneId) ? rawZoneId : null,
    p_event_id: rawEventId && uuidPattern.test(rawEventId) ? rawEventId : null,
    p_priority: priorityToDb(payload.priority || payload.severity || 'Medium'),
    p_latitude: coordinates.length === 2 ? Number(coordinates[1]) : null,
    p_longitude: coordinates.length === 2 ? Number(coordinates[0]) : null,
  })

  if (error) {
    console.error('Supabase public incident RPC error:', error)
    throw getDetailedError(error)
  }

  return toIncident({
    ...data,
    zone_name: payload.zone || null,
  })
}

export async function updateIncidentStatus() {
  throw new IncidentContractNotAvailableError(
    'Direct status updates are disabled by database security policies. Use the approved workflow RPC.'
  )
}

export function getIncidentRepositoryReadiness() {
  const available = Boolean(getSupabaseClient())

  return {
    supabaseClientAvailable: available,
    incidentContractAvailable: available,
  }
}