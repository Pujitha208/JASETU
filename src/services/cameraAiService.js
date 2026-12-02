const DEFAULT_CAMERA_API_BASE = 'http://localhost:8000';

export const getCameraApiBase = () => {
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_CAMERA_AI_API_URL) {
    return import.meta.env.VITE_CAMERA_AI_API_URL.replace(/\/$/, '');
  }
  return DEFAULT_CAMERA_API_BASE;
};

export async function checkCameraApiHealth(baseUrl = getCameraApiBase()) {
  const res = await fetch(`${baseUrl}/api/health`);
  if (!res.ok) {
    throw new Error(`Camera AI health check failed (${res.status})`);
  }
  return res.json();
}

export async function uploadCameraVideo(
  { file, cameraType, zone, cameraLabel },
  baseUrl = getCameraApiBase()
) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('camera_type', cameraType);
  formData.append('zone', zone);
  if (cameraLabel) {
    formData.append('camera_label', cameraLabel);
  }

  const res = await fetch(`${baseUrl}/api/camera/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Video upload failed (${res.status})`);
  }
  return res.json();
}

export async function analyzeCameraVideo(videoId, baseUrl = getCameraApiBase()) {
  const res = await fetch(`${baseUrl}/api/camera/analyze/${encodeURIComponent(videoId)}`, {
    method: 'POST',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Video analysis failed (${res.status})`);
  }
  return res.json();
}

export async function fetchCameraAnalytics(baseUrl = getCameraApiBase()) {
  const res = await fetch(`${baseUrl}/api/camera/analytics`);
  if (!res.ok) {
    throw new Error(`Failed to fetch camera analytics (${res.status})`);
  }
  return res.json();
}

export function buildCameraIncidentPayload(analysisResult) {
  return {
    type: 'crowd_density',
    category: 'Overcrowding',
    zone: analysisResult.zone || 'Zone A',
    location: `${analysisResult.camera_label || analysisResult.camera_type} (${analysisResult.zone})`,
    severity: 'high',
    description: `[Camera AI Prototype - ${analysisResult.camera_type}] Critical crowd density detected in ${analysisResult.zone}. Estimated avg count: ${analysisResult.estimated_avg_count}, max count: ${analysisResult.estimated_max_count}. Movement: ${analysisResult.movement_summary?.level || 'UNKNOWN'}.`,
    source: 'camera_ai_prototype',
  };
}
