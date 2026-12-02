from typing import List
from config import CELL_HIGH_DENSITY_COUNT, RISK_CRITICAL_COUNT, RISK_WARNING_COUNT
from schemas.camera import RiskLevel


def classify_frame_risk(
    estimated_count: int,
    grid_counts: List[List[int]],
    warning_threshold: int = RISK_WARNING_COUNT,
    critical_threshold: int = RISK_CRITICAL_COUNT,
) -> RiskLevel:
    """Classify prototype crowd risk from estimated count and 3x3 grid concentration."""
    max_cell = max((cell for row in grid_counts for cell in row), default=0)

    if estimated_count >= critical_threshold or max_cell >= CELL_HIGH_DENSITY_COUNT * 2:
        return RiskLevel.CRITICAL
    if estimated_count >= warning_threshold or max_cell >= CELL_HIGH_DENSITY_COUNT:
        return RiskLevel.WARNING
    return RiskLevel.NORMAL


def aggregate_overall_risk(frame_risks: List[RiskLevel]) -> RiskLevel:
    if RiskLevel.CRITICAL in frame_risks:
        return RiskLevel.CRITICAL
    if RiskLevel.WARNING in frame_risks:
        return RiskLevel.WARNING
    return RiskLevel.NORMAL
