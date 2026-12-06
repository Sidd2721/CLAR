"""
E2E Test Backend Server Launcher.

Starts the FastAPI application on a dedicated test port with a disposable
test database — NEVER production Neon.

- Locally (when Docker/Postgres is unavailable): uses a disposable SQLite
  file database (`frontend/e2e/.e2e_test.db`) via `app.dependency_overrides[get_db]`.
- In CI (when E2E_USE_POSTGRES=1 and DATABASE_URL points to the CI Postgres
  service): uses the CI PostgreSQL database directly.
"""

import os
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

# Ensure test-safe defaults BEFORE importing backend.core.config / backend.main
os.environ.setdefault("APP_ENV", "development")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-for-e2e-only")
os.environ.setdefault("GOOGLE_CLIENT_ID", "dummy-e2e-client-id")

use_postgres = os.environ.get("E2E_USE_POSTGRES", "0") == "1"
if not use_postgres:
    # Provide a dummy Postgres URL for Settings validation (session.engine is lazy
    # and overridden below with SQLite).
    os.environ["DATABASE_URL"] = "postgresql+psycopg2://postgres:postgres@127.0.0.1:5432/clar_e2e_unused"

import uvicorn
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from backend.main import app
from backend.db.base import Base
from backend.db.session import get_db

if not use_postgres:
    sqlite_path = Path(__file__).resolve().parent / ".e2e_test.db"
    if sqlite_path.exists():
        sqlite_path.unlink()

    sqlite_url = f"sqlite:///{sqlite_path.as_posix()}"
    test_engine = create_engine(
        sqlite_url,
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=test_engine,
    )
    Base.metadata.create_all(bind=test_engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    print(f"[E2E Backend] Using disposable SQLite test DB: {sqlite_path}", flush=True)
else:
    print("[E2E Backend] Using CI PostgreSQL test DB via DATABASE_URL", flush=True)


if __name__ == "__main__":
    host = os.environ.get("E2E_BACKEND_HOST", "127.0.0.1")
    port = int(os.environ.get("E2E_BACKEND_PORT", "8001"))
    uvicorn.run(app, host=host, port=port, log_level="warning")
