import test from 'node:test'
import assert from 'node:assert/strict'
import {
  computeDashboardAnalytics,
  computeOperationalInsights,
  filterAdminIncidents,
  filterVolunteers,
  getIncidentPriorityIntelligence,
} from '../src/lib/adminAnalytics.js'

const NOW = Date.parse('2026-12-02T12:00:00.000Z')

const SAMPLE_INCIDENTS = [
  {
    id: 'INC-1',
    type: 'Medical assistance',
    zone: 'Zone A',
    locationName: 'Main Ghat',
    priority: 'High',
    status: 'OPEN',
    createdAt: '2026-12-02T10:00:00.000Z',
  },
  {
    id: 'INC-2',
    type: 'Route blockage',
    zone: 'Zone D',
    locationName: 'South Exit',
    priority: 'Critical',
    status: 'RESPONDING',
    createdAt: '2026-11-30T10:00:00.000Z',
  },
  {
    id: 'INC-3',
    type: 'Medical assistance',
    zone: 'Zone A',
    locationName: 'North Steps',
    priority: 'Low',
    status: 'RESOLVED',
    createdAt: '2026-11-20T10:00:00.000Z',
  },
]

const SAMPLE_RESPONDERS = [
  { label: 'Available', count: 24 },
  { label: 'Assigned', count: 15 },
  { label: 'Busy', count: 9 },
]

test('computeDashboardAnalytics derives incident counts, breakdowns, and volunteer overview', () => {
  const result = computeDashboardAnalytics(SAMPLE_INCIDENTS, SAMPLE_RESPONDERS)

  assert.equal(result.total, 3)
  assert.equal(result.open, 1)
  assert.equal(result.responding, 1)
  assert.equal(result.resolved, 1)
  assert.deepEqual(result.byCategory, [
    { label: 'Medical assistance', count: 2 },
    { label: 'Route blockage', count: 1 },
  ])
  assert.deepEqual(result.byZone, [
    { label: 'Zone A', count: 2 },
    { label: 'Zone D', count: 1 },
  ])
  assert.deepEqual(result.volunteers, {
    total: 48,
    available: 24,
    busy: 9,
    activeAssignments: 1,
  })
})

test('filterAdminIncidents combines category, priority, zone, dateRange, and search', () => {
  const by24h = filterAdminIncidents(SAMPLE_INCIDENTS, { dateRange: '24h', now: NOW })
  assert.deepEqual(by24h.map((i) => i.id), ['INC-1'])

  const by7d = filterAdminIncidents(SAMPLE_INCIDENTS, { dateRange: '7d', now: NOW })
  assert.deepEqual(by7d.map((i) => i.id), ['INC-1', 'INC-2'])

  const combined = filterAdminIncidents(SAMPLE_INCIDENTS, {
    category: 'Medical assistance',
    zone: 'Zone A',
    priority: 'High',
    search: 'ghat',
    now: NOW,
  })
  assert.deepEqual(combined.map((i) => i.id), ['INC-1'])
})

test('getIncidentPriorityIntelligence flags high priority, overdue, and escalated incidents', () => {
  const escalated = getIncidentPriorityIntelligence(
    { id: 'INC-C', priority: 'Critical', status: 'OPEN', createdAt: '2026-12-02T11:30:00.000Z' },
    NOW
  )
  assert.equal(escalated.isHighPriority, true)
  assert.equal(escalated.isOverdue, true)
  assert.equal(escalated.isEscalated, true)

  const resolved = getIncidentPriorityIntelligence(
    { id: 'INC-R', priority: 'Critical', status: 'RESOLVED', createdAt: '2026-12-02T10:00:00.000Z' },
    NOW
  )
  assert.equal(resolved.isOverdue, false)
  assert.equal(resolved.isEscalated, false)
})

test('computeOperationalInsights calculates avg resolution time, pending zones, and workload balance', () => {
  const insights = computeOperationalInsights(
    [
      { id: '1', zone: 'Zone A', status: 'OPEN', priority: 'Critical', createdAt: '2026-12-02T11:30:00.000Z' },
      { id: '2', zone: 'Zone A', status: 'RESOLVED', priority: 'Low', createdAt: '2026-12-02T10:00:00.000Z', resolvedAt: '2026-12-02T10:30:00.000Z' },
    ],
    [
      { id: 'V1', assignedIncidentIds: ['1', '3'] },
      { id: 'V2', assignedIncidentIds: [] },
    ],
    NOW
  )

  assert.equal(insights.avgResolutionMinutes, 30)
  assert.deepEqual(insights.highestVolumeZone, { label: 'Zone A', count: 2 })
  assert.deepEqual(insights.pendingByZone, [{ label: 'Zone A', count: 1 }])
  assert.equal(insights.escalatedCount, 1)
  assert.deepEqual(insights.workloadImbalance, { spread: 2, overloadedCount: 1, status: 'Imbalanced' })
})

test('filterVolunteers filters by search and availability', () => {
  const roster = [
    { id: 'V1', name: 'Aarav', team: 'Medical', zone: 'Zone A', availability: 'BUSY' },
    { id: 'V2', name: 'Priya', team: 'Crowd', zone: 'Zone B', availability: 'NORMAL' },
  ]
  assert.equal(filterVolunteers(roster, { availability: 'NORMAL' }).length, 1)
  assert.equal(filterVolunteers(roster, { search: 'medical' }).length, 1)
})
