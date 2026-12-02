from pathlib import Path
from typing import Set

BASE_DIR = Path(__file__).resolve().parent
TEMP_UPLOAD_DIR = BASE_DIR / "temp_uploads"
TEMP_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_EXTENSIONS: Set[str] = {".mp4", ".avi", ".mov"}
MAX_UPLOAD_SIZE_BYTES: int = 100 * 1024 * 1024  # 100 MB

DEFAULT_FRAME_INTERVAL_SECONDS: float = 1.0
MAX_FRAMES_PER_VIDEO: int = 60
DEFAULT_CONFIDENCE_THRESHOLD: float = 0.35
YOLO_MODEL_NAME: str = "yolov8n.pt"

# Prototype crowd risk thresholds (estimated people per frame)
RISK_WARNING_COUNT: int = 15
RISK_CRITICAL_COUNT: int = 30

# Prototype 3x3 grid density thresholds (people per grid cell)
CELL_HIGH_DENSITY_COUNT: int = 5

CALIBRATION_NOTE = (
    "Prototype thresholds (WARNING >= 15, CRITICAL >= 30 estimated persons/frame; "
    "3x3 grid cell high-density >= 5) are uncalibrated heuristics and require "
    "camera-angle and lens calibration before production deployment."
)

ALLOWED_ZONES = ("Zone A", "Zone B", "Zone C", "Zone D")
ALLOWED_CAMERA_TYPES = ("CCTV", "DRONE")

CORS_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
