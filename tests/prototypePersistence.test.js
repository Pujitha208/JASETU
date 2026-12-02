import test from 'node:test'
import assert from 'node:assert/strict'
import {
  INCIDENT_STORAGE_KEY,
  loadPrototypeIncidents,
  savePrototypeIncidents,
} from '../src/lib/prototypePersistence.js'

const mockIncident = {
  id: 'INC-TEST',
  type: 'General assistance',
  zone: 'Zone A',
  locationName: 'Test location',
  priority: 'Medium',
  status: 'OPEN',
  responder: '',
  time: 'Just now',
  assignmentStatus: 'AVAILABLE',
}

test('uses fallback incidents when localStorage is unavailable', () => {
  assert.deepEqual(loadPrototypeIncidents([mockIncident]), [mockIncident])
})

test('prototype storage key is stable and project-specific', () => {
  assert.equal(INCIDENT_STORAGE_KEY, 'jasetu.prototype.incidents.v1')
})

test('prototype persistence save is a safe no-op outside a browser', () => {
  assert.doesNotThrow(() => savePrototypeIncidents([mockIncident]))
})
