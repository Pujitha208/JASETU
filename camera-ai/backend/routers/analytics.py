from fastapi import APIRouter
from routers.video import processor_service
from schemas.analytics import AggregatedAnalyticsResponse

router = APIRouter(prefix="/api/camera", tags=["Camera Analytics"])


@router.get("/analytics", response_model=AggregatedAnalyticsResponse)
def get_camera_analytics():
    return processor_service.get_aggregated_analytics()
