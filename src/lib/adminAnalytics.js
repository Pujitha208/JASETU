export function computeDashboardAnalytics(incidents = [], responders = []) {
  const list = Array.isArray(incidents) ? incidents : []
  const responderList = Array.isArray(responders) ? responders : []

  const total = list.length
  const open = list.filter((inc) => inc.status === 'OPEN').length
  const responding = list.filter((inc) => inc.status === 'RESPONDING').length
  const resolved = list.filter((inc) => inc.status === 'RESOLVED').length
  const activeAssignments = list.filter(
    (inc) => inc.status === 'ASSIGNED' || inc.status === 'RESPONDING'
  ).length

  const categoryMap = new Map()
  const zoneMap = new Map()

  for (const inc of list) {
    const category = inc.type || 'Uncategorized'
    categoryMap.set(category, (categoryMap.get(category) || 0) + 1)

    const zone = inc.zone || 'Unspecified'
    zoneMap.set(zone, (zoneMap.get(zone) || 0) + 1)
  }

  const byCategory = Array.from(categoryMap.entries()).map(([label, count]) => ({
    label,
    count,
  }))
  const byZone = Array.from(zoneMap.entries()).map(([label, count]) => ({
    label,
    count,
  }))

  const totalVolunteers = responderList.reduce((sum, r) => sum + (Number(r.count) || 0), 0)
  const availableVolunteers =
    responderList.find((r) => r.label === 'Available')?.count ?? 0
  const busyVolunteers =
    responderList.find((r) => r.label === 'Busy')?.count ?? 0

  return {
    total,
    open,
    responding,
    resolved,
    byCategory,
    byZone,
    volunteers: {
      total: totalVolunteers,
      available: availableVolunteers,
      busy: busyVolunteers,
      activeAssignments,
    },
  }
}

export function filterAdminIncidents(
  incidents = [],
  {
    priority = 'All',
    status = 'All',
    zone = 'All',
    category = 'All',
    dateRange = 'All',
    search = '',
    statusLabels = {},
    now = Date.now(),
  } = {}
) {
  const list = Array.isArray(incidents) ? incidents : []
  const normalizedSearch = String(search || '').trim().toLowerCase()
  const cutoffMs =
    dateRange === '24h'
      ? now - 24 * 60 * 60 * 1000
      : dateRange === '7d'
        ? now - 7 * 24 * 60 * 60 * 1000
        : null

  return list.filter((inc) => {
    if (priority !== 'All' && inc.priority !== priority) return false
    if (status !== 'All' && statusLabels[inc.status] !== status) return false
    if (zone !== 'All' && inc.zone !== zone) return false
    if (category !== 'All' && inc.type !== category) return false

    if (cutoffMs !== null) {
      const ts = inc.createdAt ? Date.parse(inc.createdAt) : NaN
      if (Number.isNaN(ts) || ts < cutoffMs) return false
    }

    if (normalizedSearch) {
      const matchesSearch =
        String(inc.id || '').toLowerCase().includes(normalizedSearch) ||
        String(inc.type || '').toLowerCase().includes(normalizedSearch) ||
        String(inc.zone || '').toLowerCase().includes(normalizedSearch) ||
        String(inc.locationName || '').toLowerCase().includes(normalizedSearch)
      if (!matchesSearch) return false
    }

    return true
  })
}

const OVERDUE_THRESHOLDS_MS = {
  Critical: 15 * 60 * 1000,
  High: 30 * 60 * 1000,
  Medium: 60 * 60 * 1000,
  Low: 60 * 60 * 1000,
}

export function getIncidentPriorityIntelligence(incident, now = Date.now()) {
  if (!incident) {
    return { isHighPriority: false, isOverdue: false, isEscalated: false }
  }

  const isHighPriority = incident.priority === 'Critical' || incident.priority === 'High'
  let isOverdue = false

  if (incident.status !== 'RESOLVED') {
    const rawTs = incident.createdAt || incident.assignedAt
    const ts = rawTs ? Date.parse(rawTs) : NaN
    if (!Number.isNaN(ts)) {
      const threshold = OVERDUE_THRESHOLDS_MS[incident.priority] ?? OVERDUE_THRESHOLDS_MS.Medium
      isOverdue = now - ts > threshold
    }
  }

  const isEscalated =
    (incident.priority === 'Critical' && incident.status === 'OPEN') ||
    (isHighPriority && isOverdue)

  return { isHighPriority, isOverdue, isEscalated }
}

export function computeOperationalInsights(incidents = [], volunteers = [], now = Date.now()) {
  const list = Array.isArray(incidents) ? incidents : []
  const roster = Array.isArray(volunteers) ? volunteers : []

  const resolutionDurations = []
  const pendingZoneMap = new Map()
  const totalZoneMap = new Map()

  for (const inc of list) {
    const zone = inc.zone || 'Unspecified'
    totalZoneMap.set(zone, (totalZoneMap.get(zone) || 0) + 1)

    if (inc.status !== 'RESOLVED') {
      pendingZoneMap.set(zone, (pendingZoneMap.get(zone) || 0) + 1)
    } else if (inc.createdAt && inc.resolvedAt) {
      const start = Date.parse(inc.createdAt)
      const end = Date.parse(inc.resolvedAt)
      if (!Number.isNaN(start) && !Number.isNaN(end) && end >= start) {
        resolutionDurations.push((end - start) / 60000)
      }
    }
  }

  const avgResolutionMinutes = resolutionDurations.length
    ? Math.round(resolutionDurations.reduce((a, b) => a + b, 0) / resolutionDurations.length)
    : null

  const pendingByZone = Array.from(pendingZoneMap.entries()).map(([label, count]) => ({
    label,
    count,
  }))

  let highestVolumeZone = null
  for (const [label, count] of totalZoneMap.entries()) {
    if (!highestVolumeZone || count > highestVolumeZone.count) {
      highestVolumeZone = { label, count }
    }
  }

  const loads = roster.map((v) =>
    Array.isArray(v.assignedIncidentIds) ? v.assignedIncidentIds.length : 0
  )
  const spread = loads.length > 1 ? Math.max(...loads) - Math.min(...loads) : 0
  const overloadedCount = loads.filter((c) => c >= 2).length
  const escalatedCount = list.filter((inc) => getIncidentPriorityIntelligence(inc, now).isEscalated).length

  return {
    avgResolutionMinutes,
    pendingByZone,
    highestVolumeZone,
    escalatedCount,
    workloadImbalance: {
      spread,
      overloadedCount,
      status: spread >= 2 ? 'Imbalanced' : 'Balanced',
    },
  }
}

export function filterVolunteers(volunteers = [], { search = '', availability = 'All' } = {}) {
  const list = Array.isArray(volunteers) ? volunteers : []
  const q = String(search || '').trim().toLowerCase()

  return list.filter((v) => {
    if (availability !== 'All' && v.availability !== availability) return false
    if (q) {
      const matches =
        String(v.name || '').toLowerCase().includes(q) ||
        String(v.team || '').toLowerCase().includes(q) ||
        String(v.zone || '').toLowerCase().includes(q)
      if (!matches) return false
    }
    return true
  })
}
