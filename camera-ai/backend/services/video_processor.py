from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, Optional
import uuid

from config import (
    CALIBRATION_NOTE,
    DEFAULT_CONFIDENCE_THRESHOLD,
    DEFAULT_FRAME_INTERVAL_SECONDS,
    MAX_FRAMES_PER_VIDEO,
    TEMP_UPLOAD_DIR,
)
from schemas.analytics import (
    AggregatedAnalyticsResponse,
    CameraTypeBreakdown,
    FrameAnalysis,
    FrameFlowMetrics,
    MovementAlert,
    MovementIntelligenceSummary,
    TrackedPersonFrame,
    VideoAnalysisResult,
    ZoneRiskSummary,
)
from schemas.camera import (
    CameraType,
    ProcessingStatus,
    RiskLevel,
    VideoStatusResponse,
    VideoUploadResponse,
    ZoneName,
)
from services.crowd_analyzer import (
    average_grid_density,
    compute_3x3_grid_counts,
    estimate_crowd_movement,
)
from services.flow_analyzer import analyze_frame_flow, generate_flow_alerts
from services.heatmap_generator import summarize_density_heatmap
from services.movement_analyzer import compute_track_kinematics
from services.person_detector import PersonDetector
from services.person_tracker import PersonTracker
from services.risk_analyzer import aggregate_overall_risk, classify_frame_risk
from utils.frame_extractor import extract_frames


class VideoProcessorService:
    """Manages uploaded recorded videos, analysis state, and aggregated analytics."""

    def __init__(self, detector: Optional[PersonDetector] = None):
        self.detector = detector or PersonDetector()
        self._records: Dict[str, dict] = {}
        self._results: Dict[str, VideoAnalysisResult] = {}

    def register_upload(
        self,
        filename: str,
        content: bytes,
        camera_type: CameraType,
        zone: ZoneName,
        camera_label: Optional[str] = None,
    ) -> VideoUploadResponse:
        video_id = str(uuid.uuid4())
        suffix = Path(filename).suffix.lower()
        temp_path = TEMP_UPLOAD_DIR / f"{video_id}{suffix}"
        temp_path.write_bytes(content)

        now_iso = datetime.now(timezone.utc).isoformat()
        label = (camera_label or "").strip() or f"{camera_type.value} - {zone.value}"

        self._records[video_id] = {
            "video_id": video_id,
            "filename": filename,
            "temp_path": temp_path,
            "camera_type": camera_type,
            "zone": zone,
            "camera_label": label,
            "status": ProcessingStatus.UPLOADED,
            "progress_percent": 0,
            "error_message": None,
            "file_size_bytes": len(content),
            "uploaded_at": now_iso,
        }

        return VideoUploadResponse(
            video_id=video_id,
            filename=filename,
            camera_type=camera_type,
            zone=zone,
            camera_label=label,
            status=ProcessingStatus.UPLOADED,
            file_size_bytes=len(content),
            uploaded_at=now_iso,
        )

    def get_status(self, video_id: str) -> VideoStatusResponse:
        rec = self._records.get(video_id)
        if not rec:
            raise KeyError(f"Video ID not found: {video_id}")
        return VideoStatusResponse(
            video_id=video_id,
            status=rec["status"],
            progress_percent=rec["progress_percent"],
            error_message=rec["error_message"],
        )

    def get_results(self, video_id: str) -> VideoAnalysisResult:
        if video_id not in self._records:
            raise KeyError(f"Video ID not found: {video_id}")
        result = self._results.get(video_id)
        if not result:
            raise ValueError(f"Analysis results not ready for video ID: {video_id}")
        return result

    def analyze_video(
        self,
        video_id: str,
        frame_interval_seconds: float = DEFAULT_FRAME_INTERVAL_SECONDS,
        confidence_threshold: float = DEFAULT_CONFIDENCE_THRESHOLD,
    ) -> VideoAnalysisResult:
        rec = self._records.get(video_id)
        if not rec:
            raise KeyError(f"Video ID not found: {video_id}")

        rec["status"] = ProcessingStatus.PROCESSING
        rec["progress_percent"] = 10
        rec["error_message"] = None
        temp_path: Path = rec["temp_path"]

        try:
            frames = extract_frames(
                temp_path,
                interval_seconds=frame_interval_seconds,
                max_frames=MAX_FRAMES_PER_VIDEO,
            )

            frame_analyses: list[FrameAnalysis] = []
            frame_detections_list = []
            frame_grids = []
            frame_risks = []
            frame_flows = []
            frame_timestamps = []
            tracker = PersonTracker()
            unique_track_ids = set()

            total = len(frames)
            for idx, frame in enumerate(frames):
                detections = self.detector.detect_people(
                    frame.image,
                    confidence_threshold=confidence_threshold,
                )
                grid_counts = compute_3x3_grid_counts(detections, frame.width, frame.height)
                risk = classify_frame_risk(len(detections), grid_counts)

                tracked = tracker.update(detections, frame.frame_index, frame.timestamp_seconds)
                tracked_people: list[TrackedPersonFrame] = []
                frame_dirs: list[str] = []
                frame_speeds: list[float] = []

                for tid, state in tracked:
                    unique_track_ids.add(tid)
                    curr_pt = state.history[-1]
                    prev_center, disp, speed, direction = compute_track_kinematics(state)
                    frame_dirs.append(direction)
                    if direction not in ("STATIONARY", "UNKNOWN"):
                        frame_speeds.append(speed)
                    tracked_people.append(
                        TrackedPersonFrame(
                            track_id=tid,
                            bbox=curr_pt.bbox,
                            center=[curr_pt.cx, curr_pt.cy],
                            prev_center=list(prev_center) if prev_center else None,
                            displacement_px=disp,
                            speed_px_per_sec=speed,
                            direction=direction,
                        )
                    )

                flow_dict = analyze_frame_flow(frame_dirs, frame_speeds)
                frame_flows.append(flow_dict)
                frame_timestamps.append(frame.timestamp_seconds)

                frame_detections_list.append(detections)
                frame_grids.append(grid_counts)
                frame_risks.append(risk)

                frame_analyses.append(
                    FrameAnalysis(
                        frame_index=frame.frame_index,
                        timestamp_seconds=frame.timestamp_seconds,
                        frame_width=frame.width,
                        frame_height=frame.height,
                        estimated_count=len(detections),
                        risk_level=risk,
                        grid_counts=grid_counts,
                        detections=detections,
                        tracked_people=tracked_people,
                        flow_metrics=FrameFlowMetrics(**flow_dict),
                    )
                )
                rec["progress_percent"] = min(95, 10 + int(((idx + 1) / total) * 85))

            counts = [f.estimated_count for f in frame_analyses]
            overall_risk = aggregate_overall_risk(frame_risks)
            alerts_raw = generate_flow_alerts(
                frame_flows=frame_flows,
                frame_timestamps=frame_timestamps,
                frame_risks=[r.value for r in frame_risks],
                zone=rec["zone"].value,
                camera_label=rec["camera_label"],
            )
            agg_dirs = {}
            for fl in frame_flows:
                for d, c in fl["direction_counts"].items():
                    agg_dirs[d] = agg_dirs.get(d, 0) + c
            dom_overall = max(
                ((d, c) for d, c in agg_dirs.items() if d not in ("STATIONARY", "UNKNOWN")),
                key=lambda x: x[1],
                default=("STATIONARY" if agg_dirs else "UNKNOWN", 0),
            )[0]
            avg_opp = round(
                sum(fl["opposite_flow_percent"] for fl in frame_flows) / len(frame_flows), 1
            ) if frame_flows else 0.0
            avg_stat = round(
                sum(fl["stationary_percent"] for fl in frame_flows) / len(frame_flows), 1
            ) if frame_flows else 0.0
            avg_spd = round(
                sum(fl["avg_pixel_speed"] for fl in frame_flows) / len(frame_flows), 2
            ) if frame_flows else 0.0

            result = VideoAnalysisResult(
                video_id=video_id,
                filename=rec["filename"],
                camera_type=rec["camera_type"],
                zone=rec["zone"],
                camera_label=rec["camera_label"],
                status=ProcessingStatus.COMPLETED,
                is_prototype_recorded_footage=True,
                estimated_avg_count=round(sum(counts) / len(counts), 2),
                estimated_max_count=max(counts),
                estimated_min_count=min(counts),
                overall_risk=overall_risk,
                movement_summary=estimate_crowd_movement(frame_detections_list),
                zone_density_grid=average_grid_density(frame_grids),
                frames=frame_analyses,
                calibration_note=CALIBRATION_NOTE,
                processed_at=datetime.now(timezone.utc).isoformat(),
                movement_intelligence=MovementIntelligenceSummary(
                    total_unique_tracks=len(unique_track_ids),
                    dominant_direction=dom_overall,
                    opposite_flow_percent=avg_opp,
                    stationary_percent=avg_stat,
                    avg_pixel_speed=avg_spd,
                    direction_distribution=agg_dirs,
                    risk_reason=f"Overall risk {overall_risk.value} based on max count {max(counts)}, dominant flow {dom_overall}, opposite-flow {avg_opp}%.",
                ),
                alerts=[MovementAlert(**a) for a in alerts_raw],
                heatmap_summary=summarize_density_heatmap(frame_grids),
            )

            self._results[video_id] = result
            rec["status"] = ProcessingStatus.COMPLETED
            rec["progress_percent"] = 100
            return result
        except Exception as exc:
            rec["status"] = ProcessingStatus.ERROR
            rec["error_message"] = str(exc)
            raise
        finally:
            if temp_path.exists():
                try:
                    temp_path.unlink()
                except OSError:
                    pass

    def _summarize_camera_type(self, camera_type: CameraType) -> CameraTypeBreakdown:
        matching = [r for r in self._results.values() if r.camera_type == camera_type]
        if not matching:
            return CameraTypeBreakdown(
                total_videos=0,
                avg_estimated_count=0.0,
                max_estimated_count=0,
                critical_count=0,
            )
        return CameraTypeBreakdown(
            total_videos=len(matching),
            avg_estimated_count=round(
                sum(r.estimated_avg_count for r in matching) / len(matching), 2
            ),
            max_estimated_count=max(r.estimated_max_count for r in matching),
            critical_count=sum(1 for r in matching if r.overall_risk == RiskLevel.CRITICAL),
        )

    def get_aggregated_analytics(self) -> AggregatedAnalyticsResponse:
        zone_summaries = []
        for zone in ZoneName:
            zone_results = [r for r in self._results.values() if r.zone == zone]
            if not zone_results:
                zone_summaries.append(
                    ZoneRiskSummary(
                        zone=zone.value,
                        videos_processed=0,
                        avg_estimated_count=0.0,
                        highest_risk=RiskLevel.NORMAL,
                    )
                )
            else:
                highest = aggregate_overall_risk([r.overall_risk for r in zone_results])
                zone_summaries.append(
                    ZoneRiskSummary(
                        zone=zone.value,
                        videos_processed=len(zone_results),
                        avg_estimated_count=round(
                            sum(r.estimated_avg_count for r in zone_results) / len(zone_results), 2
                        ),
                        highest_risk=highest,
                    )
                )

        return AggregatedAnalyticsResponse(
            total_videos=len(self._records),
            processed_videos=len(self._results),
            error_videos=sum(
                1 for r in self._records.values() if r["status"] == ProcessingStatus.ERROR
            ),
            cctv_summary=self._summarize_camera_type(CameraType.CCTV),
            drone_summary=self._summarize_camera_type(CameraType.DRONE),
            zone_summaries=zone_summaries,
            calibration_note=CALIBRATION_NOTE,
        )
