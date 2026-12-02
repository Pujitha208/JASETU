from typing import Dict, List, Optional
from pydantic import BaseModel
from schemas.camera import (
    BoundingBox,
    CameraType,
    MovementLevel,
    ProcessingStatus,
    RiskLevel,
    ZoneName,
)


class FrameAnalysis(BaseModel):
    frame_index: int
    timestamp_seconds: float
    frame_width: int
    frame_height: int
    estimated_count: int
    risk_level: RiskLevel
    grid_counts: List[List[int]]
    detections: List[BoundingBox]


class MovementSummary(BaseModel):
    level: MovementLevel
    avg_centroid_displacement_px: float
    notes: str


class VideoAnalysisResult(BaseModel):
    video_id: str
    filename: str
    camera_type: CameraType
    zone: ZoneName
    camera_label: str
    status: ProcessingStatus
    is_prototype_recorded_footage: bool = True
    estimated_avg_count: float
    estimated_max_count: int
    estimated_min_count: int
    overall_risk: RiskLevel
    movement_summary: MovementSummary
    zone_density_grid: List[List[float]]
    frames: List[FrameAnalysis]
    calibration_note: str
    processed_at: str


class CameraTypeBreakdown(BaseModel):
    total_videos: int
    avg_estimated_count: float
    max_estimated_count: int
    critical_count: int


class ZoneRiskSummary(BaseModel):
    zone: str
    videos_processed: int
    avg_estimated_count: float
    highest_risk: RiskLevel


class AggregatedAnalyticsResponse(BaseModel):
    total_videos: int
    processed_videos: int
    error_videos: int
    cctv_summary: CameraTypeBreakdown
    drone_summary: CameraTypeBreakdown
    zone_summaries: List[ZoneRiskSummary]
    calibration_note: str
