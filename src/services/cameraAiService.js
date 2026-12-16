const DEFAULT_CAMERA_API_BASE = 'http://localhost:8000'

const DEMO_EVENT_ID = 'b5fc9b40-f7af-4520-84e6-1add18c48e6e'

const ZONE_IDS = {
  'zone a': 'f1793fdd-0a2c-4992-943e-09770860bdf8',
  'zone b': '85de2b1e-756b-4985-bc55-46b45e880b31',
  'zone c': 'f8d275cf-33fd-458e-a51d-4de9d22bfdfe',
  'zone d': 'cdda1b61-a7c8-4afc-acdc-a3581e17ac12',
}

export const getCameraApiBase = () => {
  if (
    typeof import.meta !== 'undefined' &&
    import.meta.env?.VITE_CAMERA_AI_API_URL
  ) {
    return import.meta.env.VITE_CAMERA_AI_API_URL.replace(/\/$/, '')
  }

  return DEFAULT_CAMERA_API_BASE
}

export async function checkCameraApiHealth(
  baseUrl = getCameraApiBase()
) {
  const res = await fetch(`${baseUrl}/api/health`)

  if (!res.ok) {
    throw new Error(`Camera AI health check failed (${res.status})`)
  }

  return res.json()
}

export async function uploadCameraVideo(
  { file, cameraType, zone, cameraLabel },
  baseUrl = getCameraApiBase()
) {
  const formData = new FormData()

  formData.append('file', file)
  formData.append('camera_type', cameraType)
  formData.append('zone', zone)

  if (cameraLabel) {
    formData.append('camera_label', cameraLabel)
  }

  const res = await fetch(`${baseUrl}/api/camera/upload`, {
    method: 'POST',
    body: formData,
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(
      err.detail || `Video upload failed (${res.status})`
    )
  }

  return res.json()
}

export async function analyzeCameraVideo(
  videoId,
  baseUrl = getCameraApiBase()
) {
  const res = await fetch(
    `${baseUrl}/api/camera/analyze/${encodeURIComponent(videoId)}`,
    { method: 'POST' }
  )

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(
      err.detail || `Video analysis failed (${res.status})`
    )
  }

  return res.json()
}

export async function fetchCameraAnalytics(
  baseUrl = getCameraApiBase()
) {
  const res = await fetch(`${baseUrl}/api/camera/analytics`)

  if (!res.ok) {
    throw new Error(
      `Failed to fetch camera analytics (${res.status})`
    )
  }

  return res.json()
}

export function buildCameraIncidentPayload(analysisResult = {}) {
  const selectedZone = String(
    analysisResult.zone || 'Zone A'
  ).trim().toLowerCase()

  const zoneId = ZONE_IDS[selectedZone]

  if (!zoneId) {
    throw new Error(
      `Invalid camera zone: ${analysisResult.zone}. Select Zone A, B, C or D.`
    )
  }

  return {
    event_id: DEMO_EVENT_ID,
    zone_id: zoneId,

    type: 'crowd_density',
    category: 'Overcrowding',

    zone: analysisResult.zone || 'Zone A',

    location: `${
      analysisResult.camera_label ||
      analysisResult.camera_type ||
      'Camera'
    } (${analysisResult.zone || 'Zone A'})`,

    severity: 'high',

    description:
      `[Camera AI Prototype - ${analysisResult.camera_type || 'Unknown'}] ` +
      `Critical crowd density detected in ${analysisResult.zone || 'Zone A'}. ` +
      `Estimated avg count: ${analysisResult.estimated_avg_count ?? 'N/A'}, ` +
      `max count: ${analysisResult.estimated_max_count ?? 'N/A'}. ` +
      `Movement: ${analysisResult.movement_summary?.level || 'UNKNOWN'}.`,

    source: 'camera_ai_prototype',
  }
}