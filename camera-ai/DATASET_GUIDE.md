# JASETU Camera AI – Dataset Guide

Large video datasets are **not** committed to Git. Place downloaded sample clips into:
- `camera-ai/datasets/cctv/` for fixed CCTV footage
- `camera-ai/datasets/drone/` for drone aerial footage

All reference datasets are catalogued in `camera-ai/datasets/metadata/dataset_metadata.csv`:

1. **PPS-D** (`CCTV`): Check the official GitHub repository for release links and academic licence terms.
2. **MICC People Counting Dataset** (`CCTV`): Download from the University of Florence MICC dataset portal under their academic licence.
3. **MovingDroneCrowd / MovingDroneCrowd++** (`DRONE`): Download from the official VisDrone/MovingDroneCrowd repository.
4. **DLR Aerial Crowd Dataset** (`DRONE`): Download from the DLR Earth Observation Center under the DLR research licence.

## Usage in Prototype
Once you have a sample `.mp4`, `.avi`, or `.mov` clip locally, upload it through the **Camera Intelligence** section in the JASETU Admin Command Center or via `POST /api/camera/upload`.
