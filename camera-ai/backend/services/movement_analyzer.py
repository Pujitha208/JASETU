import math
from typing import Optional, Tuple
from config import DIRECTION_CONFIDENCE_THRESHOLD, MIN_MOVEMENT_PX_PER_SEC
from services.person_tracker import TrackState


def classify_direction(
    dx: float,
    dy: float,
    speed_px_per_sec: float,
    confidence: float,
    min_speed_px_per_sec: float = MIN_MOVEMENT_PX_PER_SEC,
    min_confidence: float = DIRECTION_CONFIDENCE_THRESHOLD,
) -> str:
    """
    Classify movement direction in image coordinates:
    +x = EAST, -x = WEST, +y = SOUTH, -y = NORTH.
    """
    if confidence < min_confidence:
        return "UNKNOWN"
    if speed_px_per_sec < min_speed_px_per_sec:
        return "STATIONARY"

    angle = math.degrees(math.atan2(dy, dx))  # -180 to 180
    if -22.5 <= angle < 22.5:
        return "EAST"
    if 22.5 <= angle < 67.5:
        return "SOUTH_EAST"
    if 67.5 <= angle < 112.5:
        return "SOUTH"
    if 112.5 <= angle < 157.5:
        return "SOUTH_WEST"
    if angle >= 157.5 or angle < -157.5:
        return "WEST"
    if -157.5 <= angle < -112.5:
        return "NORTH_WEST"
    if -112.5 <= angle < -67.5:
        return "NORTH"
    return "NORTH_EAST"


def compute_track_kinematics(state: TrackState) -> Tuple[Optional[Tuple[float, float]], float, float, str]:
    """Return (prev_center, displacement_px, speed_px_per_sec, direction) from bounded history."""
    if len(state.history) < 2:
        return None, 0.0, 0.0, "UNKNOWN"

    prev_pt = state.history[-2]
    curr_pt = state.history[-1]
    dx = curr_pt.cx - prev_pt.cx
    dy = curr_pt.cy - prev_pt.cy
    disp = round(math.hypot(dx, dy), 2)
    dt = max(0.05, curr_pt.timestamp_seconds - prev_pt.timestamp_seconds)
    speed = round(disp / dt, 2)
    direction = classify_direction(dx, dy, speed, curr_pt.bbox.confidence)
    return (prev_pt.cx, prev_pt.cy), disp, speed, direction
