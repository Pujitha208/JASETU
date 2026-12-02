import test from 'node:test'
import assert from 'node:assert/strict'
import { buildCameraIncidentPayload, getCameraApiBase } from '../src/services/cameraAiService.js'

test('getCameraApiBase defaults to localhost:8000', () => {
  assert.equal(getCameraApiBase(), 'http://localhost:8000')
})

test('buildCameraIncidentPayload maps CRITICAL Camera AI result to JASETU incident', () => {
  const payload = buildCameraIncidentPayload({
    video_id: 'vid-123',
    camera_type: 'DRONE',
    zone: 'Zone C',
    camera_label: 'Drone North',
    estimated_avg_count: 34.5,
    estimated_max_count: 42,
    movement_summary: { level: 'HIGH' },
  })

  assert.equal(payload.type, 'crowd_density')
  assert.equal(payload.zone, 'Zone C')
  assert.equal(payload.severity, 'high')
  assert.equal(payload.source, 'camera_ai_prototype')
  assert.match(payload.description, /DRONE/)
  assert.match(payload.description, /Zone C/)
})
