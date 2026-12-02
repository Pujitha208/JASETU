# JASETU Camera AI – API Documentation

Base URL (default local dev): `http://localhost:8000`

## Endpoints

### `GET /api/health`
Returns service health, YOLO availability, and active job count.

### `POST /api/camera/upload`
Upload a recorded video (`multipart/form-data`):
- `file`: `.mp4`, `.avi`, or `.mov` (max 100 MB by default)
- `camera_type`: `CCTV` or `DRONE`
- `zone`: `Zone A`, `Zone B`, `Zone C`, or `Zone D`
- `camera_label`: Optional human-readable label

Returns `{ video_id, filename, camera_type, zone, status: "uploaded", ... }`.

### `POST /api/camera/analyze/{video_id}`
Triggers frame extraction, person detection, 3x3 density estimation, movement estimation, and risk classification.
Optional query/body parameters: `frame_interval_seconds` (default `1.0`), `confidence_threshold` (default `0.35`).

### `GET /api/camera/status/{video_id}`
Returns current processing status (`uploaded`, `processing`, `completed`, `error`) and progress percentage.

### `GET /api/camera/results/{video_id}`
Returns full analysis results:
- `estimated_avg_count`, `estimated_max_count`, `estimated_min_count`
- `overall_risk` (`NORMAL` | `WARNING` | `CRITICAL`)
- `movement_summary` (`LOW` | `MODERATE` | `HIGH`, average displacement)
- `zone_density_grid` (3x3 normalized density cells)
- `frames[]` with timestamp, `estimated_count`, `risk_level`, `detections[]` (`bbox`, `confidence`)
- `calibration_note` explaining prototype density/risk thresholds

### `GET /api/camera/analytics`
Returns aggregated analytics across all processed videos, separated by `CCTV` vs `DRONE` and by `Zone A`–`Zone D`.
