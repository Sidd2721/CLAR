import csv
import io
from datetime import datetime, timezone
import uuid

from backend.db.models import DecisionFeedback, DecisionLog, Goal, Profile, SandboxScenario, User
from backend.db.repository import log_decision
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


def test_dashboard_summary_uncapped_over_25_decisions(client, user_a_headers):
    db = TestingSessionLocal()
    try:
        user_a_id = "11111111-1111-4111-8111-111111111111"
        for i in range(25):
            verdict = "ALLOW" if i < 10 else ("WARN" if i < 18 else "REFLECT")
            row = log_decision(
                db,
                user_id=user_a_id,
                decision=verdict,
                reasons=[],
                category="food",
                amount_paise=(i + 1) * 10000,  # 100..2500 INR -> sum = 325,000 paise
            )
            if i < 3:
                fb = DecisionFeedback(
                    decision_id=row.id,
                    user_id=uuid.UUID(user_a_id),
                    outcome="skipped",
                )
                db.add(fb)
            elif i < 5:
                fb = DecisionFeedback(
                    decision_id=row.id,
                    user_id=uuid.UUID(user_a_id),
                    outcome="purchased",
                )
                db.add(fb)
        db.commit()
    finally:
        db.close()

    # Default GET /api/decisions is still capped at 20 for backwards compatibility
    recent = client.get("/api/decisions", headers=user_a_headers)
    assert recent.status_code == 200
    assert len(recent.json()) == 20

    # Summary must aggregate ALL 25 decisions (not capped at 20)
    summary = client.get("/api/dashboard/summary", headers=user_a_headers)
    assert summary.status_code == 200
    body = summary.json()
    assert body["decisions_checked"] == 25
    assert body["ALLOW"] == 10
    assert body["WARN"] == 8
    assert body["REFLECT"] == 7
    assert body["amount_evaluated_paise"] == 3250000
    assert body["outcomes"] == {
        "purchased": 2,
        "delayed": 0,
        "skipped": 3,
        "undecided": 0,
    }


def test_feedback_upsert_ownership_and_history_inclusion(
    client, user_a_headers, user_b_headers
):
    sim = client.post("/api/simulate", json=VALID_INTENT, headers=user_a_headers)
    assert sim.status_code == 200

    decisions = client.get("/api/decisions", headers=user_a_headers).json()
    assert len(decisions) == 1
    assert decisions[0]["outcome"] is None
    decision_id = decisions[0]["id"]

    # Record initial outcome
    fb1 = client.post(
        f"/api/decisions/{decision_id}/feedback",
        json={"outcome": "delayed", "notes": "Waiting 24h"},
        headers=user_a_headers,
    )
    assert fb1.status_code == 200
    assert fb1.json()["outcome"] == "delayed"
    assert fb1.json()["notes"] == "Waiting 24h"

    # Upsert same decision_id to skipped
    fb2 = client.post(
        f"/api/decisions/{decision_id}/feedback",
        json={"outcome": "skipped"},
        headers=user_a_headers,
    )
    assert fb2.status_code == 200
    assert fb2.json()["outcome"] == "skipped"

    # GET /api/decisions includes recorded outcome
    decisions_after = client.get("/api/decisions", headers=user_a_headers).json()
    assert decisions_after[0]["outcome"] == "skipped"

    # User B gets 404 for User A's decision
    fb_other = client.post(
        f"/api/decisions/{decision_id}/feedback",
        json={"outcome": "purchased"},
        headers=user_b_headers,
    )
    assert fb_other.status_code == 404

    # Invalid outcome rejected with 422
    fb_bad = client.post(
        f"/api/decisions/{decision_id}/feedback",
        json={"outcome": "refunded"},
        headers=user_a_headers,
    )
    assert fb_bad.status_code == 422


def test_goals_crud_single_active_and_ownership(
    client, user_a_headers, user_b_headers
):
    assert client.get("/api/goals").status_code in (401, 403)

    g1 = client.post(
        "/api/goals",
        json={
            "title": "Emergency Fund",
            "target_amount_paise": 10_000_000,
            "saved_amount_paise": 2_000_000,
            "monthly_amount_paise": 500_000,
            "is_active": True,
        },
        headers=user_a_headers,
    )
    assert g1.status_code == 201
    g1_id = g1.json()["id"]

    # Profile should now point to g1
    prof1 = client.get("/api/profile", headers=user_a_headers).json()
    assert prof1["active_goal_id"] == g1_id
    assert prof1["goal_active"] is True

    # Creating a second active goal deactivates the first
    g2 = client.post(
        "/api/goals",
        json={
            "title": "Laptop",
            "target_amount_paise": 8_000_000,
            "is_active": True,
        },
        headers=user_a_headers,
    )
    assert g2.status_code == 201
    g2_id = g2.json()["id"]

    goals_list = client.get("/api/goals", headers=user_a_headers).json()
    by_id = {g["id"]: g for g in goals_list}
    assert by_id[g1_id]["is_active"] is False
    assert by_id[g2_id]["is_active"] is True

    prof2 = client.get("/api/profile", headers=user_a_headers).json()
    assert prof2["active_goal_id"] == g2_id
    assert prof2["goal_active"] is True

    # Deactivating g2 clears profile active_goal_id
    patch_g2 = client.patch(
        f"/api/goals/{g2_id}",
        json={"is_active": False, "saved_amount_paise": 1_000_000},
        headers=user_a_headers,
    )
    assert patch_g2.status_code == 200
    assert patch_g2.json()["is_active"] is False
    assert patch_g2.json()["saved_amount_paise"] == 1_000_000

    prof3 = client.get("/api/profile", headers=user_a_headers).json()
    assert prof3["active_goal_id"] is None
    assert prof3["goal_active"] is False

    # User B cannot patch User A's goal
    other_patch = client.patch(
        f"/api/goals/{g1_id}",
        json={"title": "Hijacked"},
        headers=user_b_headers,
    )
    assert other_patch.status_code == 404

    # target_date can be set and explicitly cleared with null
    set_date = client.patch(
        f"/api/goals/{g1_id}",
        json={"target_date": "2027-12-31"},
        headers=user_a_headers,
    )
    assert set_date.status_code == 200
    assert set_date.json()["target_date"] == "2027-12-31"

    clear_date = client.patch(
        f"/api/goals/{g1_id}",
        json={"target_date": None},
        headers=user_a_headers,
    )
    assert clear_date.status_code == 200
    assert clear_date.json()["target_date"] is None

    # Non-nullable fields reject null and blank titles
    assert (
        client.patch(
            f"/api/goals/{g1_id}",
            json={"title": None},
            headers=user_a_headers,
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/goals",
            json={"title": "   ", "target_amount_paise": 1000},
            headers=user_a_headers,
        ).status_code
        == 422
    )


def test_profile_get_and_patch_persistence(client, user_a_headers):
    assert client.get("/api/profile").status_code in (401, 403)

    initial = client.get("/api/profile", headers=user_a_headers)
    assert initial.status_code == 200
    assert initial.json()["monthly_income_paise"] == 0

    updated = client.patch(
        "/api/profile",
        json={
            "monthly_income_paise": 5_000_000,
            "hourly_income_paise": 30_000,
            "persona": "family",
            "goal_active": True,
            "daily_spend_count": 3,
            "monthly_micro_spend_total_paise": 150_000,
        },
        headers=user_a_headers,
    )
    assert updated.status_code == 200
    body = updated.json()
    assert body["monthly_income_paise"] == 5_000_000
    assert body["hourly_income_paise"] == 30_000
    assert body["persona"] == "family"
    assert body["goal_active"] is True
    assert body["daily_spend_count"] == 3
    assert body["monthly_micro_spend_total_paise"] == 150_000

    fetched = client.get("/api/profile", headers=user_a_headers).json()
    assert fetched == body

    # Rejects negative money and unknown fields
    assert (
        client.patch(
            "/api/profile",
            json={"monthly_income_paise": -1},
            headers=user_a_headers,
        ).status_code
        == 422
    )
    assert (
        client.patch(
            "/api/profile",
            json={"unknown_field": 123},
            headers=user_a_headers,
        ).status_code
        == 422
    )
    assert (
        client.patch(
            "/api/profile",
            json={"monthly_income_paise": None},
            headers=user_a_headers,
        ).status_code
        == 422
    )


def test_guest_simulate_writes_zero_rows_and_rate_limits(client):
    reset_guest_rate_limiter()

    # Works without auth and matches engine (including senior == aspirant)
    res_asp = client.post(
        "/api/simulate/guest",
        json={**VALID_INTENT, "daily_spend_count": 5, "monthly_micro_spend_total": 3500},
    )
    res_sen = client.post(
        "/api/simulate/guest",
        json={
            **VALID_INTENT,
            "persona": "senior",
            "daily_spend_count": 5,
            "monthly_micro_spend_total": 3500,
        },
    )
    assert res_asp.status_code == 200
    assert res_sen.status_code == 200
    assert res_asp.json() == res_sen.json()
    assert res_asp.json()["decision"] == "WARN"

    # Validation still enforced
    assert (
        client.post(
            "/api/simulate/guest",
            json={**VALID_INTENT, "amount": -50},
        ).status_code
        == 422
    )

    # Prove ZERO rows written to decision_logs
    db = TestingSessionLocal()
    try:
        assert db.query(DecisionLog).count() == 0
    finally:
        db.close()

    # 2 requests already used above; 18 more succeed, 21st returns 429
    for _ in range(18):
        r = client.post("/api/simulate/guest", json=VALID_INTENT)
        assert r.status_code == 200

    blocked = client.post("/api/simulate/guest", json=VALID_INTENT)
    assert blocked.status_code == 429
    reset_guest_rate_limiter()


def test_decisions_filters_pagination_and_csv_export(client, user_a_headers):
    # Create 3 decisions across categories/verdicts
    client.post(
        "/api/simulate",
        json={**VALID_INTENT, "category": "food", "amount": 400},
        headers=user_a_headers,
    )
    client.post(
        "/api/simulate",
        json={**VALID_INTENT, "category": "shopping", "daily_spend_count": 5},
        headers=user_a_headers,
    )
    client.post(
        "/api/simulate",
        json={
            **VALID_INTENT,
            "category": "travel",
            "amount": 9000,
            "daily_spend_count": 6,
            "monthly_micro_spend_total": 4000,
            "goal_active": True,
        },
        headers=user_a_headers,
    )

    now = datetime.now(timezone.utc)

    # Filter by category
    travel_only = client.get(
        "/api/decisions?category=travel", headers=user_a_headers
    ).json()
    assert len(travel_only) == 1
    assert travel_only[0]["category"] == "travel"
    assert travel_only[0]["decision"] == "REFLECT"

    # Filter by verdict + year/month
    warn_only = client.get(
        f"/api/decisions?verdict=WARN&year={now.year}&month={now.month}",
        headers=user_a_headers,
    ).json()
    assert len(warn_only) == 1
    assert warn_only[0]["category"] == "shopping"

    # month without year -> 422
    assert (
        client.get("/api/decisions?month=5", headers=user_a_headers).status_code == 422
    )

    # Pagination
    page1 = client.get("/api/decisions?limit=2&offset=0", headers=user_a_headers).json()
    page2 = client.get("/api/decisions?limit=2&offset=2", headers=user_a_headers).json()
    assert len(page1) == 2
    assert len(page2) == 1
    assert page1[0]["id"] != page2[0]["id"]

    # CSV export with filter
    csv_res = client.get(
        "/api/decisions/export?verdict=REFLECT", headers=user_a_headers
    )
    assert csv_res.status_code == 200
    assert csv_res.headers["content-type"].startswith("text/csv")
    rows = list(csv.reader(io.StringIO(csv_res.text)))
    assert rows[0] == [
        "id",
        "created_at",
        "amount_inr",
        "amount_paise",
        "category",
        "verdict",
        "outcome",
        "reasons",
    ]
    assert len(rows) == 2
    assert rows[1][4] == "travel"
    assert rows[1][5] == "REFLECT"


def test_me_export_and_delete_cascade(client, user_a_headers, user_b_headers):
    assert client.get("/api/me/export").status_code in (401, 403)
    assert client.delete("/api/me").status_code in (401, 403)

    # Seed User A row + SandboxScenario row directly so full cascade is exercised
    db = TestingSessionLocal()
    try:
        uid_a = uuid.UUID("11111111-1111-4111-8111-111111111111")
        db.add(User(id=uid_a, email="usera@example.com"))
        db.add(
            SandboxScenario(
                user_id=uid_a,
                name="Phone Upgrade",
                amount_paise=250000,
                category="shopping",
                decision="WARN",
                reasons=["High frequency"],
            )
        )
        db.commit()
    finally:
        db.close()

    # Seed User A data across profile, goal, decision, feedback, sandbox
    client.patch(
        "/api/profile",
        json={"monthly_income_paise": 4_000_000, "persona": "aspirant"},
        headers=user_a_headers,
    )
    client.post(
        "/api/goals",
        json={"title": "Trip", "target_amount_paise": 5_000_000},
        headers=user_a_headers,
    )
    client.post("/api/simulate", json=VALID_INTENT, headers=user_a_headers)
    dec_id = client.get("/api/decisions", headers=user_a_headers).json()[0]["id"]
    client.post(
        f"/api/decisions/{dec_id}/feedback",
        json={"outcome": "purchased"},
        headers=user_a_headers,
    )
    client.post("/api/sandbox/simulate", json=VALID_INTENT, headers=user_a_headers)

    # Seed User B decision to verify isolation on delete
    client.post("/api/simulate", json=VALID_INTENT, headers=user_b_headers)

    export_res = client.get("/api/me/export", headers=user_a_headers)
    assert export_res.status_code == 200
    dump = export_res.json()
    assert dump["user"]["id"] == "11111111-1111-4111-8111-111111111111"
    assert dump["user"]["created_at"] is not None
    assert dump["profile"]["monthly_income_paise"] == 4_000_000
    assert len(dump["goals"]) == 1
    assert len(dump["decisions"]) == 1
    assert len(dump["feedback"]) == 1
    assert len(dump["sandbox"]["scenarios"]) == 1
    assert len(dump["sandbox"]["ledger"]) == 1

    del_res = client.delete("/api/me", headers=user_a_headers)
    assert del_res.status_code == 200
    assert del_res.json()["deleted"] is True

    # User A data is gone (including User row and SandboxScenario)
    after_export = client.get("/api/me/export", headers=user_a_headers).json()
    assert after_export["user"]["created_at"] is None
    assert after_export["profile"] is None
    assert after_export["goals"] == []
    assert after_export["decisions"] == []
    assert after_export["feedback"] == []
    assert after_export["sandbox"]["scenarios"] == []
    assert after_export["sandbox"]["ledger"] == []

    # User B data is untouched
    b_decisions = client.get("/api/decisions", headers=user_b_headers).json()
    assert len(b_decisions) == 1
