from pathlib import Path
from typing import Optional
from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile

from config import (
    ALLOWED_EXTENSIONS,
    DEFAULT_CONFIDENCE_THRESHOLD,
    DEFAULT_FRAME_INTERVAL_SECONDS,
    MAX_UPLOAD_SIZE_BYTES,
)
from schemas.analytics import VideoAnalysisResult
from schemas.camera import (
    CameraType,
    VideoStatusResponse,
    VideoUploadResponse,
    ZoneName,
)
from services.video_processor import VideoProcessorService

router = APIRouter(prefix="/api/camera", tags=["Camera AI"])
processor_service = VideoProcessorService()


@router.post("/upload", response_model=VideoUploadResponse)
async def upload_video(
    file: UploadFile = File(...),
    camera_type: CameraType = Form(...),
    zone: ZoneName = Form(...),
    camera_label: Optional[str] = Form(None),
):
    if not file.filename:
        raise HTTPException(status_code=400, detail="Missing filename.")

    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {sorted(ALLOWED_EXTENSIONS)}",
        )

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded video file is empty.")
    if len(content) > MAX_UPLOAD_SIZE_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds maximum size of {MAX_UPLOAD_SIZE_BYTES // (1024 * 1024)} MB.",
        )

    return processor_service.register_upload(
        filename=file.filename,
        content=content,
        camera_type=camera_type,
        zone=zone,
        camera_label=camera_label,
    )


@router.post("/analyze/{video_id}", response_model=VideoAnalysisResult)
def analyze_video(
    video_id: str,
    frame_interval_seconds: float = Query(DEFAULT_FRAME_INTERVAL_SECONDS, ge=0.2, le=10.0),
    confidence_threshold: float = Query(DEFAULT_CONFIDENCE_THRESHOLD, ge=0.1, le=0.95),
):
    try:
        return processor_service.analyze_video(
            video_id=video_id,
            frame_interval_seconds=frame_interval_seconds,
            confidence_threshold=confidence_threshold,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {exc}") from exc


@router.get("/status/{video_id}", response_model=VideoStatusResponse)
def get_video_status(video_id: str):
    try:
        return processor_service.get_status(video_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/results/{video_id}", response_model=VideoAnalysisResult)
def get_video_results(video_id: str):
    try:
        return processor_service.get_results(video_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
