from datetime import datetime
import pytest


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


def test_health_endpoint(client):
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_categories_endpoint_matches_canonical_list(client):
    res = client.get("/api/categories")
    assert res.status_code == 200
    assert res.json() == [
        "food",
        "shopping",
        "travel",
        "entertainment",
        "utilities",
        "other",
        "transport",
        "health",
    ]


def test_auth_me(client, user_a_headers):
    me_res = client.get("/api/auth/me", headers=user_a_headers)
    assert me_res.status_code == 200
    assert me_res.json()["user_id"] == "11111111-1111-4111-8111-111111111111"
    assert me_res.json()["email"] == "usera@example.com"


def test_auth_login_dev_token(client, user_a_headers):
    token = user_a_headers["Authorization"].split(" ")[1]
    login_res = client.post("/api/auth/login", json={"token": token})
    assert login_res.status_code == 200
    assert login_res.json()["access_token"] == token


def test_protected_endpoints_require_auth(client):
    assert client.post("/api/simulate", json=VALID_INTENT).status_code in (401, 403)
    assert client.get("/api/decisions").status_code in (401, 403)
    assert client.get("/api/dashboard/summary").status_code in (401, 403)
    assert client.get("/api/insights/monthly?year=2026&month=1").status_code in (401, 403)
    assert client.post("/api/sandbox/simulate", json=VALID_INTENT).status_code in (401, 403)
    assert client.get("/api/sandbox/ledger").status_code in (401, 403)


def test_simulate_rejects_negative_and_zero_amounts_with_422(client, user_a_headers):
    for bad_amount in (-100, -0.01, 0):
        payload = {**VALID_INTENT, "amount": bad_amount}
        res = client.post("/api/simulate", json=payload, headers=user_a_headers)
        assert res.status_code == 422


def test_simulate_rejects_invalid_category_and_extra_fields_with_422(client, user_a_headers):
    bad_cat = {**VALID_INTENT, "category": "crypto"}
    assert client.post("/api/simulate", json=bad_cat, headers=user_a_headers).status_code == 422

    extra_field = {**VALID_INTENT, "unexpected": "value"}
    assert client.post("/api/simulate", json=extra_field, headers=user_a_headers).status_code == 422


def test_simulate_accepts_family_persona(client, user_a_headers):
    payload = {**VALID_INTENT, "persona": "family"}
    res = client.post("/api/simulate", json=payload, headers=user_a_headers)
    assert res.status_code == 200
    body = res.json()
    assert body["decision"] == "ALLOW"
    assert isinstance(body["reasons"], list)


def test_user_a_vs_user_b_isolation(client, user_a_headers, user_b_headers):
    # User A creates an ALLOW decision and a REFLECT decision
    res_a1 = client.post("/api/simulate", json=VALID_INTENT, headers=user_a_headers)
    assert res_a1.status_code == 200
    assert res_a1.json()["decision"] == "ALLOW"

    reflect_intent = {
        **VALID_INTENT,
        "amount": 9000,
        "daily_spend_count": 6,
        "monthly_micro_spend_total": 4000,
        "goal_active": True,
    }
    res_a2 = client.post("/api/simulate", json=reflect_intent, headers=user_a_headers)
    assert res_a2.status_code == 200
    assert res_a2.json()["decision"] == "REFLECT"

    # User B creates one WARN decision
    warn_intent = {**VALID_INTENT, "daily_spend_count": 5}
    res_b1 = client.post("/api/simulate", json=warn_intent, headers=user_b_headers)
    assert res_b1.status_code == 200
    assert res_b1.json()["decision"] == "WARN"

    # Decisions list isolation
    list_a = client.get("/api/decisions", headers=user_a_headers).json()
    list_b = client.get("/api/decisions", headers=user_b_headers).json()
    assert len(list_a) == 2
    assert len(list_b) == 1
    assert list_b[0]["decision"] == "WARN"

    # Dashboard summary isolation
    summary_a = client.get("/api/dashboard/summary", headers=user_a_headers).json()
    summary_b = client.get("/api/dashboard/summary", headers=user_b_headers).json()
    assert summary_a["ALLOW"] == 1
    assert summary_a["WARN"] == 0
    assert summary_a["REFLECT"] == 1
    assert summary_a["decisions_checked"] == 2
    assert summary_a["amount_evaluated_paise"] == 950000
    assert summary_b["ALLOW"] == 0
    assert summary_b["WARN"] == 1
    assert summary_b["REFLECT"] == 0
    assert summary_b["decisions_checked"] == 1
    assert summary_b["amount_evaluated_paise"] == 50000

    # Monthly insights isolation
    now = datetime.utcnow()
    insights_a = client.get(
        f"/api/insights/monthly?year={now.year}&month={now.month}",
        headers=user_a_headers,
    ).json()
    insights_b = client.get(
        f"/api/insights/monthly?year={now.year}&month={now.month}",
        headers=user_b_headers,
    ).json()
    assert insights_a["total"] == 2
    assert insights_a["allow"] == 1
    assert insights_a["reflect"] == 1
    assert insights_b["total"] == 1
    assert insights_b["warn"] == 1


def test_repository_user_a_vs_user_b_isolation():
    from backend.db.repository import get_recent_decisions, log_decision
    from backend.tests.conftest import TestingSessionLocal

    user_a = "11111111-1111-4111-8111-111111111111"
    user_b = "22222222-2222-4222-8222-222222222222"
    db = TestingSessionLocal()
    try:
        log_decision(
            db,
            user_id=user_a,
            decision="ALLOW",
            reasons=[],
            category="food",
            amount=500,
        )
        log_decision(
            db,
            user_id=user_b,
            decision="WARN",
            reasons=["High frequency spending detected in a short time window."],
            category="shopping",
            amount=2500,
        )
        a_rows = get_recent_decisions(db, user_a)
        b_rows = get_recent_decisions(db, user_b)
        assert len(a_rows) == 1
        assert a_rows[0].decision == "ALLOW"
        assert len(b_rows) == 1
        assert b_rows[0].decision == "WARN"
    finally:
        db.close()


def test_sandbox_simulate_and_ledger_isolation(client, user_a_headers, user_b_headers):
    res_a = client.post("/api/sandbox/simulate", json=VALID_INTENT, headers=user_a_headers)
    assert res_a.status_code == 200
    body_a = res_a.json()
    assert body_a["decision"] == "ALLOW"
    assert "remaining_balance" in body_a

    ledger_a = client.get("/api/sandbox/ledger", headers=user_a_headers).json()
    ledger_b = client.get("/api/sandbox/ledger", headers=user_b_headers).json()
    assert len(ledger_a) == 1
    assert len(ledger_b) == 0


def test_benchmarks_endpoints(client):
    res = client.get("/api/benchmarks?amount=2000&income=200")
    assert res.status_code == 200
    benchmarks = res.json()["benchmarks"]
    assert "fd" in benchmarks
    assert "gold" in benchmarks
    assert "time" in benchmarks

    tc = client.post("/api/benchmarks/time-cost?amount=2000&hourly_income=200")
    assert tc.status_code == 200
    assert float(tc.json()["hours"]) == 10.0

    bad_tc = client.post("/api/benchmarks/time-cost?amount=-10&hourly_income=200")
    assert bad_tc.status_code == 422


def test_google_oauth_creates_user_and_allows_simulate(client, monkeypatch):
    def fake_verify(token: str) -> dict:
        if token == "valid-google-id-token":
            return {
                "sub": "google-oauth-sub-12345",
                "user_id": "google-oauth-sub-12345",
                "email": "oauthuser@example.com",
                "name": "OAuth User",
            }
        raise ValueError("Invalid Google token")

    monkeypatch.setattr("backend.routers.auth.verify_google_token", fake_verify)

    bad_res = client.post("/api/auth/google", json={"token": "bad-token"})
    assert bad_res.status_code == 401

    good_res = client.post("/api/auth/google", json={"token": "valid-google-id-token"})
    assert good_res.status_code == 200
    jwt_token = good_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {jwt_token}"}

    me_res = client.get("/api/auth/me", headers=headers)
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "oauthuser@example.com"

    sim_res = client.post("/api/simulate", json=VALID_INTENT, headers=headers)
    assert sim_res.status_code == 200
    assert sim_res.json()["decision"] == "ALLOW"

    decisions_res = client.get("/api/decisions", headers=headers)
    assert decisions_res.status_code == 200
    assert len(decisions_res.json()) == 1
