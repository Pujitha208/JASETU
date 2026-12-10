import test from 'node:test'
import assert from 'node:assert/strict'
import {
  AssignmentContractNotAvailableError,
  listAssignments,
} from '../src/services/assignmentRepository.js'
import {
  IncidentContractNotAvailableError,
  listIncidents,
} from '../src/services/incidentRepository.js'
import { getBackendReadiness } from '../src/services/backendReadinessService.js'

test('reports backend contract state without claiming persistence', () => {
  const readiness = getBackendReadiness()

  assert.equal(typeof readiness.supabaseConfigured, 'boolean')
  assert.equal(Array.isArray(readiness.supabaseMissing), true)
  assert.equal(readiness.incidentContractStatus, 'NOT_APPROVED')
  assert.equal(readiness.assignmentContractStatus, 'NOT_APPROVED')
  assert.equal(readiness.incidentPersistenceReady, false)
  assert.equal(readiness.assignmentPersistenceReady, false)
})

test('reports supabase as not configured when env variables are absent', () => {
  const readiness = getBackendReadiness()

  // In the test environment there are no VITE_* env variables set.
  // Therefore, the Supabase client is not configured.
  assert.equal(readiness.supabaseConfigured, false)
  assert.ok(
    readiness.supabaseMissing.length > 0,
    'Expected at least one missing env variable'
  )
})

test('incident repository reports missing Supabase configuration', async () => {
  await assert.rejects(listIncidents(), (error) => {
    assert.equal(
      error instanceof IncidentContractNotAvailableError,
      true
    )

    assert.equal(
      error.message,
      'Supabase is not configured. Check your .env file.'
    )

    return true
  })
})

test('assignment repository is unavailable until contract approval', async () => {
  await assert.rejects(listAssignments(), (error) => {
    assert.equal(
      error instanceof AssignmentContractNotAvailableError,
      true
    )

    assert.equal(
      error.message,
      'Assignment backend contract is not approved'
    )

    return true
  })
})