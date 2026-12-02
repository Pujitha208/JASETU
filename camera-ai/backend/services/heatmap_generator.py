from typing import Dict, List, Tuple
from schemas.camera import BoundingBox


def compute_grid_counts(
    detections: List[BoundingBox],
    frame_width: int,
    frame_height: int,
    grid_size: int = 3,
) -> List[List[int]]:
    grid = [[0 for _ in range(grid_size)] for _ in range(grid_size)]
    if frame_width <= 0 or frame_height <= 0 or grid_size <= 0:
        return grid

    for det in detections:
        cx = (det.x1 + det.x2) / 2.0
        cy = (det.y1 + det.y2) / 2.0
        col = min(grid_size - 1, max(0, int((cx / frame_width) * grid_size)))
        row = min(grid_size - 1, max(0, int((cy / frame_height) * grid_size)))
        grid[row][col] += 1
    return grid


def summarize_density_heatmap(frame_grids: List[List[List[int]]]) -> Dict:
    if not frame_grids:
        return {
            "normalized_grid": [[0.0, 0.0, 0.0], [0.0, 0.0, 0.0], [0.0, 0.0, 0.0]],
            "highest_density_cell": [0, 0],
            "density_trend": "STABLE",
        }

    rows = len(frame_grids[0])
    cols = len(frame_grids[0][0])
    totals = [[0.0 for _ in range(cols)] for _ in range(rows)]
    for g in frame_grids:
        for r in range(rows):
            for c in range(cols):
                totals[r][c] += g[r][c]

    n = float(len(frame_grids))
    avgs = [[round(totals[r][c] / n, 2) for c in range(cols)] for r in range(rows)]
    max_val = max((v for row in avgs for v in row), default=0.0)
    normalized = [
        [round(v / max_val, 2) if max_val > 0 else 0.0 for v in row] for row in avgs
    ]

    best_cell: Tuple[int, int] = (0, 0)
    best_val = -1.0
    for r in range(rows):
        for c in range(cols):
            if avgs[r][c] > best_val:
                best_val = avgs[r][c]
                best_cell = (r, c)

    first_sum = sum(sum(r) for r in frame_grids[0])
    last_sum = sum(sum(r) for r in frame_grids[-1])
    if last_sum > first_sum + 1:
        trend = "INCREASING"
    elif last_sum < first_sum - 1:
        trend = "DECREASING"
    else:
        trend = "STABLE"

    return {
        "normalized_grid": normalized,
        "highest_density_cell": [best_cell[0], best_cell[1]],
        "density_trend": trend,
    }
