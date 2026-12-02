from collections import Counter
from typing import Dict, List, Optional
from config import (
    ALERT_COOLDOWN_SECONDS,
    ALERT_PERSISTENCE_FRAMES,
    OPPOSITE_FLOW_CRITICAL_PERCENT,
    OPPOSITE_FLOW_WARNING_PERCENT,
    STATIONARY_WARNING_PERCENT,
)

OPPOSITE_DIRECTION_MAP = {
    "NORTH": "SOUTH",
    "SOUTH": "NORTH",
    "EAST": "WEST",
    "WEST": "EAST",
    "NORTH_EAST": "SOUTH_WEST",
    "SOUTH_WEST": "NORTH_EAST",
    "NORTH_WEST": "SOUTH_EAST",
    "SOUTH_EAST": "NORTH_WEST",
}


def analyze_frame_flow(directions: List[str], speeds: List[float]) -> Dict:
    total = len(directions)
    counts = dict(Counter(directions))
    if total == 0:
        return {
            "direction_counts": {},
            "dominant_direction": "UNKNOWN",
            "opposite_flow_percent": 0.0,
            "stationary_percent": 0.0,
            "avg_pixel_speed": 0.0,
        }

    moving_dirs = [d for d in directions if d not in ("STATIONARY", "UNKNOWN")]
    dominant = Counter(moving_dirs).most_common(1)[0][0] if moving_dirs else "STATIONARY"

    opp_dir = OPPOSITE_DIRECTION_MAP.get(dominant)
    opp_count = counts.get(opp_dir, 0) if opp_dir else 0
    opposite_pct = round((opp_count / total) * 100.0, 1)
    stationary_pct = round((counts.get("STATIONARY", 0) / total) * 100.0, 1)
    avg_speed = round(sum(speeds) / len(speeds), 2) if speeds else 0.0

    return {
        "direction_counts": counts,
        "dominant_direction": dominant,
        "opposite_flow_percent": opposite_pct,
        "stationary_percent": stationary_pct,
        "avg_pixel_speed": avg_speed,
    }


def generate_flow_alerts(
    frame_flows: List[Dict],
    frame_timestamps: List[float],
    frame_risks: List[str],
    zone: str,
    camera_label: str,
    persistence_frames: int = ALERT_PERSISTENCE_FRAMES,
    cooldown_seconds: float = ALERT_COOLDOWN_SECONDS,
) -> List[Dict]:
    """Generate explainable alerts with persistence and cooldown deduplication."""
    alerts: List[Dict] = []
    last_fired: Dict[str, float] = {}
    streaks: Dict[str, int] = {"OPPOSITE": 0, "STATIONARY": 0, "CONGESTION": 0}
    prev_dominant: Optional[str] = None

    for idx, flow in enumerate(frame_flows):
        ts = frame_timestamps[idx]
        dom = flow["dominant_direction"]
        opp_pct = flow["opposite_flow_percent"]
        stat_pct = flow["stationary_percent"]
        risk = frame_risks[idx]

        # 1. Opposite-flow persistence
        streaks["OPPOSITE"] = streaks["OPPOSITE"] + 1 if opp_pct >= OPPOSITE_FLOW_WARNING_PERCENT else 0
        if streaks["OPPOSITE"] >= persistence_frames:
            if ts - last_fired.get("OPPOSITE_FLOW_WARNING", -999.0) >= cooldown_seconds:
                sev = "CRITICAL" if opp_pct >= OPPOSITE_FLOW_CRITICAL_PERCENT else "WARNING"
                alerts.append({
                    "alert_type": "OPPOSITE_FLOW_WARNING",
                    "severity": sev,
                    "zone": zone,
                    "camera_label": camera_label,
                    "timestamp_seconds": ts,
                    "measured_values": {"opposite_flow_percent": opp_pct, "dominant_direction": dom},
                    "reason": f"{opp_pct}% of tracked people moving opposite to dominant {dom} flow for {streaks['OPPOSITE']} consecutive samples.",
                    "recommended_action": "Dispatch marshals to separate counter-flowing crowd streams.",
                })
                last_fired["OPPOSITE_FLOW_WARNING"] = ts

        # 2. Sudden flow reversal
        if prev_dominant and prev_dominant in OPPOSITE_DIRECTION_MAP and dom == OPPOSITE_DIRECTION_MAP[prev_dominant]:
            if ts - last_fired.get("SUDDEN_FLOW_REVERSAL", -999.0) >= cooldown_seconds:
                alerts.append({
                    "alert_type": "SUDDEN_FLOW_REVERSAL",
                    "severity": "WARNING",
                    "zone": zone,
                    "camera_label": camera_label,
                    "timestamp_seconds": ts,
                    "measured_values": {"previous_direction": prev_dominant, "new_direction": dom},
                    "reason": f"Dominant crowd flow reversed from {prev_dominant} to {dom}.",
                    "recommended_action": "Inspect exit/entry gates for sudden bottleneck or panic reversal.",
                })
                last_fired["SUDDEN_FLOW_REVERSAL"] = ts
        if dom not in ("STATIONARY", "UNKNOWN"):
            prev_dominant = dom

        # 3. High stationary concentration
        streaks["STATIONARY"] = streaks["STATIONARY"] + 1 if stat_pct >= STATIONARY_WARNING_PERCENT else 0
        if streaks["STATIONARY"] >= persistence_frames:
            if ts - last_fired.get("HIGH_STATIONARY_CONCENTRATION", -999.0) >= cooldown_seconds:
                alerts.append({
                    "alert_type": "HIGH_STATIONARY_CONCENTRATION",
                    "severity": "WARNING",
                    "zone": zone,
                    "camera_label": camera_label,
                    "timestamp_seconds": ts,
                    "measured_values": {"stationary_percent": stat_pct},
                    "reason": f"{stat_pct}% of tracked people stationary for {streaks['STATIONARY']} consecutive samples.",
                    "recommended_action": "Check for queue blockage or stalled crowd movement.",
                })
                last_fired["HIGH_STATIONARY_CONCENTRATION"] = ts

        # 4. Persistent congestion
        streaks["CONGESTION"] = streaks["CONGESTION"] + 1 if risk in ("WARNING", "CRITICAL") else 0
        if streaks["CONGESTION"] >= persistence_frames:
            if ts - last_fired.get("PERSISTENT_CONGESTION", -999.0) >= cooldown_seconds:
                alerts.append({
                    "alert_type": "PERSISTENT_CONGESTION",
                    "severity": risk,
                    "zone": zone,
                    "camera_label": camera_label,
                    "timestamp_seconds": ts,
                    "measured_values": {"risk_level": risk, "consecutive_samples": streaks["CONGESTION"]},
                    "reason": f"Congestion risk remained {risk} for {streaks['CONGESTION']} consecutive samples.",
                    "recommended_action": "Consider opening overflow lane or creating an incident.",
                })
                last_fired["PERSISTENT_CONGESTION"] = ts

    return alerts
