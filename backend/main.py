from __future__ import annotations

from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from sqlalchemy import text

from backend.db.session import engine, init_db
from backend.routers.auth import router as auth_router
from backend.routers.benchmarks import router as benchmarks_router
from backend.routers.dashboard import router as dashboard_router
from backend.routers.decisions import router as decisions_router
from backend.routers.goals import router as goals_router
from backend.routers.insights import router as insights_router
from backend.routers.profile import router as profile_router
from backend.routers.sandbox import router as sandbox_router
from backend.routers.simulate import router as simulate_router
from backend.schemas.api import HealthResponse

app = FastAPI(
    title="CLAR API",
    description="Pre-spend decision intelligence system",
    version="1.0.0",
    swagger_ui_parameters={"persistAuthorization": True},
)

# =========================================================
# CORS MUST COME FIRST
# =========================================================
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "https://clar-frontend.onrender.com",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def _startup() -> None:
    try:
        init_db()
    except Exception:
        pass


# =========================================================
# Routers (33 paths / 37 operations)
# =========================================================
app.include_router(auth_router, prefix="/api")
app.include_router(simulate_router, prefix="/api")
app.include_router(decisions_router, prefix="/api")
app.include_router(dashboard_router, prefix="/api")
app.include_router(insights_router, prefix="/api")
app.include_router(goals_router, prefix="/api")
app.include_router(profile_router, prefix="/api")
app.include_router(sandbox_router, prefix="/api")
app.include_router(benchmarks_router, prefix="/api")


# =========================================================
# Health & Root UI
# =========================================================
@app.get("/api/health", response_model=HealthResponse, tags=["System"])
def api_health():
    return HealthResponse(status="ok", engine_version="1.0.0")


@app.get("/", include_in_schema=False)
def serve_frontend():
    index_path = Path(__file__).resolve().parent.parent / "frontend" / "index.html"
    if index_path.is_file():
        return FileResponse(index_path)
    return JSONResponse({"status": "ok", "app": "CLAR"})


@app.get("/health", include_in_schema=False)
def health_check():
    return {"status": "ok"}


@app.get("/healthz", include_in_schema=False)
def healthz():
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return {"status": "ok", "database": "up"}
    except Exception:
        return JSONResponse(
            status_code=503,
            content={"status": "degraded", "database": "down"},
        )
