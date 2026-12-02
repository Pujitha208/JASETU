from collections import deque
from dataclasses import dataclass, field
from typing import Deque, Dict, List, Optional, Tuple
from config import (
    TRACKER_IOU_THRESHOLD,
    TRACKER_MAX_AGE_FRAMES,
    TRACKING_HISTORY_WINDOW,
)
from schemas.camera import BoundingBox


@dataclass
class TrackPoint:
    frame_index: int
    timestamp_seconds: float
    cx: float
    cy: float
    bbox: BoundingBox


@dataclass
class TrackState:
    track_id: int
    history: Deque[TrackPoint] = field(
        default_factory=lambda: deque(maxlen=TRACKING_HISTORY_WINDOW)
    )
    last_seen_frame: int = 0
    missed_frames: int = 0


def _compute_iou(a: BoundingBox, b: BoundingBox) -> float:
    ix1 = max(a.x1, b.x1)
    iy1 = max(a.y1, b.y1)
    ix2 = min(a.x2, b.x2)
    iy2 = min(a.y2, b.y2)
    iw = max(0.0, ix2 - ix1)
    ih = max(0.0, iy2 - iy1)
    inter = iw * ih
    if inter <= 0:
        return 0.0
    area_a = max(0.0, (a.x2 - a.x1) * (a.y2 - a.y1))
    area_b = max(0.0, (b.x2 - b.x1) * (b.y2 - b.y1))
    union = area_a + area_b - inter
    return inter / union if union > 0 else 0.0


class PersonTracker:
    """Maintains persistent person track IDs across frames with bounded history."""

    def __init__(
        self,
        iou_threshold: float = TRACKER_IOU_THRESHOLD,
        max_age_frames: int = TRACKER_MAX_AGE_FRAMES,
    ):
        self.iou_threshold = iou_threshold
        self.max_age_frames = max_age_frames
        self._next_id = 1
        self._tracks: Dict[int, TrackState] = {}

    def reset(self) -> None:
        self._next_id = 1
        self._tracks.clear()

    def update(
        self,
        detections: List[BoundingBox],
        frame_index: int,
        timestamp_seconds: float,
    ) -> List[Tuple[int, TrackState]]:
        """Associate detections with existing tracks via IoU, handling temporary loss."""
        matched_track_ids = set()
        results: List[Tuple[int, TrackState]] = []

        for det in detections:
            best_tid: Optional[int] = None
            best_iou = self.iou_threshold

            for tid, state in self._tracks.items():
                if tid in matched_track_ids or not state.history:
                    continue
                iou = _compute_iou(state.history[-1].bbox, det)
                if iou >= best_iou:
                    best_iou = iou
                    best_tid = tid

            if best_tid is None:
                best_tid = self._next_id
                self._next_id += 1
                self._tracks[best_tid] = TrackState(track_id=best_tid)

            matched_track_ids.add(best_tid)
            state = self._tracks[best_tid]
            cx = round((det.x1 + det.x2) / 2.0, 2)
            cy = round((det.y1 + det.y2) / 2.0, 2)
            state.history.append(
                TrackPoint(
                    frame_index=frame_index,
                    timestamp_seconds=timestamp_seconds,
                    cx=cx,
                    cy=cy,
                    bbox=det,
                )
            )
            state.last_seen_frame = frame_index
            state.missed_frames = 0
            results.append((best_tid, state))

        # Age out unmatched tracks
        expired = []
        for tid, state in self._tracks.items():
            if tid not in matched_track_ids:
                state.missed_frames += 1
                if state.missed_frames > self.max_age_frames:
                    expired.append(tid)
        for tid in expired:
            del self._tracks[tid]

        return results
