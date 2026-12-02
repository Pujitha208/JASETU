from typing import List, Tuple
import math
from schemas.analytics import MovementSummary
from schemas.camera import BoundingBox, MovementLevel


def compute_3x3_grid_counts(
    detections: List[BoundingBox],
    frame_width: int,
    frame_height: int,
) -> List[List[int]]:
    """Map detected person centroids into a 3x3 spatial density grid."""
    grid = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
    if frame_width <= 0 or frame_height <= 0:
        return grid

    for det in detections:
        cx = (det.x1 + det.x2) / 2.0
        cy = (det.y1 + det.y2) / 2.0
        col = min(2, max(0, int((cx / frame_width) * 3)))
        row = min(2, max(0, int((cy / frame_height) * 3)))
        grid[row][col] += 1

    return grid


def average_grid_density(frame_grids: List[List[List[int]]]) -> List[List[float]]:
    if not frame_grids:
        return [[0.0, 0.0, 0.0], [0.0, 0.0, 0.0], [0.0, 0.0, 0.0]]

    totals = [[0.0, 0.0, 0.0], [0.0, 0.0, 0.0], [0.0, 0.0, 0.0]]
    for grid in frame_grids:
        for r in range(3):
            for c in range(3):
                totals[r][c] += grid[r][c]

    n = float(len(frame_grids))
    return [[round(totals[r][c] / n, 2) for c in range(3)] for r in range(3)]


def _centroids(detections: List[BoundingBox]) -> List[Tuple[float, float]]:
    return [((d.x1 + d.x2) / 2.0, (d.y1 + d.y2) / 2.0) for d in detections]


def estimate_crowd_movement(frame_detections: List[List[BoundingBox]]) -> MovementSummary:
    """Estimate crowd movement by nearest-centroid displacement across consecutive frames."""
    if len(frame_detections) < 2:
        return MovementSummary(
            level=MovementLevel.LOW,
            avg_centroid_displacement_px=0.0,
            notes="Single-frame sample; movement estimation requires >= 2 frames.",
        )

    displacements: List[float] = []
    for i in range(1, len(frame_detections)):
        prev_pts = _centroids(frame_detections[i - 1])
        curr_pts = _centroids(frame_detections[i])
        if not prev_pts or not curr_pts:
            continue

        for cx, cy in curr_pts:
            nearest_dist = min(math.hypot(cx - px, cy - py) for px, py in prev_pts)
            displacements.append(nearest_dist)

    if not displacements:
        return MovementSummary(
            level=MovementLevel.LOW,
            avg_centroid_displacement_px=0.0,
            notes="No overlapping person detections between consecutive frames.",
        )

    avg_disp = round(sum(displacements) / len(displacements), 2)
    if avg_disp >= 35.0:
        level = MovementLevel.HIGH
    elif avg_disp >= 12.0:
        level = MovementLevel.MODERATE
    else:
        level = MovementLevel.LOW

    return MovementSummary(
        level=level,
        avg_centroid_displacement_px=avg_disp,
        notes=f"Estimated from nearest-centroid displacement across {len(frame_detections)} sampled frames.",
    )
