from typing import Any, Dict, List, Optional
from pydantic import BaseModel
from schemas.camera import (
    BoundingBox,
    CameraType,
    MovementLevel,
    ProcessingStatus,
    RiskLevel,
    ZoneName,
)


class TrackedPersonFrame(BaseModel):
    track_id: int
    bbox: BoundingBox
    center: List[float]
    prev_center: Optional[List[float]] = None
    displacement_px: float = 0.0
    speed_px_per_sec: float = 0.0
    direction: str = "UNKNOWN"


class FrameFlowMetrics(BaseModel):
    direction_counts: Dict[str, int] = {}
    dominant_direction: str = "UNKNOWN"
    opposite_flow_percent: float = 0.0
    stationary_percent: float = 0.0
    avg_pixel_speed: float = 0.0


class MovementAlert(BaseModel):
    alert_type: str
    severity: str
    zone: str
    camera_label: str
    timestamp_seconds: float
    measured_values: Dict[str, Any] = {}
    reason: str
    recommended_action: str


class MovementIntelligenceSummary(BaseModel):
    total_unique_tracks: int = 0
    dominant_direction: str = "UNKNOWN"
    opposite_flow_percent: float = 0.0
    stationary_percent: float = 0.0
    avg_pixel_speed: float = 0.0
    direction_distribution: Dict[str, int] = {}
    risk_reason: str = ""
    speed_unit_note: str = "Speeds are in pixels/second (px/s), not real-world m/s."


class FrameAnalysis(BaseModel):
    frame_index: int
    timestamp_seconds: float
    frame_width: int
    frame_height: int
    estimated_count: int
    risk_level: RiskLevel
    grid_counts: List[List[int]]
    detections: List[BoundingBox]
    tracked_people: List[TrackedPersonFrame] = []
    flow_metrics: Optional[FrameFlowMetrics] = None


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
    movement_intelligence: Optional[MovementIntelligenceSummary] = None
    alerts: List[MovementAlert] = []
    heatmap_summary: Optional[Dict[str, Any]] = None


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
