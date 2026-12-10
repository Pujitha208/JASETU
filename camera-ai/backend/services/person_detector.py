from pathlib import Path
from typing import List, Optional
import numpy as np
from config import DEFAULT_CONFIDENCE_THRESHOLD, YOLO_MODEL_NAME
from schemas.camera import BoundingBox


class PersonDetector:
    """CPU-ready Ultralytics YOLO person-only detector (COCO class 0)."""

    def __init__(self, model_name: str = YOLO_MODEL_NAME):
        self.model_name = model_name
        self._model = None
        self._load_error: Optional[str] = None

    def _ensure_model(self):
        if self._model is not None:
            return self._model
        model_path = Path(self.model_name)
        if not model_path.exists():
            self._load_error = f"YOLO model file not found at '{self.model_name}'."
            raise RuntimeError(self._load_error)
        try:
            from ultralytics import YOLO

            self._model = YOLO(self.model_name)
            return self._model
        except Exception as exc:  # pragma: no cover - environment dependent
            self._load_error = str(exc)
            raise RuntimeError(f"Failed to load YOLO model '{self.model_name}': {exc}") from exc

    def is_available(self) -> bool:
        try:
            import ultralytics  # noqa: F401
            return True
        except Exception:
            return False

    def get_readiness(self) -> dict:
        model_exists = Path(self.model_name).exists()
        yolo_available = self.is_available()
        return {
            "ready": bool(model_exists and yolo_available),
            "model_path": self.model_name,
            "model_file_exists": model_exists,
            "yolo_available": yolo_available,
            "load_error": self._load_error,
        }

    def detect_people(
        self,
        frame_image: np.ndarray,
        confidence_threshold: float = DEFAULT_CONFIDENCE_THRESHOLD,
    ) -> List[BoundingBox]:
        model = self._ensure_model()
        results = model.predict(
            source=frame_image,
            classes=[0],  # person only
            conf=confidence_threshold,
            device="cpu",
            verbose=False,
        )

        detections: List[BoundingBox] = []
        if not results:
            return detections

        first_result = results[0]
        boxes = getattr(first_result, "boxes", None)
        if boxes is None:
            return detections

        for box in boxes:
            coords = box.xyxy[0].tolist()
            conf = float(box.conf[0].item()) if hasattr(box.conf[0], "item") else float(box.conf[0])
            detections.append(
                BoundingBox(
                    x1=round(float(coords[0]), 2),
                    y1=round(float(coords[1]), 2),
                    x2=round(float(coords[2]), 2),
                    y2=round(float(coords[3]), 2),
                    confidence=round(conf, 3),
                )
            )

        return detections
