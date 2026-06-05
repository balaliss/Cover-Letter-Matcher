"""API routers."""

from app.routers.config import router as config_router
from app.routers.cover_letters import router as cover_letters_router
from app.routers.health import router as health_router
from app.routers.jobs import router as jobs_router

__all__ = [
    "cover_letters_router",
    "jobs_router",
    "config_router",
    "health_router",
]
