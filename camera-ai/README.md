# JASETU Camera AI – Crowd Intelligence Module (Prototype)

This module adds **recorded-video** Camera AI Crowd Intelligence to JASETU, supporting:
1. **Fixed CCTV camera footage** (`CCTV`)
2. **Drone aerial footage** (`DRONE`)

> [!IMPORTANT]
> This is a **prototype** analysing recorded sample footage (MP4/AVI/MOV). It does **not** connect to live CCTV RTSP streams or live drone telemetry.

## Architecture
- **Backend (`camera-ai/backend/`)**: Independent Python FastAPI service using OpenCV for frame extraction and Ultralytics YOLO (`yolov8n.pt`, person class `0`) for CPU-ready person detection, 3x3 grid density estimation, movement estimation, and prototype risk classification (`NORMAL`, `WARNING`, `CRITICAL`).
- **Frontend (`src/features/admin/CameraIntelligenceSection.jsx`)**: Integrated into `AdminPage.jsx` with Camera Overview, Feed Upload & Processing, AI Detection Preview (bounding boxes + metrics), Crowd Intelligence Charts, and manual Incident Creation via `IncidentContext`.

## Quick Start (Backend)
```bash
cd camera-ai/backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
Swagger UI: `http://localhost:8000/docs`
