import test from 'node:test'
import assert from 'node:assert/strict'
import { validateEventInput } from '../src/services/eventRepository.js'
import { validateFacilityInput } from '../src/services/facilityRepository.js'

test('validateEventInput accepts valid event and rejects invalid dates/missing name', () => {
  const valid = validateEventInput({
    name: 'Pushkaralu 2026',
    location: 'Main Ghat',
    start_date: '2026-12-10T08:00',
    end_date: '2026-12-12T18:00',
    status: 'active',
  })
  assert.equal(valid.isValid, true)
  assert.equal(valid.value.name, 'Pushkaralu 2026')

  const invalid = validateEventInput({
    name: '',
    start_date: '2026-12-12T08:00',
    end_date: '2026-12-10T08:00',
    status: 'unknown',
  })
  assert.equal(invalid.isValid, false)
  assert.ok(invalid.errors.name)
  assert.ok(invalid.errors.end_date)
  assert.ok(invalid.errors.status)
})

test('validateFacilityInput accepts valid facility and rejects missing required fields', () => {
  const valid = validateFacilityInput({
    event_id: 'b5fc9b40-f7af-4520-84e6-1add18c48e6e',
    zone_id: 'f1793fdd-0a2c-4992-943e-09770860bdf8',
    name: 'Medical Tent 1',
    facility_type: 'Medical help',
    location: 'Near North Steps',
    status: 'active',
  })
  assert.equal(valid.isValid, true)
  assert.equal(valid.value.name, 'Medical Tent 1')

  const invalid = validateFacilityInput({
    event_id: 'not-a-uuid',
    name: '',
    facility_type: '',
    location: '',
    status: 'broken',
  })
  assert.equal(invalid.isValid, false)
  assert.ok(invalid.errors.event_id)
  assert.ok(invalid.errors.name)
  assert.ok(invalid.errors.facility_type)
  assert.ok(invalid.errors.location)
  assert.ok(invalid.errors.status)
})
