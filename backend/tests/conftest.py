import os
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

# Ensure required settings exist for test imports even if .env is absent
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-for-pytest-only")
os.environ.setdefault(
    "DATABASE_URL",
    "postgresql+psycopg2://postgres:postgres@localhost:5432/clar",
)
os.environ.setdefault("APP_ENV", "development")

from backend.main import app
from backend.db.base import Base
from backend.db.session import get_db
from backend.core.security import create_jwt
from backend.sandbox import balance as sandbox_balance
from backend.sandbox import ledger as sandbox_ledger


SQLALCHEMY_TEST_DATABASE_URL = "sqlite:///:memory:"

test_engine = create_engine(
    SQLALCHEMY_TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=test_engine,
)


@pytest.fixture(autouse=True)
def setup_test_db():
    Base.metadata.create_all(bind=test_engine)
    # Reset in-memory sandbox state between tests
    sandbox_balance._SANDBOX_BALANCES.clear()
    sandbox_ledger._SANDBOX_LEDGER.clear()
    yield
    Base.metadata.drop_all(bind=test_engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture()
def client():
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture()
def user_a_headers():
    token = create_jwt(
        {"sub": "11111111-1111-4111-8111-111111111111", "email": "usera@example.com"}
    )
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def user_b_headers():
    token = create_jwt(
        {"sub": "22222222-2222-4222-8222-222222222222", "email": "userb@example.com"}
    )
    return {"Authorization": f"Bearer {token}"}
