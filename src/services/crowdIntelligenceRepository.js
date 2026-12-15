import { getSupabaseClient } from '../lib/supabase.js'

export const DENSITY_LEVELS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
export const MOVEMENT_LEVELS = ['LOW', 'MODERATE', 'HIGH']
export const METRIC_SOURCES = ['CAMERA_AI', 'MANUAL']

export const DENSITY_COLORS = {
  LOW: '#22c55e',
  MEDIUM: '#eab308',
  HIGH: '#f97316',
  CRITICAL: '#ef4444',
}

export function classifyDensity(estimatedCount, capacity) {
  const count = Number(estimatedCount)
  const cap = Number(capacity)
  if (!Number.isFinite(count) || count < 0) return 'LOW'
  if (!Number.isFinite(cap) || cap <= 0) {
    if (count >= 2400) return 'CRITICAL'
    if (count >= 1800) return 'HIGH'
    if (count >= 1200) return 'MEDIUM'
    return 'LOW'
  }
  const pct = (count / cap) * 100
  if (pct >= 80) return 'CRITICAL'
  if (pct >= 60) return 'HIGH'
  if (pct >= 40) return 'MEDIUM'
  return 'LOW'
}

export function computeCapacityUtilization(estimatedCount, capacity) {
  const count = Number(estimatedCount)
  const cap = Number(capacity)
  if (!Number.isFinite(count) || count < 0 || !Number.isFinite(cap) || cap <= 0) {
    return null
  }
  return Math.min(100, Math.round((count / cap) * 100))
}

export function isMetricStale(recordedAt, now = Date.now(), thresholdMinutes = 10) {
  if (!recordedAt) return true
  const ts = Date.parse(recordedAt)
  if (Number.isNaN(ts)) return true
  return now - ts > thresholdMinutes * 60 * 1000
}

export function validateCrowdMetricInput(input = {}) {
  const errors = {}
  const count = Number(input.estimated_count)
  const movement = String(input.movement_level || 'LOW').toUpperCase()
  const source = String(input.source || 'MANUAL').toUpperCase()

  if (!input.event_id) errors.event_id = 'Event is required.'
  if (!input.zone_id) errors.zone_id = 'Zone is required.'
  if (!Number.isInteger(count) || count < 0) {
    errors.estimated_count = 'Estimated count must be a non-negative integer.'
  }
  if (!MOVEMENT_LEVELS.includes(movement)) {
    errors.movement_level = 'Invalid movement level.'
  }
  if (!METRIC_SOURCES.includes(source)) {
    errors.source = 'Invalid metric source.'
  }
  if (input.confidence_score != null && input.confidence_score !== '') {
    const conf = Number(input.confidence_score)
    if (!Number.isFinite(conf) || conf < 0 || conf > 1) {
      errors.confidence_score = 'Confidence score must be between 0 and 1.'
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

export async function listLatestZoneMetrics(eventId) {
  const client = getSupabaseClient()
  if (!client || !eventId) return []

  const { data, error } = await client
    .from('zone_crowd_metrics')
    .select(
      'id, event_id, zone_id, estimated_count, density_level, movement_level, source, confidence_score, recorded_at'
    )
    .eq('event_id', eventId)
    .order('recorded_at', { ascending: false })
    .limit(100)

  if (error) throw new Error(error.message || 'Unable to load zone crowd metrics.')

  const latestByZone = new Map()
  for (const row of data || []) {
    if (!latestByZone.has(row.zone_id)) {
      latestByZone.set(row.zone_id, row)
    }
  }
  return Array.from(latestByZone.values())
}

export function isDiversionActive(diversion, now = Date.now()) {
  if (!diversion || diversion.status !== 'active') return false
  if (!diversion.expires_at) return true
  const expiresMs = Date.parse(diversion.expires_at)
  return !Number.isNaN(expiresMs) && expiresMs > now
}

export async function listPublicZoneDensity(eventId) {
  const client = getSupabaseClient()
  if (!client || !eventId) return []

  const { data, error } = await client.rpc('get_public_zone_density', {
    p_event_id: eventId,
  })

  if (error) throw new Error(error.message || 'Unable to load public zone density.')
  return (data || []).map((row) => ({
    event_id: row.event_id,
    zone_id: row.zone_id,
    density_level: row.density_level,
    movement_level: row.movement_level,
    recorded_at: row.recorded_at,
  }))
}

export async function recordZoneCrowdMetric(payload, zoneCapacity) {
  const client = getSupabaseClient()
  if (!client) throw new Error('Supabase is not configured.')

  const validation = validateCrowdMetricInput(payload)
  if (!validation.isValid) {
    const err = new Error('Invalid crowd metric input.')
    err.validationErrors = validation.errors
    throw err
  }

  const densityLevel =
    payload.density_level && DENSITY_LEVELS.includes(payload.density_level)
      ? payload.density_level
      : classifyDensity(payload.estimated_count, zoneCapacity)

  const { data, error } = await client
    .from('zone_crowd_metrics')
    .insert({
      event_id: payload.event_id,
      zone_id: payload.zone_id,
      estimated_count: Number(payload.estimated_count),
      density_level: densityLevel,
      movement_level: String(payload.movement_level || 'LOW').toUpperCase(),
      source: String(payload.source || 'MANUAL').toUpperCase(),
      confidence_score:
        payload.confidence_score != null && payload.confidence_score !== ''
          ? Number(payload.confidence_score)
          : null,
    })
    .select()
    .single()

  if (error) throw new Error(error.message || 'Unable to record crowd metric.')
  return data
}

export async function listCrowdDiversions(eventId) {
  const client = getSupabaseClient()
  if (!client || !eventId) return []

  const { data, error } = await client
    .from('crowd_diversions')
    .select(
      'id, event_id, from_zone_id, to_zone_id, recommended_route, reason, status, approved_by, created_at, expires_at'
    )
    .eq('event_id', eventId)
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message || 'Unable to load crowd diversions.')
  return data || []
}

export async function createCrowdDiversion(payload) {
  const client = getSupabaseClient()
  if (!client) throw new Error('Supabase is not configured.')
  if (!payload.event_id || !payload.from_zone_id || !payload.to_zone_id || !payload.recommended_route?.trim()) {
    throw new Error('From zone, To zone, and recommended route are required.')
  }
  if (payload.from_zone_id === payload.to_zone_id) {
    throw new Error('Alternative zone must differ from the overcrowded zone.')
  }

  const { data, error } = await client
    .from('crowd_diversions')
    .insert({
      event_id: payload.event_id,
      from_zone_id: payload.from_zone_id,
      to_zone_id: payload.to_zone_id,
      recommended_route: payload.recommended_route.trim(),
      reason: payload.reason?.trim() || null,
      status: 'pending_approval',
    })
    .select()
    .single()

  if (error) throw new Error(error.message || 'Unable to create diversion recommendation.')
  return data
}

export async function approveOrRejectDiversion(diversionId, action, expiresMinutes = 60) {
  const client = getSupabaseClient()
  if (!client) throw new Error('Supabase is not configured.')

  const { data, error } = await client.rpc('admin_approve_diversion', {
    p_diversion_id: diversionId,
    p_action: action,
    p_expires_minutes: expiresMinutes,
  })

  if (error) throw new Error(error.message || 'Unable to update diversion.')
  return data
}

export function subscribeToCrowdUpdates(eventId, { onMetricChange, onDiversionChange } = {}) {
  const client = getSupabaseClient()
  if (!client || !eventId) return () => {}

  const channel = client
    .channel(`smart-crowd-${eventId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'zone_crowd_metrics',
        filter: `event_id=eq.${eventId}`,
      },
      (payload) => {
        if (typeof onMetricChange === 'function') onMetricChange(payload)
      }
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'crowd_diversions',
        filter: `event_id=eq.${eventId}`,
      },
      (payload) => {
        if (typeof onDiversionChange === 'function') onDiversionChange(payload)
      }
    )
    .subscribe()

  return () => {
    if (typeof client.removeChannel === 'function') {
      client.removeChannel(channel)
    }
  }
}

export async function listZoneMetricHistory(eventId, hours = 6) {
  const client = getSupabaseClient()
  if (!client || !eventId) return []

  const since = new Date(Date.now() - Math.max(1, Number(hours) || 6) * 60 * 60 * 1000).toISOString()
  const { data, error } = await client
    .from('zone_crowd_metrics')
    .select('id, event_id, zone_id, estimated_count, density_level, movement_level, source, recorded_at')
    .eq('event_id', eventId)
    .gte('recorded_at', since)
    .order('recorded_at', { ascending: true })
    .limit(300)

  if (error) throw new Error(error.message || 'Unable to load crowd metric history.')
  return data || []
}

const DENSITY_RANK = { LOW: 1, MEDIUM: 2, HIGH: 3, CRITICAL: 4 }

export function computeCrowdAnalytics(zones = [], latestMetrics = [], history = []) {
  const zoneList = Array.isArray(zones) ? zones : []
  const metricList = Array.isArray(latestMetrics) ? latestMetrics : []
  const historyList = Array.isArray(history) ? history : []

  const metricByZone = new Map(metricList.map((m) => [m.zone_id, m]))
  const historyByZone = new Map()
  for (const row of historyList) {
    if (!historyByZone.has(row.zone_id)) historyByZone.set(row.zone_id, [])
    historyByZone.get(row.zone_id).push(row)
  }

  const zoneSummaries = zoneList.map((z) => {
    const m = metricByZone.get(z.id) || null
    const zHist = historyByZone.get(z.id) || []
    let increasing = false
    if (zHist.length >= 2) {
      const prev = zHist[zHist.length - 2]
      const curr = zHist[zHist.length - 1]
      increasing = (DENSITY_RANK[curr.density_level] || 0) > (DENSITY_RANK[prev.density_level] || 0)
    }
    return {
      zoneId: z.id,
      zoneName: z.name,
      densityLevel: m?.density_level || 'LOW',
      movementLevel: m?.movement_level || 'LOW',
      estimatedCount: m?.estimated_count ?? null,
      utilization: m ? computeCapacityUtilization(m.estimated_count, z.capacity) : null,
      recordedAt: m?.recorded_at || null,
      metricId: m?.id || null,
      increasing,
    }
  })

  const seenAlertKeys = new Set()
  const alerts = []
  for (const s of zoneSummaries) {
    if (s.densityLevel === 'HIGH' || s.densityLevel === 'CRITICAL') {
      const key = `${s.zoneId}:${s.metricId || s.recordedAt || s.densityLevel}`
      if (!seenAlertKeys.has(key)) {
        seenAlertKeys.add(key)
        alerts.push({
          key,
          zoneId: s.zoneId,
          zoneName: s.zoneName,
          severity: s.densityLevel,
          message:
            s.densityLevel === 'CRITICAL'
              ? `${s.zoneName} is at CRITICAL crowd density.`
              : `${s.zoneName} is experiencing HIGH crowd density.`,
          recordedAt: s.recordedAt,
        })
      }
    }
  }

  const safeAlternatives = zoneSummaries.filter(
    (s) => s.densityLevel === 'LOW' || s.densityLevel === 'MEDIUM'
  )
  const recommendations = zoneSummaries
    .filter((s) => s.densityLevel === 'HIGH' || s.densityLevel === 'CRITICAL')
    .map((overcrowded) => {
      const target = safeAlternatives.find((alt) => alt.zoneId !== overcrowded.zoneId) || null
      return {
        fromZoneId: overcrowded.zoneId,
        fromZoneName: overcrowded.zoneName,
        severity: overcrowded.densityLevel,
        toZoneId: target?.zoneId || null,
        toZoneName: target?.zoneName || 'No low-density alternative available',
        requiresAdminApproval: true,
      }
    })

  return {
    zoneSummaries,
    alerts,
    increasingZones: zoneSummaries.filter((s) => s.increasing),
    recommendations,
  }
}

export async function ingestCameraCrowdMetric({
  eventId,
  zoneId,
  estimatedCount,
  movementLevel = 'MODERATE',
  confidenceScore,
  zoneCapacity,
} = {}) {
  return recordZoneCrowdMetric(
    {
      event_id: eventId,
      zone_id: zoneId,
      estimated_count: estimatedCount,
      movement_level: movementLevel,
      source: 'CAMERA_AI',
      confidence_score: confidenceScore,
    },
    zoneCapacity
  )
}
