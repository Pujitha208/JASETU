import sys
from pathlib import Path

import cv2
import numpy as np
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from main import app  # noqa: E402
from routers.video import processor_service  # noqa: E402
from schemas.camera import BoundingBox, RiskLevel  # noqa: E402
from services.crowd_analyzer import compute_3x3_grid_counts, estimate_crowd_movement  # noqa: E402
from services.risk_analyzer import classify_frame_risk  # noqa: E402


client = TestClient(app)


def _create_dummy_mp4(path: Path, frames: int = 4, width: int = 320, height: int = 240) -> bytes:
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    writer = cv2.VideoWriter(str(path), fourcc, 2.0, (width, height))
    for i in range(frames):
        img = np.zeros((height, width, 3), dtype=np.uint8)
        cv2.putText(img, f"F{i}", (20, 40), cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 255), 2)
        writer.write(img)
    writer.release()
    return path.read_bytes()


def test_health_endpoint():
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["prototype_recorded_footage_only"] is True


def test_upload_validation_rejects_invalid_extension():
    res = client.post(
        "/api/camera/upload",
        files={"file": ("notes.txt", b"hello", "text/plain")},
        data={"camera_type": "CCTV", "zone": "Zone A"},
    )
    assert res.status_code == 400
    assert "Unsupported file type" in res.json()["detail"]


def test_grid_density_and_risk_classification():
    boxes = [
        BoundingBox(x1=10, y1=10, x2=40, y2=60, confidence=0.9) for _ in range(16)
    ]
    grid = compute_3x3_grid_counts(boxes, 300, 300)
    assert grid[0][0] == 16
    assert classify_frame_risk(16, grid) == RiskLevel.CRITICAL


def test_movement_estimation():
    f1 = [BoundingBox(x1=10, y1=10, x2=30, y2=50, confidence=0.8)]
    f2 = [BoundingBox(x1=50, y1=10, x2=70, y2=50, confidence=0.8)]
    summary = estimate_crowd_movement([f1, f2])
    assert summary.avg_centroid_displacement_px == 40.0
    assert summary.level.value == "HIGH"


def test_upload_analyze_and_analytics_with_mocked_detector(tmp_path, monkeypatch):
    video_bytes = _create_dummy_mp4(tmp_path / "sample.mp4", frames=4)

    def mock_detect(frame_image, confidence_threshold=0.35):
        return [
            BoundingBox(x1=20, y1=20, x2=60, y2=120, confidence=0.92),
            BoundingBox(x1=140, y1=80, x2=180, y2=180, confidence=0.88),
        ]

    monkeypatch.setattr(processor_service.detector, "detect_people", mock_detect)

    upload_res = client.post(
        "/api/camera/upload",
        files={"file": ("cctv_gate.mp4", video_bytes, "video/mp4")},
        data={"camera_type": "CCTV", "zone": "Zone B", "camera_label": "Gate 2 CCTV"},
    )
    assert upload_res.status_code == 200
    video_id = upload_res.json()["video_id"]

    analyze_res = client.post(f"/api/camera/analyze/{video_id}?frame_interval_seconds=0.5")
    assert analyze_res.status_code == 200
    result = analyze_res.json()
    assert result["camera_type"] == "CCTV"
    assert result["zone"] == "Zone B"
    assert result["estimated_avg_count"] == 2.0
    assert result["overall_risk"] == "NORMAL"
    assert len(result["frames"]) >= 1

    analytics_res = client.get("/api/camera/analytics")
    assert analytics_res.status_code == 200
    analytics = analytics_res.json()
    assert analytics["cctv_summary"]["total_videos"] >= 1
    assert analytics["drone_summary"]["total_videos"] == 0


def test_readiness_endpoint_unavailable_returns_503(monkeypatch):
    monkeypatch.setattr(processor_service.detector, "is_available", lambda: False)
    res = client.get("/api/ready")
    assert res.status_code == 503
    body = res.json()
    assert body["ready"] is False
    assert body["yolo_available"] is False


def test_missing_model_file_raises_clear_error(tmp_path):
    from services.person_detector import PersonDetector

    missing_path = str(tmp_path / "missing_yolov8n.pt")
    detector = PersonDetector(model_name=missing_path)
    try:
        detector._ensure_model()
        assert False, "Expected RuntimeError for missing model file"
    except RuntimeError as exc:
        assert "not found" in str(exc)
