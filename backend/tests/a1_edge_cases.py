import csv
import io
import uuid

from backend.db.models import DecisionLog
from backend.routers.simulate import reset_guest_rate_limiter
from backend.tests.conftest import TestingSessionLocal


VALID_INTENT = {
    "amount": 500,
    "category": "food",
    "persona": "aspirant",
    "daily_spend_count": 1,
    "monthly_micro_spend_total": 500,
    "monthly_income": 40000,
    "hourly_income": 250,
    "goal_active": False,
}


def test_dashboard_summary_empty_user_returns_zeros(client, user_a_headers):
    res = client.get("/api/dashboard/summary", headers=user_a_headers)
    assert res.status_code == 200
    assert res.json() == {
        "ALLOW": 0,
        "WARN": 0,
        "REFLECT": 0,
        "decisions_checked": 0,
        "amount_evaluated_paise": 0,
        "outcomes": {
            "purchased": 0,
            "delayed": 0,
            "skipped": 0,
            "undecided": 0,
        },
    }


def test_feedback_nonexistent_and_invalid_uuid(client, user_a_headers):
    missing_id = str(uuid.uuid4())
    res_missing = client.post(
        f"/api/decisions/{missing_id}/feedback",
        json={"outcome": "purchased"},
        headers=user_a_headers,
    )
    assert res_missing.status_code == 404

    res_bad_uuid = client.post(
        "/api/decisions/not-a-uuid/feedback",
        json={"outcome": "purchased"},
        headers=user_a_headers,
    )
    assert res_bad_uuid.status_code == 422


def test_goals_inactive_creation_and_reactivation(client, user_a_headers):
    g1 = client.post(
        "/api/goals",
        json={"title": "Emergency Fund", "target_amount_paise": 5_000_000, "is_active": True},
        headers=user_a_headers,
    )
    assert g1.status_code == 201
    g1_id = g1.json()["id"]

    # Creating an inactive goal must NOT deactivate g1 or clear profile.active_goal_id
    g2 = client.post(
        "/api/goals",
        json={"title": "Vacation", "target_amount_paise": 2_000_000, "is_active": False},
        headers=user_a_headers,
    )
    assert g2.status_code == 201
    g2_id = g2.json()["id"]
    assert g2.json()["is_active"] is False

    prof = client.get("/api/profile", headers=user_a_headers).json()
    assert prof["active_goal_id"] == g1_id
    assert prof["goal_active"] is True

    # Reactivating g2 via PATCH must deactivate g1 and update profile.active_goal_id
    patch_g2 = client.patch(
        f"/api/goals/{g2_id}",
        json={"is_active": True},
        headers=user_a_headers,
    )
    assert patch_g2.status_code == 200
    assert patch_g2.json()["is_active"] is True

    goals = {g["id"]: g for g in client.get("/api/goals", headers=user_a_headers).json()}
    assert goals[g1_id]["is_active"] is False
    assert goals[g2_id]["is_active"] is True

    prof_after = client.get("/api/profile", headers=user_a_headers).json()
    assert prof_after["active_goal_id"] == g2_id
    assert prof_after["goal_active"] is True

    # Negative money rejected
    assert (
        client.patch(
            f"/api/goals/{g2_id}",
            json={"saved_amount_paise": -100},
            headers=user_a_headers,
        ).status_code
        == 422
    )


def test_decisions_boundary_params_and_empty_csv_export(client, user_a_headers):
    assert client.get("/api/decisions?limit=201", headers=user_a_headers).status_code == 422
    assert client.get("/api/decisions?limit=0", headers=user_a_headers).status_code == 422
    assert client.get("/api/decisions?offset=-1", headers=user_a_headers).status_code == 422

    # Empty CSV export still returns valid header row
    csv_res = client.get("/api/decisions/export?year=2020", headers=user_a_headers)
    assert csv_res.status_code == 200
    rows = list(csv.reader(io.StringIO(csv_res.text)))
    assert len(rows) == 1
    assert rows[0][0] == "id"


def test_guest_simulate_all_personas_identical_and_zero_db_writes(client):
    reset_guest_rate_limiter()
    payload = {
        **VALID_INTENT,
        "amount": 9000,
        "daily_spend_count": 6,
        "monthly_micro_spend_total": 4000,
        "goal_active": True,
    }
    responses = []
    for persona in ("aspirant", "family", "senior"):
        res = client.post("/api/simulate/guest", json={**payload, "persona": persona})
        assert res.status_code == 200
        responses.append(res.json())

    assert responses[0] == responses[1] == responses[2]
    assert responses[0]["decision"] == "REFLECT"

    db = TestingSessionLocal()
    try:
        assert db.query(DecisionLog).count() == 0
    finally:
        db.close()
    reset_guest_rate_limiter()


def test_fk_enforced_missing_user_returns_401_and_delete_cascade_succeeds(client, user_a_headers):
    from sqlalchemy import create_engine, event
    from sqlalchemy.orm import sessionmaker
    from sqlalchemy.pool import StaticPool
    from backend.db.base import Base
    from backend.db.models import User
    from backend.db.session import get_db
    from backend.main import app

    fk_engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(fk_engine, "connect")
    def _enable_fk(dbapi_conn, _):
        dbapi_conn.execute("PRAGMA foreign_keys=ON")

    Base.metadata.create_all(bind=fk_engine)
    FkSession = sessionmaker(autocommit=False, autoflush=False, bind=fk_engine)

    def override_fk_db():
        db = FkSession()
        try:
            yield db
        finally:
            db.close()

    prev_override = app.dependency_overrides.get(get_db)
    app.dependency_overrides[get_db] = override_fk_db
    try:
        # Missing user row must return 401, never 500 IntegrityError
        prof_missing = client.patch(
            "/api/profile",
            json={"persona": "family"},
            headers=user_a_headers,
        )
        assert prof_missing.status_code == 401

        goal_missing = client.post(
            "/api/goals",
            json={"title": "Emergency Fund", "target_amount_paise": 5_000_000},
            headers=user_a_headers,
        )
        assert goal_missing.status_code == 401

        # Seed User row, then verify full lifecycle + DELETE /api/me under FK enforcement
        db = FkSession()
        try:
            db.add(
                User(
                    id=uuid.UUID("11111111-1111-4111-8111-111111111111"),
                    email="usera@example.com",
                )
            )
            db.commit()
        finally:
            db.close()

        assert (
            client.patch(
                "/api/profile",
                json={"monthly_income_paise": 4_000_000, "persona": "family"},
                headers=user_a_headers,
            ).status_code
            == 200
        )
        g_res = client.post(
            "/api/goals",
            json={"title": "Emergency Fund", "target_amount_paise": 5_000_000, "is_active": True},
            headers=user_a_headers,
        )
        assert g_res.status_code == 201
        assert client.delete("/api/me", headers=user_a_headers).status_code == 200
    finally:
        if prev_override is not None:
            app.dependency_overrides[get_db] = prev_override
        else:
            app.dependency_overrides.pop(get_db, None)
        Base.metadata.drop_all(bind=fk_engine)
        fk_engine.dispose()
