import csv
import io
import os
import uuid
from datetime import datetime, timezone

import pytest

from backend.db.models import (
    DecisionFeedback,
    DecisionLog,
    Goal,
    Profile,
    SandboxScenario,
    User,
)
from backend.tests.conftest import TestingSessionLocal


def _unique_email(prefix: str = "qa") -> str:
    return f"{prefix}_{uuid.uuid4().hex[:10]}@clar.test"


def register(client, email: str | None = None, password: str = "secret123", name: str = "QA User"):
    email = email or _unique_email()
    resp = client.post(
        "/api/auth/register",
        json={"email": email, "password": password, "name": name},
    )
    return resp, email


def _auth_headers(client, prefix: str = "qa"):
    resp, email = register(client, _unique_email(prefix))
    assert resp.status_code in (200, 201), f"register failed: {resp.status_code} {resp.text}"
    data = resp.json()
    return {"Authorization": f"Bearer {data['token']}"}, data["user_id"], email


# ==============================================================================
# 1. AUTH MATRIX & CATEGORIES (9 tests)
# ==============================================================================


def test_01_auth_register_returns_token_and_user_id(client):
    resp, _ = register(client)
    assert resp.status_code in (200, 201), resp.text
    body = resp.json()
    assert "token" in body and body["token"]
    assert "user_id" in body and body["user_id"]


def test_02_auth_register_duplicate_email_409(client):
    email = _unique_email("dup")
    r1, _ = register(client, email=email)
    assert r1.status_code in (200, 201), r1.text
    r2, _ = register(client, email=email)
    assert r2.status_code == 409, r2.text


def test_03_auth_login_bad_credentials_401(client):
    email = _unique_email("login")
    register(client, email=email, password="correct_password")
    bad = client.post(
        "/api/auth/login",
        json={"email": email, "password": "wrong_password"},
    )
    assert bad.status_code == 401, bad.text


def test_04_auth_guest_token(client):
    resp = client.post("/api/auth/guest")
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert "token" in body and body["token"]


def test_05_auth_google_503_when_unconfigured(client, monkeypatch):
    monkeypatch.delenv("GOOGLE_CLIENT_ID", raising=False)
    resp = client.post("/api/auth/google", json={"token": "dummy-google-token"})
    assert resp.status_code == 503, resp.text


def test_06_auth_me_and_logout(client):
    headers, user_id, email = _auth_headers(client, "me")
    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200, me.text
    me_body = me.json()
    assert me_body.get("user_id") == user_id or me_body.get("id") == user_id
    assert me_body.get("email") == email

    logout = client.post("/api/auth/logout", headers=headers)
    assert logout.status_code == 200, logout.text


def test_07_auth_protected_routes_require_token_401(client):
    assert client.post("/api/simulate", json={"amount": 500, "category": "food"}).status_code == 401
    assert client.get("/api/profile").status_code == 401
    assert client.get("/api/decisions").status_code == 401
    assert client.get("/api/goals").status_code == 401


def test_08_auth_register_validation_422(client):
    resp, _ = register(client, email=_unique_email("shortpw"), password="123")
    assert resp.status_code == 422, resp.text


def test_09_categories_returns_11_items(client):
    resp = client.get("/api/categories")
    assert resp.status_code == 200, resp.text
    cats = resp.json()
    assert isinstance(cats, list)
    assert len(cats) == 11, f"Expected 11 categories, got {len(cats)}: {cats}"


# ==============================================================================
# 2. SIMULATE, CANONICAL ANCHOR, GUEST, DETERMINISM, OWNERSHIP (8 tests)
# ==============================================================================


def test_10_simulate_canonical_anchor(client):
    headers, _, _ = _auth_headers(client, "canon")
    prof = client.put(
        "/api/profile",
        headers=headers,
        json={
            "monthly_income": 32000,
            "hourly_earnings": 200,
            "monthly_hours": 160,
            "discretionary_budget": 5000,
            "small_spend_total": 2000,
        },
    )
    assert prof.status_code == 200, prof.text

    goal = client.post(
        "/api/goals",
        headers=headers,
        json={
            "title": "laptop",
            "target_amount": 60000,
            "saved_amount": 20000,
            "monthly_contribution": 5000,
            "is_active": True,
        },
    )
    assert goal.status_code in (200, 201), goal.text

    sim = client.post(
        "/api/simulate",
        headers=headers,
        json={"amount": 6000, "category": "shopping", "is_essential": False},
    )
    assert sim.status_code == 200, sim.text
    data = sim.json()
    assert data["score"] == 2.0
    assert data["verdict"] == "REFLECT"
    assert data["awareness"]["hours"] == 30.0
    assert data["awareness"]["income_share"] == 0.19
    assert data["alignment"]["goal_months_now"] == 8.0
    assert data["alignment"]["goal_months_with_purchase"] == 9.2
    assert data["alignment"]["goal_delay_months"] == 1.2
    assert data["alignment"]["budget_share"] == 1.2
    assert data["alternatives"]["gold"]["grams"] == pytest.approx(0.600, abs=1e-3)
    assert data["alternatives"]["fd"]["3y"]["maturity"] == pytest.approx(7280.45, abs=0.05)


def test_11_simulate_validation_422(client):
    headers, _, _ = _auth_headers(client, "val")
    r_zero = client.post(
        "/api/simulate",
        headers=headers,
        json={"amount": 0, "category": "food", "is_essential": False},
    )
    assert r_zero.status_code == 422, r_zero.text

    r_cat = client.post(
        "/api/simulate",
        headers=headers,
        json={"amount": 500, "category": "nonexistent_category_xyz", "is_essential": False},
    )
    assert r_cat.status_code == 422, r_cat.text


def test_12_simulate_guest_canonical_warn(client):
    resp = client.post(
        "/api/simulate/guest",
        json={
            "amount": 6000,
            "category": "shopping",
            "is_essential": False,
            "monthly_income": 32000,
            "hourly_earnings": 200,
            "monthly_hours": 160,
            "discretionary_budget": 5000,
        },
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data.get("decision_id") is None
    assert data["score"] == 1.0
    assert data["verdict"] == "WARN"


def test_13_simulate_guest_zero_writes(client):
    db = TestingSessionLocal()
    before = db.query(DecisionLog).count()
    db.close()

    resp = client.post(
        "/api/simulate/guest",
        json={
            "amount": 6000,
            "category": "shopping",
            "is_essential": False,
            "monthly_income": 32000,
            "hourly_earnings": 200,
        },
    )
    assert resp.status_code == 200, resp.text

    db = TestingSessionLocal()
    after = db.query(DecisionLog).count()
    db.close()
    assert after == before


def test_14_simulate_guest_determinism_byte_identical(client):
    payload = {
        "amount": 6000,
        "category": "shopping",
        "is_essential": False,
        "monthly_income": 32000,
        "hourly_earnings": 200,
        "monthly_hours": 160,
    }
    r1 = client.post("/api/simulate/guest", json=payload)
    r2 = client.post("/api/simulate/guest", json=payload)
    assert r1.status_code == 200, r1.text
    assert r2.status_code == 200, r2.text
    assert r1.content == r2.content


def test_15_simulate_essential_caps_reflect_to_warn(client):
    headers, _, _ = _auth_headers(client, "ess")
    client.put(
        "/api/profile",
        headers=headers,
        json={"monthly_income": 32000, "hourly_earnings": 200, "monthly_hours": 160},
    )
    resp = client.post(
        "/api/simulate",
        headers=headers,
        json={"amount": 6000, "category": "rent", "is_essential": True},
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["verdict"] in ("ALLOW", "WARN")
    assert data["verdict"] != "REFLECT"
    joined = " ".join([data.get("sentence", ""), *data.get("reasons", [])]).lower()
    assert "essential" in joined


def test_16_simulate_all_11_categories_accepted(client):
    headers, _, _ = _auth_headers(client, "cats")
    cats_resp = client.get("/api/categories")
    assert cats_resp.status_code == 200
    cats = cats_resp.json()
    assert len(cats) == 11
    for cat in cats:
        r = client.post(
            "/api/simulate",
            headers=headers,
            json={"amount": 250, "category": cat, "is_essential": False},
        )
        assert r.status_code == 200, f"Category {cat} failed: {r.status_code} {r.text}"


def test_17_ownership_404_cross_user_every_endpoint(client):
    headers_a, _, _ = _auth_headers(client, "ownA")
    headers_b, _, _ = _auth_headers(client, "ownB")

    sim_a = client.post(
        "/api/simulate",
        headers=headers_a,
        json={"amount": 500, "category": "food", "is_essential": False},
    )
    assert sim_a.status_code == 200, sim_a.text
    dec_id = sim_a.json()["decision_id"]

    goal_a = client.post(
        "/api/goals",
        headers=headers_a,
        json={"title": "A Goal", "target_amount": 10000, "saved_amount": 0, "monthly_contribution": 1000},
    )
    assert goal_a.status_code in (200, 201), goal_a.text
    goal_id = goal_a.json()["id"]

    sb_a = client.post(
        "/api/sandbox/save",
        headers=headers_a,
        json={"name": "A Sandbox", "amount": 1000, "category": "shopping"},
    )
    assert sb_a.status_code in (200, 201), sb_a.text
    sb_id = sb_a.json()["id"]

    assert client.get(f"/api/decisions/{dec_id}", headers=headers_b).status_code == 404
    assert client.post(
        f"/api/decisions/{dec_id}/outcome",
        headers=headers_b,
        json={"outcome": "skipped"},
    ).status_code == 404
    assert client.delete(f"/api/decisions/{dec_id}", headers=headers_b).status_code == 404
    assert client.get(f"/api/goals/{goal_id}", headers=headers_b).status_code == 404
    assert client.put(
        f"/api/goals/{goal_id}",
        headers=headers_b,
        json={"title": "Hijack"},
    ).status_code == 404
    assert client.delete(f"/api/goals/{goal_id}", headers=headers_b).status_code == 404
    assert client.delete(f"/api/sandbox/{sb_id}", headers=headers_b).status_code == 404


# ==============================================================================
# 3. DECISIONS, DASHBOARD, INSIGHTS (7 tests)
# ==============================================================================


def test_18_decisions_list_filters_and_pagination(client):
    headers, _, _ = _auth_headers(client, "list")
    for cat in ("food", "shopping", "food"):
        r = client.post(
            "/api/simulate",
            headers=headers,
            json={"amount": 300, "category": cat, "is_essential": False},
        )
        assert r.status_code == 200, r.text

    month_str = datetime.now(timezone.utc).strftime("%Y-%m")
    resp = client.get(
        f"/api/decisions?month={month_str}&category=food&limit=10&offset=0",
        headers=headers,
    )
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert "total" in body and "items" in body
    assert body["total"] == 2
    assert len(body["items"]) == 2
    assert all(item["category"] == "food" for item in body["items"])


def test_19_decisions_get_one_and_delete(client):
    headers, _, _ = _auth_headers(client, "del")
    sim = client.post(
        "/api/simulate",
        headers=headers,
        json={"amount": 400, "category": "food", "is_essential": False},
    )
    assert sim.status_code == 200, sim.text
    dec_id = sim.json()["decision_id"]

    g = client.get(f"/api/decisions/{dec_id}", headers=headers)
    assert g.status_code == 200, g.text

    d = client.delete(f"/api/decisions/{dec_id}", headers=headers)
    assert d.status_code in (200, 204), d.text
    assert client.get(f"/api/decisions/{dec_id}", headers=headers).status_code == 404


def test_20_decisions_outcome_upsert(client):
    headers, _, _ = _auth_headers(client, "out")
    sim = client.post(
        "/api/simulate",
        headers=headers,
        json={"amount": 750, "category": "shopping", "is_essential": False},
    )
    assert sim.status_code == 200, sim.text
    dec_id = sim.json()["decision_id"]

    r1 = client.post(
        f"/api/decisions/{dec_id}/outcome",
        headers=headers,
        json={"outcome": "delayed"},
    )
    assert r1.status_code == 200, r1.text

    r2 = client.post(
        f"/api/decisions/{dec_id}/outcome",
        headers=headers,
        json={"outcome": "skipped"},
    )
    assert r2.status_code == 200, r2.text
    assert r2.json()["outcome"] == "skipped"


def test_21_decisions_export_csv_content(client):
    headers, _, _ = _auth_headers(client, "csv")
    client.post(
        "/api/simulate",
        headers=headers,
        json={"amount": 550, "category": "food", "is_essential": False},
    )
    resp = client.get("/api/decisions/export/csv", headers=headers)
    assert resp.status_code == 200, resp.text
    rows = list(csv.reader(io.StringIO(resp.text)))
    assert len(rows) >= 2


def test_22_dashboard_summary_uncapped_25_plus(client):
    headers, _, _ = _auth_headers(client, "uncap")
    for _ in range(25):
        r = client.post(
            "/api/simulate",
            headers=headers,
            json={"amount": 200, "category": "food", "is_essential": False},
        )
        assert r.status_code == 200, r.text

    resp = client.get("/api/dashboard/summary", headers=headers)
    assert resp.status_code == 200, resp.text
    body = resp.json()
    total = body.get("total", sum(body.get(k, 0) for k in ("ALLOW", "WARN", "REFLECT")))
    assert total >= 25, f"Expected uncapped total >= 25, got {body}"


def test_23_insights_monthly_counts_and_boundaries(client):
    headers, _, _ = _auth_headers(client, "ins")
    client.post(
        "/api/simulate",
        headers=headers,
        json={"amount": 300, "category": "food", "is_essential": False},
    )
    month_str = datetime.now(timezone.utc).strftime("%Y-%m")
    resp = client.get(f"/api/insights/monthly?month={month_str}", headers=headers)
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["total"] >= 1


def test_24_insights_monthly_invalid_month_422(client):
    headers, _, _ = _auth_headers(client, "ins422")
    resp = client.get("/api/insights/monthly?month=2026-13", headers=headers)
    assert resp.status_code == 422, resp.text


# ==============================================================================
# 4. GOALS, SANDBOX, PROFILE/EXPORT/DELETE, BENCHMARKS, HEALTH (10 tests)
# ==============================================================================


def test_25_goals_crud_and_single_active_switch(client):
    headers, _, _ = _auth_headers(client, "goal")
    g1 = client.post(
        "/api/goals",
        headers=headers,
        json={
            "title": "Goal 1",
            "target_amount": 50000,
            "saved_amount": 10000,
            "monthly_contribution": 5000,
            "is_active": True,
        },
    )
    assert g1.status_code in (200, 201), g1.text
    g2 = client.post(
        "/api/goals",
        headers=headers,
        json={
            "title": "Goal 2",
            "target_amount": 80000,
            "saved_amount": 10000,
            "monthly_contribution": 5000,
            "is_active": True,
        },
    )
    assert g2.status_code in (200, 201), g2.text

    listed = client.get("/api/goals", headers=headers)
    assert listed.status_code == 200, listed.text
    active_goals = [g for g in listed.json() if g.get("is_active")]
    assert len(active_goals) == 1
    assert active_goals[0]["id"] == g2.json()["id"]


def test_26_goals_impact_10_latest_non_essential(client):
    headers, _, _ = _auth_headers(client, "gimp")
    client.put(
        "/api/profile",
        headers=headers,
        json={"monthly_income": 32000, "hourly_earnings": 200, "monthly_hours": 160},
    )
    g = client.post(
        "/api/goals",
        headers=headers,
        json={
            "title": "Laptop",
            "target_amount": 60000,
            "saved_amount": 20000,
            "monthly_contribution": 5000,
            "is_active": True,
        },
    )
    assert g.status_code in (200, 201), g.text
    goal_id = g.json()["id"]

    for _ in range(12):
        client.post(
            "/api/simulate",
            headers=headers,
            json={"amount": 500, "category": "shopping", "is_essential": False},
        )
    client.post(
        "/api/simulate",
        headers=headers,
        json={"amount": 6000, "category": "rent", "is_essential": True},
    )

    imp = client.get(f"/api/goals/{goal_id}/impact", headers=headers)
    assert imp.status_code == 200, imp.text
    body = imp.json()
    assert body["months_now"] == 8.0
    assert body["months_if_all_funded_from_goal"] == 9.0


def test_27_sandbox_compute_no_auth_zero_writes(client):
    db = TestingSessionLocal()
    before = db.query(SandboxScenario).count()
    db.close()

    resp = client.post(
        "/api/sandbox/compute",
        json={"amount": 5000, "category": "shopping", "monthly_income": 32000},
    )
    assert resp.status_code == 200, resp.text

    db = TestingSessionLocal()
    after = db.query(SandboxScenario).count()
    db.close()
    assert after == before


def test_28_sandbox_save_list_delete_isolated_from_decisions(client):
    headers, _, _ = _auth_headers(client, "sb")
    saved = client.post(
        "/api/sandbox/save",
        headers=headers,
        json={"name": "Phone", "amount": 15000, "category": "shopping"},
    )
    assert saved.status_code in (200, 201), saved.text
    sb_id = saved.json()["id"]

    listed = client.get("/api/sandbox", headers=headers)
    assert listed.status_code == 200, listed.text
    assert any(item["id"] == sb_id for item in listed.json())

    decs = client.get("/api/decisions", headers=headers)
    assert decs.status_code == 200, decs.text
    assert decs.json().get("total", len(decs.json())) == 0

    deleted = client.delete(f"/api/sandbox/{sb_id}", headers=headers)
    assert deleted.status_code in (200, 204), deleted.text


def test_29_profile_get_and_put(client):
    headers, _, _ = _auth_headers(client, "prof")
    put_resp = client.put(
        "/api/profile",
        headers=headers,
        json={
            "monthly_income": 45000,
            "hourly_earnings": 250,
            "monthly_hours": 180,
            "discretionary_budget": 8000,
        },
    )
    assert put_resp.status_code == 200, put_resp.text

    get_resp = client.get("/api/profile", headers=headers)
    assert get_resp.status_code == 200, get_resp.text
    assert get_resp.json()["monthly_income"] == 45000


def test_30_profile_export_json_completeness(client):
    headers, _, _ = _auth_headers(client, "exp")
    client.put("/api/profile", headers=headers, json={"monthly_income": 32000})
    client.post(
        "/api/goals",
        headers=headers,
        json={"title": "Trip", "target_amount": 30000, "saved_amount": 5000, "monthly_contribution": 2500},
    )
    client.post(
        "/api/simulate",
        headers=headers,
        json={"amount": 1000, "category": "shopping", "is_essential": False},
    )
    client.post(
        "/api/sandbox/save",
        headers=headers,
        json={"name": "Watch", "amount": 4000, "category": "shopping"},
    )

    resp = client.get("/api/profile/export", headers=headers)
    assert resp.status_code == 200, resp.text
    body = resp.json()
    for key in ("user", "profile", "goals", "decisions", "sandbox"):
        assert key in body, f"Missing {key} in profile export"
    assert len(body["decisions"]) == 1
    assert "reasons" in body["decisions"][0]


def test_31_profile_delete_cascades_to_zero_rows(client):
    headers, user_id, _ = _auth_headers(client, "cascade")
    client.put("/api/profile", headers=headers, json={"monthly_income": 32000})
    client.post(
        "/api/goals",
        headers=headers,
        json={"title": "Cascade Goal", "target_amount": 20000, "saved_amount": 0, "monthly_contribution": 2000},
    )
    sim = client.post(
        "/api/simulate",
        headers=headers,
        json={"amount": 500, "category": "food", "is_essential": False},
    )
    dec_id = sim.json()["decision_id"]
    client.post(
        f"/api/decisions/{dec_id}/outcome",
        headers=headers,
        json={"outcome": "skipped"},
    )
    client.post(
        "/api/sandbox/save",
        headers=headers,
        json={"name": "Cascade Sandbox", "amount": 1000, "category": "shopping"},
    )

    del_resp = client.delete("/api/profile/delete", headers=headers)
    assert del_resp.status_code in (200, 204), del_resp.text

    db = TestingSessionLocal()
    uid = uuid.UUID(user_id)
    assert db.query(User).filter(User.id == uid).count() == 0
    assert db.query(Profile).filter(Profile.user_id == uid).count() == 0
    assert db.query(Goal).filter(Goal.user_id == uid).count() == 0
    assert db.query(DecisionLog).filter(DecisionLog.user_id == uid).count() == 0
    assert db.query(DecisionFeedback).filter(DecisionFeedback.user_id == uid).count() == 0
    assert db.query(SandboxScenario).filter(SandboxScenario.user_id == uid).count() == 0
    db.close()


def test_32_benchmarks_gold_fd_time_cost(client):
    db = TestingSessionLocal()
    before_logs = db.query(DecisionLog).count()
    db.close()

    for path in (
        "/api/benchmarks/gold?amount=6000",
        "/api/benchmarks/fd?amount=6000",
        "/api/benchmarks/time-cost?amount=6000&hourly_income=200",
    ):
        r = client.get(path)
        assert r.status_code == 200, f"{path}: {r.status_code} {r.text}"
        body = r.json()
        assert "source" in body
        assert "freshness" in body or "cache_state" in body

    db = TestingSessionLocal()
    after_logs = db.query(DecisionLog).count()
    db.close()
    assert after_logs == before_logs


def test_33_benchmarks_alternatives_festivals_currency_sources(client):
    for path in (
        "/api/benchmarks/alternatives?amount=6000",
        "/api/benchmarks/festivals",
        "/api/benchmarks/currency?amount=6000",
        "/api/benchmarks/sources",
    ):
        r = client.get(path)
        assert r.status_code == 200, f"{path}: {r.status_code} {r.text}"
        body = r.json()
        assert "source" in body or "sources" in body


def test_34_health_endpoint(client):
    resp = client.get("/api/health")
    assert resp.status_code == 200, resp.text
    assert resp.json() == {"status": "ok", "engine_version": "1.0.0"}
