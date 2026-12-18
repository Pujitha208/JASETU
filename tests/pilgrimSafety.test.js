import test from 'node:test'
import assert from 'node:assert/strict'
import {
  assignMissingPersonVolunteer,
  buildPilgrimQrPayload,
  computePilgrimSafetyStats,
  findPossibleMatches,
  updateVolunteerMissingPersonCase,
  validateMissingPersonInput,
  validatePilgrimInput,
} from '../src/services/pilgrimSafetyRepository.js'

test('validatePilgrimInput validates required fields and age bounds', () => {
  const bad = validatePilgrimInput({ full_name: '', mobile_number: '123', emergency_contact: '' })
  assert.equal(bad.isValid, false)
  assert.ok(bad.errors.full_name)
  assert.ok(bad.errors.mobile_number)
  assert.ok(bad.errors.emergency_contact)

  const good = validatePilgrimInput({
    full_name: 'Sita Devi',
    age: 62,
    mobile_number: '9876543210',
    emergency_contact: '9123456780',
  })
  assert.equal(good.isValid, true)
})

test('validateMissingPersonInput validates required fields', () => {
  const bad = validateMissingPersonInput({ person_name: '', last_seen_location: '' })
  assert.equal(bad.isValid, false)
  assert.ok(bad.errors.person_name)
  assert.ok(bad.errors.last_seen_location)

  const good = validateMissingPersonInput({
    person_name: 'Ramesh Rao',
    approximate_age: 65,
    last_seen_location: 'Main Ghat',
    reporter_contact: '9876543210',
  })
  assert.equal(good.isValid, true)
})

test('buildPilgrimQrPayload excludes mobile_number and emergency_contact', () => {
  const qr = JSON.parse(
    buildPilgrimQrPayload({
      pilgrim_code: 'JST-P-1234ABCD',
      family_code: 'JST-FAM-101',
      full_name: 'Sita Devi',
      mobile_number: '9876543210',
      emergency_contact: '9123456780',
      special_assistance: 'Wheelchair',
    })
  )
  assert.equal(qr.pilgrim_code, 'JST-P-1234ABCD')
  assert.equal('mobile_number' in qr, false)
  assert.equal('emergency_contact' in qr, false)
})

test('findPossibleMatches ranks matching pilgrims and requires human verification', () => {
  const matches = findPossibleMatches(
    { person_name: 'Ramesh Rao', approximate_age: 65 },
    [
      { id: '1', full_name: 'Ramesh Rao', age: 64 },
      { id: '2', full_name: 'Kiran Kumar', age: 30 },
    ]
  )
  assert.equal(matches.length, 1)
  assert.equal(matches[0].pilgrim.id, '1')
  assert.equal(matches[0].requiresHumanVerification, true)
})

test('computePilgrimSafetyStats computes live database-driven counts', () => {
  const stats = computePilgrimSafetyStats({
    pilgrims: [{ id: 'p1', family_id: 'f1' }, { id: 'p2', family_id: 'f1' }],
    cases: [
      { id: 'c1', status: 'Found', verified_at: '2026-12-18T10:00:00Z' },
      { id: 'c2', status: 'Possible Match', assigned_volunteer_id: 'v1' },
    ],
  })
  assert.equal(stats.totalPilgrims, 2)
  assert.equal(stats.totalFamilies, 1)
  assert.equal(stats.totalMissingCases, 2)
  assert.equal(stats.totalFoundCases, 1)
  assert.equal(stats.pendingVerification, 1)
})

test('assignMissingPersonVolunteer and updateVolunteerMissingPersonCase fail safely when Supabase is not configured', async () => {
  await assert.rejects(
    () => assignMissingPersonVolunteer('case-1', 'vol-1'),
    /Supabase is not configured/
  )
  await assert.rejects(
    () => updateVolunteerMissingPersonCase('case-1', 'In Progress'),
    /Supabase is not configured/
  )
})
