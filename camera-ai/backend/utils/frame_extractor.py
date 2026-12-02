from dataclasses import dataclass
from pathlib import Path
from typing import List
import cv2
import numpy as np


@dataclass
class ExtractedFrame:
    frame_index: int
    timestamp_seconds: float
    image: np.ndarray
    width: int
    height: int


def extract_frames(
    video_path: Path,
    interval_seconds: float = 1.0,
    max_frames: int = 60,
) -> List[ExtractedFrame]:
    """Extract frames from a recorded video at a configurable time interval."""
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise ValueError(f"Unable to open video file: {video_path.name}")

    try:
        fps = cap.get(cv2.CAP_PROP_FPS)
        if not fps or fps <= 0:
            fps = 25.0

        step_frames = max(1, int(round(fps * max(0.1, interval_seconds))))
        frames: List[ExtractedFrame] = []
        current_frame_idx = 0

        while len(frames) < max_frames:
            ret, frame = cap.read()
            if not ret:
                break

            if current_frame_idx % step_frames == 0:
                height, width = frame.shape[:2]
                timestamp_sec = round(current_frame_idx / fps, 2)
                frames.append(
                    ExtractedFrame(
                        frame_index=current_frame_idx,
                        timestamp_seconds=timestamp_sec,
                        image=frame,
                        width=width,
                        height=height,
                    )
                )

            current_frame_idx += 1

        if not frames:
            raise ValueError(f"No readable frames found in video: {video_path.name}")

        return frames
    finally:
        cap.release()
