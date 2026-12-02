import test from 'node:test'
import assert from 'node:assert/strict'
import {
  generateUniquePrototypeReference,
  isSupportedIncidentCategory,
  isSupportedIncidentPriority,
  isUniquePrototypeReference,
  normalizeIncidentText,
  validateIncidentContact,
  validateIncidentDescription,
  validateIncidentLocation,
  validateIncidentPriority,
  validateIncidentSubmission,
} from '../src/lib/incidentValidation.js'

const validReport = {
  category: 'Medical assistance',
  description: '  Person  needs help near the north steps  ',
  location: '  Zone A, Main Ghat  ',
  contact: '+91 98765 43210',
}

test('normalizes incident text consistently', () => {
  assert.equal(normalizeIncidentText('  Zone   A  '), 'Zone A')
  assert.equal(normalizeIncidentText(null), '')
})

test('accepts supported incident categories and priorities', () => {
  assert.equal(isSupportedIncidentCategory('Medical assistance'), true)
  assert.equal(isSupportedIncidentCategory('Unknown category'), false)
  assert.equal(isSupportedIncidentPriority('Medium'), true)
  assert.equal(isSupportedIncidentPriority('Urgent'), false)
})

test('validates and trims a valid incident submission', () => {
  const result = validateIncidentSubmission(validReport)

  assert.equal(result.isValid, true)
  assert.deepEqual(result.errors, {})
  assert.equal(result.value.description, 'Person needs help near the north steps')
  assert.equal(result.value.location, 'Zone A, Main Ghat')
  assert.equal(result.value.contact, '+91 98765 43210')
})

test('returns clear errors for missing and unsupported fields', () => {
  const result = validateIncidentSubmission({
    category: 'Unknown category',
    description: 'short',
    location: ' ',
    contact: 'abc',
  })

  assert.equal(result.isValid, false)
  assert.equal(result.errors.category, 'Choose a supported incident category.')
  assert.equal(result.errors.description, 'Use at least 10 characters.')
  assert.equal(result.errors.location, 'Enter a location or landmark.')
  assert.equal(result.errors.contact, 'Enter a valid phone number or leave this field blank.')
})

test('allows blank optional contact', () => {
  assert.equal(validateIncidentContact(''), '')
  assert.equal(validateIncidentContact('   '), '')
  assert.equal(validateIncidentContact('+1 (555) 123-4567'), '')
})

test('rejects oversized descriptions and locations', () => {
  assert.equal(validateIncidentDescription('x'.repeat(501)), 'Keep the description to 500 characters or fewer.')
  assert.equal(validateIncidentLocation('x'.repeat(201)), 'Keep the location to 200 characters or fewer.')
})

test('validates priority values', () => {
  assert.equal(validateIncidentPriority('High'), '')
  assert.equal(validateIncidentPriority(''), 'Choose an incident priority.')
  assert.equal(validateIncidentPriority('Urgent'), 'Choose a supported incident priority.')
})

test('requires a unique prototype reference against existing incidents', () => {
  const existing = [{ id: 'INC-204', prototypeReference: null }, { id: 'PROTOTYPE-1234-ABCD', prototypeReference: 'PROTOTYPE-1234-ABCD' }]

  assert.equal(isUniquePrototypeReference('PROTOTYPE-1234-ABCD', existing), false)
  assert.equal(isUniquePrototypeReference('PROTOTYPE-9999-NEW', existing), true)
})

test('rejects duplicate prototype references already in the collection', () => {
  const existing = [{ id: 'INC-204', prototypeReference: null }, { id: 'PROTOTYPE-X', prototypeReference: 'PROTOTYPE-X' }]
  assert.equal(isUniquePrototypeReference('PROTOTYPE-X', existing), false)
})

test('generates a prototype reference not present in the collection', () => {
  const existing = [{ id: 'PROTOTYPE-123456-ABCDEFGH', prototypeReference: 'PROTOTYPE-123456-ABCDEFGH' }]
  const reference = generateUniquePrototypeReference(existing, 1700000000000, 'ABCDEFGH')

  assert.equal(reference.startsWith('PROTOTYPE-'), true)
  assert.equal(reference.length > 15, true)
  assert.equal(isUniquePrototypeReference(reference, existing), true)
})
