import { useState } from 'react'
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Cpu,
  Plane,
  Upload,
  Video,
} from 'lucide-react'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import StatusBadge from '../../components/ui/StatusBadge'
import {
  analyzeCameraVideo,
  buildCameraIncidentPayload,
  fetchCameraAnalytics,
  uploadCameraVideo,
} from '../../services/cameraAiService'
import { ingestCameraCrowdMetric } from '../../services/crowdIntelligenceRepository'

const ZONES = ['Zone A', 'Zone B', 'Zone C', 'Zone D']
const CAMERA_TYPES = [
  { value: 'CCTV', label: 'Fixed CCTV Footage' },
  { value: 'DRONE', label: 'Drone Aerial Footage' },
]

const RISK_BADGE_MAP = {
  NORMAL: 'RESOLVED',
  WARNING: 'ASSIGNED',
  CRITICAL: 'OPEN',
}

export default function CameraIntelligenceSection({ onCreateIncident, activeEvent = null, zones = [] }) {
  const [cameraType, setCameraType] = useState('CCTV')
  const [zone, setZone] = useState('Zone A')
  const [cameraLabel, setCameraLabel] = useState('')
  const [selectedFile, setSelectedFile] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [analysisResult, setAnalysisResult] = useState(null)
  const [selectedFrameIdx, setSelectedFrameIdx] = useState(0)
  const [analytics, setAnalytics] = useState(null)
  const [incidentCreatedForId, setIncidentCreatedForId] = useState(null)

  const handleUploadAndAnalyze = async (e) => {
    e.preventDefault()
    if (!selectedFile) {
      setErrorMessage('Please select a recorded .mp4, .avi, or .mov video file.')
      return
    }

    setIsProcessing(true)
    setErrorMessage('')
    setStatusMessage('Uploading recorded footage to Camera AI service...')

    try {
      const uploadRes = await uploadCameraVideo({
        file: selectedFile,
        cameraType,
        zone,
        cameraLabel,
      })

      setStatusMessage('Running frame extraction and YOLO person detection...')
      const result = await analyzeCameraVideo(uploadRes.video_id)
      setAnalysisResult(result)
      setSelectedFrameIdx(0)
      setIncidentCreatedForId(null)
      setStatusMessage(`Analysis complete for ${result.camera_label}.`)

      const agg = await fetchCameraAnalytics().catch(() => null)
      if (agg) setAnalytics(agg)
    } catch (err) {
      setErrorMessage(
        err?.message ||
          'Camera AI backend unreachable. Start FastAPI on http://localhost:8000.'
      )
      setStatusMessage('')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleManualCreateIncident = async () => {
    if (!analysisResult) return
    if (typeof onCreateIncident !== 'function') {
      setErrorMessage('Incident creation is not connected. Please check the AdminPage onCreateIncident prop.')
      return
    }

    try {
      const payload = buildCameraIncidentPayload(analysisResult)
      await onCreateIncident({
        id: `CAM-${Date.now()}`,
        ...payload,
      })
      setIncidentCreatedForId(analysisResult.video_id)
      setStatusMessage('Camera AI incident created successfully.')
      setErrorMessage('')
    } catch (err) {
      setErrorMessage(err?.message || 'Unable to create an incident from this camera analysis.')
    }
  }

  const activeFrame = analysisResult?.frames?.[selectedFrameIdx] || null

  return (
    <section aria-labelledby="camera-ai-heading" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="camera-ai-heading" className="text-xl font-semibold text-slate-900 flex items-center gap-2">
            <Cpu className="h-5 w-5 text-indigo-600" aria-hidden="true" />
            Camera AI Crowd Intelligence
          </h2>
          <p className="text-sm text-slate-600">
            Prototype recorded-footage analyser for fixed CCTV and drone aerial clips (not live feeds).
          </p>
        </div>
        <StatusBadge status="ASSIGNED" label="Prototype · Recorded Video" />
      </div>

      {/* Camera Overview KPIs */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500">Total Videos</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {analytics?.total_videos ?? (analysisResult ? 1 : 0)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1">
            <Camera className="h-3.5 w-3.5" aria-hidden="true" /> CCTV
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {analytics?.cctv_summary?.total_videos ??
              (analysisResult?.camera_type === 'CCTV' ? 1 : 0)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1">
            <Plane className="h-3.5 w-3.5" aria-hidden="true" /> Drone
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {analytics?.drone_summary?.total_videos ??
              (analysisResult?.camera_type === 'DRONE' ? 1 : 0)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500">Processed</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">
            {analytics?.processed_videos ?? (analysisResult ? 1 : 0)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500">Errors</p>
          <p className="mt-1 text-2xl font-bold text-rose-700">
            {analytics?.error_videos ?? 0}
          </p>
        </Card>
      </div>

      {/* Camera Feed Management (Upload & Analyze) */}
      <Card className="p-5">
        <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
          <Video className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          Camera Feed Management
        </h3>
        <form onSubmit={handleUploadAndAnalyze} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-4">
          <div>
            <label htmlFor="camera-type-select" className="block text-xs font-medium text-slate-700">
              Camera Source
            </label>
            <select
              id="camera-type-select"
              value={cameraType}
              onChange={(e) => setCameraType(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {CAMERA_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="camera-zone-select" className="block text-xs font-medium text-slate-700">
              Zone
            </label>
            <select
              id="camera-zone-select"
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {ZONES.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="camera-label-input" className="block text-xs font-medium text-slate-700">
              Camera Label (Optional)
            </label>
            <input
              id="camera-label-input"
              type="text"
              value={cameraLabel}
              onChange={(e) => setCameraLabel(e.target.value)}
              placeholder="e.g. Gate 2 North CCTV"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="camera-video-file" className="block text-xs font-medium text-slate-700">
              Recorded Video (.mp4, .avi, .mov)
            </label>
            <input
              id="camera-video-file"
              type="file"
              accept=".mp4,.avi,.mov"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="mt-1 w-full text-xs text-slate-700 file:mr-2 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-700"
            />
          </div>

          <div className="md:col-span-4 flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={isProcessing}>
              <Upload className="mr-2 h-4 w-4" aria-hidden="true" />
              {isProcessing ? 'Analyzing Footage...' : 'Upload & Analyze Video'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={isProcessing}
              onClick={() => {
                setErrorMessage('')
                setIncidentCreatedForId(null)
                setSelectedFrameIdx(0)
                setAnalysisResult({
                  video_id: `demo-${Date.now()}`,
                  camera_type: cameraType,
                  zone,
                  camera_label: cameraLabel || `${cameraType} - ${zone} (Fallback Demo)`,
                  overall_risk: 'CRITICAL',
                  estimated_avg_count: 34,
                  estimated_max_count: 42,
                  movement_summary: { level: 'HIGH' },
                  zone_density_grid: [
                    [3, 5, 2],
                    [6, 8, 4],
                    [2, 3, 1],
                  ],
                  frames: [
                    {
                      frame_index: 1,
                      timestamp_seconds: 1.0,
                      frame_width: 640,
                      frame_height: 360,
                      estimated_count: 34,
                      detections: [
                        { x1: 120, y1: 90, x2: 180, y2: 240 },
                        { x1: 260, y1: 100, x2: 320, y2: 250 },
                      ],
                    },
                  ],
                  calibration_note:
                    'Fallback demonstration payload (YOLO model not executed).',
                })
                setStatusMessage('Loaded fallback demonstration result (YOLO not executed).')
              }}
            >
              Load Fallback Demo
            </Button>
            {statusMessage && <span className="text-sm text-slate-700">{statusMessage}</span>}
            {errorMessage && <span className="text-sm font-medium text-rose-700">{errorMessage}</span>}
          </div>
        </form>
      </Card>

      {/* AI Analysis Results & Incident Integration */}
      {analysisResult && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="p-5 lg:col-span-2 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  AI Analysis Results — {analysisResult.camera_label}
                </h3>
                <p className="text-xs text-slate-500">
                  {analysisResult.camera_type} · {analysisResult.zone} · Estimated counts
                </p>
              </div>
              <StatusBadge
                status={RISK_BADGE_MAP[analysisResult.overall_risk] || 'OPEN'}
                label={`Risk: ${analysisResult.overall_risk}`}
              />
            </div>

            <div className={`rounded-lg border p-4 flex flex-wrap items-center justify-between gap-3 ${
              analysisResult.overall_risk === 'CRITICAL'
                ? 'border-rose-200 bg-rose-50'
                : analysisResult.overall_risk === 'WARNING'
                  ? 'border-amber-200 bg-amber-50'
                  : 'border-indigo-200 bg-indigo-50'
            }`}>
              <div className="flex items-start gap-2.5">
                {analysisResult.overall_risk === 'CRITICAL' && (
                  <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {analysisResult.overall_risk === 'CRITICAL'
                      ? `Critical Crowd Density Detected (${analysisResult.zone})`
                      : analysisResult.overall_risk === 'WARNING'
                        ? `Crowd Warning Detected (${analysisResult.zone})`
                        : `Camera Analysis Complete (${analysisResult.zone})`}
                  </p>
                  <p className="text-xs text-slate-700">
                    Review the analysis and create an incident if action is required.
                    Detected risk: {analysisResult.overall_risk}.
                  </p>
                </div>
              </div>
              {incidentCreatedForId === analysisResult.video_id ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Incident Created
                </span>
              ) : (
                <Button
                  type="button"
                  onClick={handleManualCreateIncident}
                  disabled={!onCreateIncident}
                >
                  Create Incident
                </Button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Est. Avg Count</p>
                <p className="text-lg font-bold text-slate-900">{analysisResult.estimated_avg_count}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Est. Max Count</p>
                <p className="text-lg font-bold text-slate-900">{analysisResult.estimated_max_count}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Movement</p>
                <p className="text-lg font-bold text-slate-900">
                  {analysisResult.movement_summary?.level}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Frames Sampled</p>
                <p className="text-lg font-bold text-slate-900">{analysisResult.frames.length}</p>
              </div>
            </div>

            {/* Frame Detection Preview */}
            {activeFrame && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>
                    Frame #{activeFrame.frame_index} ({activeFrame.timestamp_seconds}s) —{' '}
                    {activeFrame.estimated_count} estimated people
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={selectedFrameIdx === 0}
                      onClick={() => setSelectedFrameIdx((i) => Math.max(0, i - 1))}
                      className="rounded border border-slate-300 px-2 py-0.5 disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={selectedFrameIdx >= analysisResult.frames.length - 1}
                      onClick={() =>
                        setSelectedFrameIdx((i) =>
                          Math.min(analysisResult.frames.length - 1, i + 1)
                        )
                      }
                      className="rounded border border-slate-300 px-2 py-0.5 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
                <svg
                  viewBox={`0 0 ${activeFrame.frame_width} ${activeFrame.frame_height}`}
                  className="w-full max-h-64 rounded-lg border border-slate-200 bg-slate-900"
                  role="img"
                  aria-label="Detected person bounding boxes preview"
                >
                  {activeFrame.detections.map((det, idx) => (
                    <g key={idx}>
                      <rect
                        x={det.x1}
                        y={det.y1}
                        width={Math.max(1, det.x2 - det.x1)}
                        height={Math.max(1, det.y2 - det.y1)}
                        fill="none"
                        stroke="#22c55e"
                        strokeWidth="2"
                      />
                    </g>
                  ))}
                </svg>
              </div>
            )}

            <p className="text-xs text-slate-500">{analysisResult.calibration_note}</p>

            {/* Advanced Movement Intelligence */}
            {analysisResult.movement_intelligence && (
              <div className="border-t border-slate-200 pt-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-slate-900">
                    Advanced Movement Intelligence
                  </h4>
                  <span className="text-xs text-slate-500">
                    {analysisResult.movement_intelligence.speed_unit_note}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <div className="rounded-lg bg-indigo-50 p-2.5">
                    <p className="text-[11px] text-indigo-700">Unique Tracks</p>
                    <p className="text-base font-bold text-indigo-950">
                      {analysisResult.movement_intelligence.total_unique_tracks}
                    </p>
                  </div>
                  <div className="rounded-lg bg-indigo-50 p-2.5">
                    <p className="text-[11px] text-indigo-700">Dominant Flow</p>
                    <p className="text-base font-bold text-indigo-950">
                      {analysisResult.movement_intelligence.dominant_direction}
                    </p>
                  </div>
                  <div className="rounded-lg bg-indigo-50 p-2.5">
                    <p className="text-[11px] text-indigo-700">Opposite Flow</p>
                    <p className="text-base font-bold text-indigo-950">
                      {analysisResult.movement_intelligence.opposite_flow_percent}%
                    </p>
                  </div>
                  <div className="rounded-lg bg-indigo-50 p-2.5">
                    <p className="text-[11px] text-indigo-700">Stationary</p>
                    <p className="text-base font-bold text-indigo-950">
                      {analysisResult.movement_intelligence.stationary_percent}%
                    </p>
                  </div>
                  <div className="rounded-lg bg-indigo-50 p-2.5">
                    <p className="text-[11px] text-indigo-700">Avg Pixel Speed</p>
                    <p className="text-base font-bold text-indigo-950">
                      {analysisResult.movement_intelligence.avg_pixel_speed} px/s
                    </p>
                  </div>
                </div>

                {analysisResult.alerts?.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-700">Movement & Flow Alerts</p>
                    {analysisResult.alerts.map((al, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between font-semibold text-amber-950">
                          <span>{al.alert_type} ({al.severity})</span>
                          <span>t = {al.timestamp_seconds}s</span>
                        </div>
                        <p className="mt-1 text-amber-900">{al.reason}</p>
                        <p className="mt-0.5 text-amber-800">
                          Action: {al.recommended_action}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* 3x3 Zone Density Grid & Timestamp Trend */}
          <Card className="p-5 space-y-4">
            <h3 className="text-base font-semibold text-slate-900">3x3 Zone Density Grid</h3>
            <div className="grid grid-cols-3 gap-2">
              {analysisResult.zone_density_grid.flat().map((val, idx) => (
                <div
                  key={idx}
                  className={`rounded-md p-3 text-center text-xs font-semibold ${
                    val >= 5
                      ? 'bg-rose-100 text-rose-900'
                      : val >= 2
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-emerald-50 text-emerald-900'
                  }`}
                >
                  {val}
                </div>
              ))}
            </div>

            <div>
              <h4 className="text-sm font-semibold text-slate-900 mb-2">
                Crowd Count Over Time
              </h4>
              <div className="flex items-end gap-1 h-24 border-b border-slate-200 pb-1">
                {analysisResult.frames.map((f, idx) => {
                  const maxC = Math.max(1, analysisResult.estimated_max_count)
                  const heightPct = Math.max(8, Math.round((f.estimated_count / maxC) * 100))
                  return (
                    <div
                      key={idx}
                      title={`${f.timestamp_seconds}s: ${f.estimated_count}`}
                      style={{ height: `${heightPct}%` }}
                      className="flex-1 rounded-t bg-indigo-500"
                    />
                  )
                })}
              </div>
            </div>
          </Card>
        </div>
      )}
    </section>
  )
}
