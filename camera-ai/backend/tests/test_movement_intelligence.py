import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from schemas.camera import BoundingBox  # noqa: E402
from services.flow_analyzer import analyze_frame_flow, generate_flow_alerts  # noqa: E402
from services.heatmap_generator import compute_grid_counts, summarize_density_heatmap  # noqa: E402
from services.movement_analyzer import classify_direction, compute_track_kinematics  # noqa: E402
from services.person_tracker import PersonTracker  # noqa: E402


def test_tracker_stable_ids_and_temporary_loss():
    tracker = PersonTracker(iou_threshold=0.3, max_age_frames=2)
    b1 = [BoundingBox(x1=10, y1=10, x2=50, y2=90, confidence=0.9)]
    t1 = tracker.update(b1, frame_index=0, timestamp_seconds=0.0)
    assert len(t1) == 1
    tid = t1[0][0]

    # Temporary loss (1 frame)
    t_empty = tracker.update([], frame_index=1, timestamp_seconds=1.0)
    assert t_empty == []

    # Reappears with high IoU
    b2 = [BoundingBox(x1=12, y1=12, x2=52, y2=92, confidence=0.9)]
    t2 = tracker.update(b2, frame_index=2, timestamp_seconds=2.0)
    assert t2[0][0] == tid


def test_direction_and_speed_kinematics():
    tracker = PersonTracker()
    tracker.update([BoundingBox(x1=0, y1=0, x2=50, y2=80, confidence=0.9)], 0, 0.0)
    res = tracker.update([BoundingBox(x1=20, y1=0, x2=70, y2=80, confidence=0.9)], 1, 1.0)
    _, disp, speed, direction = compute_track_kinematics(res[0][1])
    assert disp == 20.0
    assert speed == 20.0
    assert direction == "EAST"
    assert classify_direction(0, 0, 2.0, 0.9) == "STATIONARY"
    assert classify_direction(10, 0, 20.0, 0.1) == "UNKNOWN"


def test_flow_alerts_persistence_and_cooldown():
    flows = [
        analyze_frame_flow(["EAST", "EAST", "WEST", "WEST"], [20.0, 20.0, 20.0, 20.0]),
        analyze_frame_flow(["EAST", "EAST", "WEST", "WEST"], [20.0, 20.0, 20.0, 20.0]),
        analyze_frame_flow(["EAST", "EAST", "WEST", "WEST"], [20.0, 20.0, 20.0, 20.0]),
    ]
    alerts = generate_flow_alerts(
        frame_flows=flows,
        frame_timestamps=[0.0, 1.0, 2.0],
        frame_risks=["NORMAL", "NORMAL", "NORMAL"],
        zone="Zone A",
        camera_label="Gate 1",
        persistence_frames=2,
        cooldown_seconds=15.0,
    )
    opp_alerts = [a for a in alerts if a["alert_type"] == "OPPOSITE_FLOW_WARNING"]
    assert len(opp_alerts) == 1  # cooldown prevents duplicate at t=2.0


def test_heatmap_5x5_and_trend():
    g1 = compute_grid_counts([BoundingBox(x1=10, y1=10, x2=20, y2=20, confidence=0.9)], 100, 100, grid_size=5)
    g2 = compute_grid_counts(
        [
            BoundingBox(x1=10, y1=10, x2=20, y2=20, confidence=0.9),
            BoundingBox(x1=12, y1=12, x2=22, y2=22, confidence=0.9),
            BoundingBox(x1=14, y1=14, x2=24, y2=24, confidence=0.9),
        ],
        100,
        100,
        grid_size=5,
    )
    summary = summarize_density_heatmap([g1, g2])
    assert len(summary["normalized_grid"]) == 5
    assert summary["highest_density_cell"] == [0, 0]
    assert summary["density_trend"] == "INCREASING"
