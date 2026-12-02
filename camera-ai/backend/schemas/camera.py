from enum import Enum
from typing import List, Optional
from pydantic import BaseModel, Field


class CameraType(str, Enum):
    CCTV = "CCTV"
    DRONE = "DRONE"


class ZoneName(str, Enum):
    ZONE_A = "Zone A"
    ZONE_B = "Zone B"
    ZONE_C = "Zone C"
    ZONE_D = "Zone D"


class ProcessingStatus(str, Enum):
    UPLOADED = "uploaded"
    PROCESSING = "processing"
    COMPLETED = "completed"
    ERROR = "error"


class RiskLevel(str, Enum):
    NORMAL = "NORMAL"
    WARNING = "WARNING"
    CRITICAL = "CRITICAL"


class MovementLevel(str, Enum):
    LOW = "LOW"
    MODERATE = "MODERATE"
    HIGH = "HIGH"


class BoundingBox(BaseModel):
    x1: float
    y1: float
    x2: float
    y2: float
    confidence: float = Field(..., ge=0.0, le=1.0)


class VideoUploadResponse(BaseModel):
    video_id: str
    filename: str
    camera_type: CameraType
    zone: ZoneName
    camera_label: str
    status: ProcessingStatus
    file_size_bytes: int
    uploaded_at: str


class VideoStatusResponse(BaseModel):
    video_id: str
    status: ProcessingStatus
    progress_percent: int = Field(..., ge=0, le=100)
    error_message: Optional[str] = None
