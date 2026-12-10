# JASETU Camera AI – Crowd Intelligence Module (Prototype)

This module adds **recorded-video** Camera AI Crowd Intelligence to JASETU, supporting:
1. **Fixed CCTV camera footage** (`CCTV`)
2. **Drone aerial footage** (`DRONE`)

> [!IMPORTANT]
> This is a **prototype** analysing recorded sample footage (MP4/AVI/MOV). It does **not** connect to live CCTV RTSP streams or live drone telemetry.

## Architecture
- **Backend (`camera-ai/backend/`)**: Independent Python FastAPI service using OpenCV for frame extraction and Ultralytics YOLO (`yolov8n.pt`, person class `0`) for CPU/GPU person detection, 3x3 grid density estimation, movement estimation, and risk classification (`NORMAL`, `WARNING`, `CRITICAL`).
- **Frontend (`src/features/admin/CameraIntelligenceSection.jsx`)**: Integrated into `AdminPage.jsx` with Camera Overview, Feed Upload & Processing, AI Detection Preview, Crowd Intelligence Charts, a **Load Fallback Demo** option when YOLO is unavailable, and Incident Creation.

## Environment Variables
- `YOLO_MODEL_PATH` — path to YOLO weights (defaults to `camera-ai/backend/yolov8n.pt`)
- `CAMERA_AI_CORS_ORIGINS` — comma-separated allowed origins (defaults to `http://localhost:5173,http://127.0.0.1:5173`)

## Quick Start (Local Python)
```bash
cd camera-ai/backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
- Health: `GET http://localhost:8000/api/health`
- Readiness: `GET http://localhost:8000/api/ready`
- Swagger UI: `http://localhost:8000/docs`

## Docker Deployment (Linux — CPU & GPU)
```bash
cd camera-ai/backend
docker build -t jasetu-camera-ai .

# CPU
docker run -p 8000:8000 -e CAMERA_AI_CORS_ORIGINS=https://your-vercel-app.vercel.app jasetu-camera-ai

# GPU (NVIDIA Container Toolkit)
docker run --gpus all -p 8000:8000 -e CAMERA_AI_CORS_ORIGINS=https://your-vercel-app.vercel.app jasetu-camera-ai
```
