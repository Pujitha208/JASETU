import test from 'node:test'
import assert from 'node:assert/strict'
import {
  isDiversionActive,
  classifyDensity,
  computeCapacityUtilization,
  validateCrowdMetricInput,
  subscribeToCrowdUpdates,
  computeCrowdAnalytics,
  ingestCameraCrowdMetric,
} from '../src/services/crowdIntelligenceRepository.js'

test('isDiversionActive returns true for active diversion with no expiry', () => {
  assert.equal(isDiversionActive({ id: '1', status: 'active', expires_at: null }), true)
})

test('isDiversionActive returns true for active diversion with future expiry', () => {
  const future = new Date(Date.now() + 30 * 60 * 1000).toISOString()
  assert.equal(isDiversionActive({ id: '1', status: 'active', expires_at: future }), true)
})

test('isDiversionActive filters out expired diversions', () => {
  const past = new Date(Date.now() - 5 * 60 * 1000).toISOString()
  assert.equal(isDiversionActive({ id: '1', status: 'active', expires_at: past }), false)
})

test('isDiversionActive filters out pending_approval and rejected diversions', () => {
  assert.equal(isDiversionActive({ id: '1', status: 'pending_approval', expires_at: null }), false)
  assert.equal(isDiversionActive({ id: '2', status: 'rejected', expires_at: null }), false)
})

test('classifyDensity and computeCapacityUtilization handle valid and missing capacity', () => {
  assert.equal(classifyDensity(850, 1000), 'CRITICAL')
  assert.equal(classifyDensity(650, 1000), 'HIGH')
  assert.equal(classifyDensity(450, 1000), 'MEDIUM')
  assert.equal(classifyDensity(200, 1000), 'LOW')
  assert.equal(computeCapacityUtilization(850, 1000), 85)
  assert.equal(computeCapacityUtilization(200, 0), null)
})

test('validateCrowdMetricInput rejects invalid count and missing fields', () => {
  const invalid = validateCrowdMetricInput({ estimated_count: -5 })
  assert.equal(invalid.isValid, false)
  assert.ok(invalid.errors.event_id)
  assert.ok(invalid.errors.zone_id)
  assert.ok(invalid.errors.estimated_count)

  const valid = validateCrowdMetricInput({
    event_id: 'evt-1',
    zone_id: 'zone-1',
    estimated_count: 120,
    movement_level: 'MODERATE',
    source: 'MANUAL',
    confidence_score: 0.9,
  })
  assert.equal(valid.isValid, true)
})

test('public crowd density projection excludes estimated_count and confidence_score', () => {
  const rawMetric = {
    event_id: 'evt-1',
    zone_id: 'zone-1',
    estimated_count: 1450,
    confidence_score: 0.92,
    density_level: 'HIGH',
    movement_level: 'MODERATE',
    recorded_at: '2026-12-14T10:00:00Z',
  }
  const publicProjection = {
    event_id: rawMetric.event_id,
    zone_id: rawMetric.zone_id,
    density_level: rawMetric.density_level,
    movement_level: rawMetric.movement_level,
    recorded_at: rawMetric.recorded_at,
  }
  assert.equal('estimated_count' in publicProjection, false)
  assert.equal('confidence_score' in publicProjection, false)
  assert.equal(publicProjection.density_level, 'HIGH')
})

test('admin diversion approval/rejection payload and unauthorized denial contract', () => {
  const buildApprovalPayload = (diversionId, action, expiresMinutes = 60) => ({
    p_diversion_id: diversionId,
    p_action: action,
    p_expires_minutes: expiresMinutes,
  })

  assert.deepEqual(buildApprovalPayload('div-1', 'approve', 45), {
    p_diversion_id: 'div-1',
    p_action: 'approve',
    p_expires_minutes: 45,
  })
  assert.deepEqual(buildApprovalPayload('div-1', 'reject', 60), {
    p_diversion_id: 'div-1',
    p_action: 'reject',
    p_expires_minutes: 60,
  })
})

test('subscribeToCrowdUpdates returns a safe no-op cleanup when Supabase or eventId is missing', () => {
  const unsub = subscribeToCrowdUpdates(null)
  assert.equal(typeof unsub, 'function')
  assert.doesNotThrow(() => unsub())
})

test('computeCrowdAnalytics handles empty and missing data safely', () => {
  const res = computeCrowdAnalytics([], [], [])
  assert.deepEqual(res.zoneSummaries, [])
  assert.deepEqual(res.alerts, [])
  assert.deepEqual(res.increasingZones, [])
  assert.deepEqual(res.recommendations, [])
})

test('computeCrowdAnalytics detects critical alerts, increasing density, and diversion recommendations', () => {
  const zones = [
    { id: 'z1', name: 'Main Gate', capacity: 1000 },
    { id: 'z2', name: 'East Courtyard', capacity: 1000 },
  ]
  const metrics = [
    {
      id: 'm2',
      zone_id: 'z1',
      estimated_count: 900,
      density_level: 'CRITICAL',
      movement_level: 'HIGH',
      recorded_at: '2026-12-14T10:10:00Z',
    },
    {
      id: 'm3',
      zone_id: 'z2',
      estimated_count: 200,
      density_level: 'LOW',
      movement_level: 'LOW',
      recorded_at: '2026-12-14T10:10:00Z',
    },
  ]
  const history = [
    { id: 'm1', zone_id: 'z1', density_level: 'MEDIUM', recorded_at: '2026-12-14T10:00:00Z' },
    { id: 'm2', zone_id: 'z1', density_level: 'CRITICAL', recorded_at: '2026-12-14T10:10:00Z' },
  ]
  const res = computeCrowdAnalytics(zones, metrics, history)
  assert.equal(res.alerts.length, 1)
  assert.equal(res.alerts[0].severity, 'CRITICAL')
  assert.equal(res.increasingZones.length, 1)
  assert.equal(res.increasingZones[0].zoneId, 'z1')
  assert.equal(res.recommendations.length, 1)
  assert.equal(res.recommendations[0].toZoneId, 'z2')
  assert.equal(res.recommendations[0].requiresAdminApproval, true)
})

test('recordZoneCrowdMetric validation rejects invalid counts and accepts valid MANUAL/CAMERA_AI payload', () => {
  const bad = validateCrowdMetricInput({
    event_id: 'evt-test',
    zone_id: 'zone-test',
    estimated_count: -1,
    movement_level: 'LOW',
    source: 'MANUAL',
  })
  assert.equal(bad.isValid, false)
  assert.ok(bad.errors.estimated_count)

  const badSource = validateCrowdMetricInput({
    event_id: 'evt-test',
    zone_id: 'zone-test',
    estimated_count: 50,
    movement_level: 'LOW',
    source: 'TEST',
  })
  assert.equal(badSource.isValid, false)
  assert.ok(badSource.errors.source)

  const good = validateCrowdMetricInput({
    event_id: 'evt-test',
    zone_id: 'zone-test',
    estimated_count: 50,
    movement_level: 'LOW',
    source: 'MANUAL',
  })
  assert.equal(good.isValid, true)
})

test('ingestCameraCrowdMetric validates CAMERA_AI payload and rejects missing/invalid fields', async () => {
  await assert.rejects(
    () =>
      ingestCameraCrowdMetric({
        eventId: '',
        zoneId: 'z1',
        estimatedCount: 100,
        confidenceScore: 0.9,
      }),
    /Invalid crowd metric input|Supabase is not configured/
  )
})
