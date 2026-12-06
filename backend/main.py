from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from backend.db.session import engine

from backend.routers.auth import router as auth_router
from backend.routers.simulate import router as simulate_router
from backend.routers.sandbox import router as sandbox_router
from backend.routers.decisions import router as decisions_router
from backend.routers.insights import router as insights_router
from backend.routers.dashboard import router as dashboard_router
from backend.benchmarks.router import router as benchmarks_router


app = FastAPI(
    title="CLAR API",
    description="Pre-spend decision intelligence system",
    version="1.0.0",
    swagger_ui_parameters={"persistAuthorization": True},
)

# =========================================================
# ✅ CORS MUST COME FIRST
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


# =========================================================
# Routers
# =========================================================
app.include_router(insights_router, prefix="/api", tags=["Insights"])
app.include_router(auth_router, prefix="/api", tags=["Auth"])
app.include_router(simulate_router, prefix="/api", tags=["Simulation"])
app.include_router(sandbox_router, prefix="/api", tags=["Sandbox"])
app.include_router(decisions_router, prefix="/api", tags=["Decisions"])
app.include_router(dashboard_router, prefix="/api")
app.include_router(benchmarks_router, prefix="/api")
app.include_router(benchmarks_router)


# =========================================================
# Health check
# =========================================================
@app.get("/health", tags=["System"])
def health_check():
    return {"status": "ok"}


@app.get("/healthz", tags=["System"])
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
