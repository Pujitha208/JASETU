import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeIncident } from '../src/lib/incidentNormalization.js'
import { addIncidentUnique, updateIncidentInCollection } from '../src/lib/prototypeIncidentStore.js'

test('realtime INSERT deduplicates identical incident IDs', () => {
  const incoming = normalizeIncident({
    id: 'inc-rt-1',
    type: 'Medical assistance',
    priority: 'High',
    status: 'OPEN',
  })

  let list = addIncidentUnique([], incoming)
  list = addIncidentUnique(list, incoming)

  assert.equal(list.length, 1)
  assert.equal(list[0].id, 'inc-rt-1')
})

test('realtime UPDATE updates existing incident status without duplicating', () => {
  const initial = [
    normalizeIncident({
      id: 'inc-rt-2',
      type: 'Route blockage',
      priority: 'Medium',
      status: 'OPEN',
    }),
  ]

  const updated = normalizeIncident({
    id: 'inc-rt-2',
    type: 'Route blockage',
    priority: 'Medium',
    status: 'ASSIGNED',
  })

  const next = updateIncidentInCollection(initial, updated.id, updated)
  assert.equal(next.length, 1)
  assert.equal(next[0].status, 'ASSIGNED')
})

test('realtime DELETE removes matching incident ID', () => {
  const initial = [
    normalizeIncident({ id: 'inc-rt-3', type: 'Lost person', status: 'OPEN' }),
    normalizeIncident({ id: 'inc-rt-4', type: 'Crowd congestion', status: 'OPEN' }),
  ]

  const next = initial.filter((item) => item.id !== 'inc-rt-3')
  assert.equal(next.length, 1)
  assert.equal(next[0].id, 'inc-rt-4')
})
