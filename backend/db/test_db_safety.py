import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError

from backend.core.security import create_jwt
from backend.db.models import BenchmarkCache, DecisionLog, Goal, SandboxScenario, User
from backend.db.repository import (
    get_decision_by_id,
    get_goal_by_id,
    get_recent_decisions,
    get_sandbox_scenario_by_id,
    log_decision,
    upsert_decision_feedback,
)
from backend.db.session import SessionLocal, engine
from backend.main import app


@pytest.fixture
def two_users():
    db = SessionLocal()
    uid_a = uuid.uuid4()
    uid_b = uuid.uuid4()
    user_a = User(id=uid_a, email=f"user_a_{uid_a}@test.clar.local")
    user_b = User(id=uid_b, email=f"user_b_{uid_b}@test.clar.local")
    db.add_all([user_a, user_b])
    db.commit()
    try:
        yield uid_a, uid_b
    finally:
        # Clean up test users (cascades to all user-owned tables)
        db.query(User).filter(User.id.in_([uid_a, uid_b])).delete(
            synchronize_session=False
        )
        db.commit()
        db.close()


def test_healthz_reports_db_status():
    client = TestClient(app)
    resp = client.get("/healthz")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok", "database": "up"}

    with patch.object(engine, "connect", side_effect=RuntimeError("db down")):
        resp_down = client.get("/healthz")
        assert resp_down.status_code == 503
        assert resp_down.json() == {"status": "degraded", "database": "down"}


def test_restart_persistence_and_paise_storage(two_users):
    uid_a, _ = two_users
    token_a = create_jwt({"sub": str(uid_a), "user_id": str(uid_a)})

    client1 = TestClient(app)
    payload = {
        "amount": 2500.50,
        "category": "food",
        "persona": "aspirant",
        "daily_spend_count": 3,
        "monthly_micro_spend_total": 1200,
        "monthly_income": 30000,
        "hourly_income": 200,
        "goal_active": True,
    }
    sim_resp = client1.post(
        "/api/simulate",
        json=payload,
        headers={"Authorization": f"Bearer {token_a}"},
    )
    assert sim_resp.status_code == 200, sim_resp.text

    # Simulate backend restart by disposing the connection pool and opening a new client
    engine.dispose()
    client2 = TestClient(app)
    list_resp = client2.get(
        "/api/decisions/",
        headers={"Authorization": f"Bearer {token_a}"},
    )
    assert list_resp.status_code == 200, list_resp.text
    items = list_resp.json()
    assert len(items) == 1
    assert Decimal(str(items[0]["amount"])) == Decimal("2500.50")
    assert items[0]["category"] == "food"

    # Verify integer paise and JSON reasons directly in DB
    db = SessionLocal()
    try:
        row = db.query(DecisionLog).filter(DecisionLog.user_id == uid_a).one()
        assert isinstance(row.amount_paise, int)
        assert row.amount_paise == 250050
        assert isinstance(row.reasons, list)
    finally:
        db.close()


def test_two_user_isolation(two_users):
    uid_a, uid_b = two_users
    db = SessionLocal()
    try:
        dec_a = log_decision(
            db,
            user_id=uid_a,
            decision="WARN",
            reasons=["High spend"],
            amount=Decimal("1500.00"),
            category="shopping",
        )
        goal_a = Goal(
            user_id=uid_a,
            title="Emergency Fund",
            target_amount_paise=1000000,
            saved_amount_paise=250000,
            monthly_amount_paise=50000,
        )
        scen_a = SandboxScenario(
            user_id=uid_a,
            name="Test Scenario",
            amount_paise=50000,
            category="entertainment",
            decision="ALLOW",
            reasons=["Within budget"],
        )
        db.add_all([goal_a, scen_a])
        db.commit()
        db.refresh(goal_a)
        db.refresh(scen_a)

        # User B cannot see User A's records via repository
        assert get_recent_decisions(db, uid_b) == []
        assert get_decision_by_id(db, dec_a.id, uid_b) is None
        assert get_goal_by_id(db, goal_a.id, uid_b) is None
        assert get_sandbox_scenario_by_id(db, scen_a.id, uid_b) is None
        assert (
            upsert_decision_feedback(
                db,
                decision_id=dec_a.id,
                user_id=uid_b,
                outcome="purchased",
            )
            is None
        )

        # User A can access their own records
        assert get_decision_by_id(db, dec_a.id, uid_a) is not None
        assert get_goal_by_id(db, goal_a.id, uid_a) is not None
        assert get_sandbox_scenario_by_id(db, scen_a.id, uid_a) is not None
        fb = upsert_decision_feedback(
            db,
            decision_id=dec_a.id,
            user_id=uid_a,
            outcome="skipped",
            notes="Decided to save",
        )
        assert fb is not None
        assert fb.outcome == "skipped"
    finally:
        db.close()

    # API-level isolation check
    token_b = create_jwt({"sub": str(uid_b), "user_id": str(uid_b)})
    client = TestClient(app)
    resp_b = client.get(
        "/api/decisions/",
        headers={"Authorization": f"Bearer {token_b}"},
    )
    assert resp_b.status_code == 200
    assert resp_b.json() == []


def test_str_uuid_filter_and_constraints(two_users):
    uid_a, _ = two_users
    db = SessionLocal()
    try:
        dec = log_decision(
            db,
            user_id=str(uid_a),
            decision="ALLOW",
            reasons=["OK"],
            amount=Decimal("100.00"),
            category="food",
        )
        # Filtering with raw str UUID works (CoercedUUID)
        found = db.query(DecisionLog).filter(DecisionLog.user_id == str(uid_a)).all()
        assert len(found) == 1
        assert found[0].id == dec.id

        # Non-positive amounts rejected
        with pytest.raises(ValueError):
            log_decision(
                db,
                user_id=uid_a,
                decision="ALLOW",
                reasons=["Zero"],
                amount=Decimal("0"),
                category="food",
            )

        # Invalid feedback outcome rejected by DB CheckConstraint
        with pytest.raises(IntegrityError):
            upsert_decision_feedback(
                db,
                decision_id=dec.id,
                user_id=uid_a,
                outcome="invalid_outcome",
            )
        db.rollback()
    finally:
        db.close()


def test_benchmark_cache_unique_and_json():
    db = SessionLocal()
    now = datetime.now(timezone.utc)
    src = f"test_src_{uuid.uuid4()}"
    try:
        entry = BenchmarkCache(
            source=src,
            key="fd_1y",
            value={"value": 7.1, "unit": "percent", "source": src},
            fetched_at=now,
            expires_at=now + timedelta(hours=24),
        )
        db.add(entry)
        db.commit()

        dup = BenchmarkCache(
            source=src,
            key="fd_1y",
            value={"value": 7.2, "unit": "percent", "source": src},
            fetched_at=now,
            expires_at=now + timedelta(hours=24),
        )
        db.add(dup)
        with pytest.raises(IntegrityError):
            db.commit()
        db.rollback()
    finally:
        db.query(BenchmarkCache).filter(BenchmarkCache.source == src).delete(
            synchronize_session=False
        )
        db.commit()
        db.close()
