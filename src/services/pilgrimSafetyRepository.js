import { getSupabaseClient } from '../lib/supabase.js'

export const MISSING_CASE_STATUSES = [
  'Reported',
  'Under Review',
  'Possible Match',
  'Volunteer Assigned',
  'Verification Pending',
  'Found',
  'Closed',
]

export const VOLUNTEER_CASE_STATUSES = [
  'Assigned',
  'Accepted',
  'In Progress',
  'Assistance Provided',
  'Awaiting Verification',
  'Completed',
]

export function validatePilgrimInput(input = {}) {
  const errors = {}
  const fullName = String(input.full_name || '').trim()
  const mobile = String(input.mobile_number || '').trim()
  const emergency = String(input.emergency_contact || '').trim()
  const age = input.age === '' || input.age == null ? null : Number(input.age)

  if (!fullName) errors.full_name = 'Full name is required.'
  if (!mobile || mobile.length < 7) errors.mobile_number = 'Valid mobile number is required.'
  if (!emergency || emergency.length < 7) {
    errors.emergency_contact = 'Valid emergency contact is required.'
  }
  if (age !== null && (!Number.isInteger(age) || age < 0 || age > 120)) {
    errors.age = 'Age must be between 0 and 120.'
  }

  return { isValid: Object.keys(errors).length === 0, errors }
}

export function validateMissingPersonInput(input = {}) {
  const errors = {}
  const name = String(input.person_name || '').trim()
  const location = String(input.last_seen_location || '').trim()
  const contact = String(input.reporter_contact || '').trim()
  const age =
    input.approximate_age === '' || input.approximate_age == null
      ? null
      : Number(input.approximate_age)

  if (!name) errors.person_name = 'Person name is required.'
  if (!location) errors.last_seen_location = 'Last-seen location is required.'
  if (!contact || contact.length < 7) errors.reporter_contact = 'Reporter contact is required.'
  if (age !== null && (!Number.isInteger(age) || age < 0 || age > 120)) {
    errors.approximate_age = 'Approximate age must be between 0 and 120.'
  }

  return { isValid: Object.keys(errors).length === 0, errors }
}

export function buildPilgrimQrPayload(pilgrim = {}) {
  return JSON.stringify({
    v: 1,
    pilgrim_code: pilgrim.pilgrim_code || '',
    family_code: pilgrim.family_code || null,
    full_name: pilgrim.full_name || '',
    special_assistance: pilgrim.special_assistance || null,
  })
}

export function findPossibleMatches(missingCase = {}, pilgrims = []) {
  const targetName = String(missingCase.person_name || '').trim().toLowerCase()
  const targetAge =
    missingCase.approximate_age != null && missingCase.approximate_age !== ''
      ? Number(missingCase.approximate_age)
      : null

  if (!targetName || !Array.isArray(pilgrims)) return []

  const tokens = targetName.split(/\s+/).filter(Boolean)
  return pilgrims
    .map((p) => {
      const pName = String(p.full_name || '').trim().toLowerCase()
      let score = 0
      if (pName === targetName) score += 70
      else if (tokens.some((t) => pName.includes(t))) score += 40

      if (targetAge !== null && p.age != null) {
        const diff = Math.abs(Number(p.age) - targetAge)
        if (diff <= 2) score += 30
        else if (diff <= 5) score += 15
      }
      return { pilgrim: p, score, requiresHumanVerification: true }
    })
    .filter((m) => m.score >= 40)
    .sort((a, b) => b.score - a.score)
}

export function computePilgrimSafetyStats({ pilgrims = [], families = [], cases = [], volunteers = [] } = {}) {
  const familySet = new Set(
    [
      ...families.map((f) => f.id || f.family_code),
      ...pilgrims.map((p) => p.family_id || p.family_code).filter(Boolean),
    ]
  )
  return {
    totalPilgrims: pilgrims.length,
    totalFamilies: familySet.size,
    totalMissingCases: cases.length,
    totalFoundCases: cases.filter((c) => c.status === 'Found').length,
    pendingVerification: cases.filter(
      (c) => c.status === 'Possible Match' || c.status === 'Verification Pending'
    ).length,
    verifiedIdentities: cases.filter((c) => Boolean(c.verified_at)).length,
    activeVolunteers: volunteers.length,
    assignedCases: cases.filter((c) => Boolean(c.assigned_volunteer_id)).length,
    unassignedCases: cases.filter((c) => !c.assigned_volunteer_id && c.status !== 'Closed').length,
  }
}

export async function registerPilgrim(payload) {
  const validation = validatePilgrimInput(payload)
  if (!validation.isValid) {
    const err = new Error('Invalid pilgrim registration input.')
    err.validationErrors = validation.errors
    throw err
  }
  const client = getSupabaseClient()
  if (!client) throw new Error('Supabase is not configured.')

  const { data, error } = await client.rpc('register_public_pilgrim', {
    p_full_name: payload.full_name.trim(),
    p_age: payload.age === '' || payload.age == null ? null : Number(payload.age),
    p_gender: payload.gender || null,
    p_mobile_number: payload.mobile_number.trim(),
    p_emergency_contact: payload.emergency_contact.trim(),
    p_special_assistance: payload.special_assistance?.trim() || null,
    p_family_code: payload.family_code?.trim() || null,
    p_event_id: payload.event_id || null,
    p_family_invite_token: payload.family_invite_token?.trim() || null,
  })
  if (error) throw new Error(error.message || 'Unable to register pilgrim.')
  return data
}

export async function reportMissingPerson(payload) {
  const validation = validateMissingPersonInput(payload)
  if (!validation.isValid) {
    const err = new Error('Invalid missing person report input.')
    err.validationErrors = validation.errors
    throw err
  }
  const client = getSupabaseClient()
  if (!client) throw new Error('Supabase is not configured.')

  const { data, error } = await client.rpc('report_public_missing_person', {
    p_person_name: payload.person_name.trim(),
    p_approximate_age:
      payload.approximate_age === '' || payload.approximate_age == null
        ? null
        : Number(payload.approximate_age),
    p_last_seen_location: payload.last_seen_location.trim(),
    p_last_seen_at: payload.last_seen_at || null,
    p_clothing_description: payload.clothing_description?.trim() || null,
    p_identifying_details: payload.identifying_details?.trim() || null,
    p_reporter_contact: payload.reporter_contact.trim(),
    p_event_id: payload.event_id || null,
    p_photo_url: payload.photo_url || null,
  })
  if (error) throw new Error(error.message || 'Unable to submit missing person report.')
  return data
}

export async function listPilgrims() {
  const client = getSupabaseClient()
  if (!client) return []
  const { data, error } = await client
    .from('pilgrims')
    .select('id, pilgrim_code, family_id, event_id, full_name, age, gender, mobile_number, emergency_contact, special_assistance, created_at')
    .order('created_at', { ascending: false })
    .limit(200)
  if (error) throw new Error(error.message || 'Unable to load registered pilgrims.')
  return data || []
}

export async function listMissingPersonCases() {
  const client = getSupabaseClient()
  if (!client) return []
  const { data, error } = await client
    .from('missing_person_cases')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200)
  if (error) throw new Error(error.message || 'Unable to load missing person cases.')
  return data || []
}

export async function verifyMissingPersonMatch(caseId, pilgrimId, decision, notes = '') {
  const client = getSupabaseClient()
  if (!client) throw new Error('Supabase is not configured.')
  const { data, error } = await client.rpc('admin_verify_missing_person_match', {
    p_case_id: caseId,
    p_pilgrim_id: pilgrimId,
    p_decision: decision,
    p_notes: notes || null,
  })
  if (error) throw new Error(error.message || 'Unable to verify match.')
  return data
}

export async function assignMissingPersonVolunteer(caseId, volunteerId, notes = '') {
  const client = getSupabaseClient()
  if (!client) throw new Error('Supabase is not configured.')
  const { data, error } = await client.rpc('admin_assign_missing_person_volunteer', {
    p_case_id: caseId,
    p_volunteer_id: volunteerId,
    p_notes: notes || null,
  })
  if (error) throw new Error(error.message || 'Unable to assign volunteer.')
  return data
}

export async function listVolunteerMissingPersonCases(volunteerId) {
  const client = getSupabaseClient()
  if (!client || !volunteerId) return []
  const { data, error } = await client
    .from('missing_person_cases')
    .select('id, case_code, person_name, approximate_age, last_seen_location, clothing_description, status, volunteer_status, updated_at')
    .eq('assigned_volunteer_id', volunteerId)
    .order('updated_at', { ascending: false })
  if (error) throw new Error(error.message || 'Unable to load assigned missing person cases.')
  return data || []
}

export async function updateVolunteerMissingPersonCase(caseId, volunteerStatus, notes = '', location = '') {
  const client = getSupabaseClient()
  if (!client) throw new Error('Supabase is not configured.')
  const { data, error } = await client.rpc('volunteer_update_missing_person_case', {
    p_case_id: caseId,
    p_volunteer_status: volunteerStatus,
    p_notes: notes || null,
    p_location: location || null,
  })
  if (error) throw new Error(error.message || 'Unable to update case progress.')
  return data
}

export async function listVolunteerProfiles() {
  const client = getSupabaseClient()
  if (!client) return []
  const { data, error } = await client
    .from('profiles')
    .select('id, full_name, email, role')
    .eq('role', 'volunteer')
    .order('full_name', { ascending: true })
  if (error) throw new Error(error.message || 'Unable to load volunteer profiles.')
  return data || []
}

const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
const ALLOWED_PHOTO_EXTS = ['.jpg', '.jpeg', '.png', '.webp']
const MAX_PHOTO_BYTES = 5 * 1024 * 1024

function resolvePhotoMimeType(file) {
  const t = String(file?.type || '').toLowerCase()
  if (t === 'image/jpg') return 'image/jpeg'
  if (ALLOWED_PHOTO_TYPES.includes(t)) return t
  const name = String(file?.name || '').toLowerCase()
  if (name.endsWith('.png')) return 'image/png'
  if (name.endsWith('.webp')) return 'image/webp'
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg'
  return ''
}

export function validatePhotoFile(file) {
  if (!file) return { isValid: true, error: '' }
  const t = String(file.type || '').toLowerCase()
  const name = String(file.name || '').toLowerCase()
  const hasAllowedType = ALLOWED_PHOTO_TYPES.includes(t)
  const hasFallbackExt =
    (t === '' || t === 'application/octet-stream') &&
    ALLOWED_PHOTO_EXTS.some((ext) => name.endsWith(ext))
  if (!hasAllowedType && !hasFallbackExt) {
    return { isValid: false, error: 'Only JPEG, PNG, and WebP images are allowed.' }
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return { isValid: false, error: 'Photograph must be 5 MB or smaller.' }
  }
  return { isValid: true, error: '' }
}

export async function uploadMissingPersonPhoto(file) {
  const check = validatePhotoFile(file)
  if (!check.isValid) throw new Error(check.error)
  if (!file) return null
  const client = getSupabaseClient()
  if (!client) throw new Error('Supabase is not configured.')

  const mimeType = resolvePhotoMimeType(file) || 'image/jpeg'
  const buffer = await file.arrayBuffer()
  const safeBlob = new Blob([buffer], { type: mimeType })
  const formData = new FormData()
  formData.append('file', safeBlob, file.name || 'photo.jpg')
  const { data, error } = await client.functions.invoke('quick-service', {
    body: formData,
  })
  if (error) {
    const status = error.context?.status ? ` (HTTP ${error.context.status})` : ''
    throw new Error(`${error.message || 'Unable to upload photograph.'}${status}`)
  }
  return data?.path || null
}

export async function getSignedMissingPersonPhotoUrl(photoPath) {
  if (!photoPath) return null
  const client = getSupabaseClient()
  if (!client) return null
  const { data, error } = await client.storage
    .from('missing-person-photos')
    .createSignedUrl(photoPath, 300)
  if (error) return null
  return data?.signedUrl || null
}
