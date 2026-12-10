from fastapi import FastAPI, Response
from fastapi.middleware.cors import CORSMiddleware

from config import CORS_ORIGINS
from routers.analytics import router as analytics_router
from routers.video import processor_service, router as video_router

app = FastAPI(
    title="JASETU Camera AI Crowd Intelligence API",
    description="Prototype recorded-video crowd analysis API for fixed CCTV and drone footage.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(video_router)
app.include_router(analytics_router)


@app.get("/api/health", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "service": "jasetu-camera-ai",
        "prototype_recorded_footage_only": True,
        "yolo_available": processor_service.detector.is_available(),
    }


@app.get("/api/ready", tags=["Health"])
def readiness_check(response: Response):
    readiness = processor_service.detector.get_readiness()
    if not readiness["ready"]:
        response.status_code = 503
    return readiness
