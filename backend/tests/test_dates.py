from __future__ import annotations

import csv
import io
import os
import shutil
import sqlite3
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, inspect
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from backend.core.dates import IST, ist_day_bounds, today_ist
from backend.db.base import Base
from backend.db.models import DecisionLog, User
from backend.db.session import get_db
from backend.main import app


@pytest.fixture()
def date_client():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(bind=engine, autocommit=False, autoflush=False)

    def _override_get_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _override_get_db
    try:
        yield TestClient(app), TestingSession
    finally:
        app.dependency_overrides.clear()


def _register(client: TestClient, email: str) -> dict[str, str]:
    r = client.post("/api/auth/register", json={"email": email, "password": "Password123!"})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['token']}"}


def test_ist_day_bounds_exact_boundary():
    dec1 = date(2026, 12, 1)
    start_utc, end_utc = ist_day_bounds(dec1)

    # 18:29:59Z on Nov 30 is 23:59:59 IST on Nov 30 (before Dec 1 start)
    nov30_last_sec = datetime(2026, 11, 30, 18, 29, 59, tzinfo=timezone.utc)
    # 18:30:00Z on Nov 30 is 00:00:00 IST on Dec 1 (start of Dec 1)
    dec1_first_sec = datetime(2026, 11, 30, 18, 30, 0, tzinfo=timezone.utc)
    # 18:29:59Z on Dec 1 is 23:59:59 IST on Dec 1 (inside Dec 1)
    dec1_last_sec = datetime(2026, 12, 1, 18, 29, 59, tzinfo=timezone.utc)
    # 18:30:00Z on Dec 1 is 00:00:00 IST on Dec 2 (exclusive end)
    dec2_first_sec = datetime(2026, 12, 1, 18, 30, 0, tzinfo=timezone.utc)

    assert nov30_last_sec < start_utc
    assert dec1_first_sec == start_utc
    assert dec1_last_sec < end_utc
    assert dec2_first_sec == end_utc
    assert nov30_last_sec.astimezone(IST).date() == date(2026, 11, 30)
    assert dec1_first_sec.astimezone(IST).date() == date(2026, 12, 1)


def test_planned_date_validation_and_storage(date_client):
    client, _ = date_client
    headers = _register(client, "planned@clar.local")
    today = today_ist()

    # Past -> 422
    r_past = client.post(
        "/api/simulate",
        headers=headers,
        json={"amount": 500, "category": "food", "planned_date": (today - timedelta(days=1)).isoformat()},
    )
    assert r_past.status_code == 422

    # +366 -> 422
    r_far = client.post(
        "/api/simulate",
        headers=headers,
        json={"amount": 500, "category": "food", "planned_date": (today + timedelta(days=366)).isoformat()},
    )
    assert r_far.status_code == 422

    # Today -> 200
    r_today = client.post(
        "/api/simulate",
        headers=headers,
        json={"amount": 500, "category": "food", "planned_date": today.isoformat()},
    )
    assert r_today.status_code == 200

    # +365 -> 200
    r_max = client.post(
        "/api/simulate",
        headers=headers,
        json={"amount": 750, "category": "shopping", "planned_date": (today + timedelta(days=365)).isoformat()},
    )
    assert r_max.status_code == 200

    # Omitted -> 200 (planned_date is None)
    r_none = client.post(
        "/api/simulate",
        headers=headers,
        json={"amount": 300, "category": "travel"},
    )
    assert r_none.status_code == 200

    items = client.get("/api/decisions", headers=headers).json()["items"]
    by_amount = {item["amount"]: item["planned_date"] for item in items}
    assert by_amount[500.0] == today.isoformat()
    assert by_amount[750.0] == (today + timedelta(days=365)).isoformat()
    assert by_amount[300.0] is None

    # Profile export includes planned_date
    exported = client.get("/api/profile/export", headers=headers).json()
    assert any(d.get("planned_date") == today.isoformat() for d in exported["decisions"])


def test_determinism_with_and_without_planned_date(date_client):
    client, _ = date_client
    headers = _register(client, "det@clar.local")
    future = (today_ist() + timedelta(days=10)).isoformat()

    samples = [
        {"amount": 250, "category": "food", "is_essential": False},
        {"amount": 1500, "category": "shopping", "is_essential": False},
        {"amount": 6000, "category": "travel", "is_essential": False},
        {"amount": 12000, "category": "entertainment", "is_essential": False},
        {"amount": 2000, "category": "utilities", "is_essential": True},
        {"amount": 4500, "category": "rent", "is_essential": True},
        {"amount": 800, "category": "groceries", "is_essential": True},
        {"amount": 3500, "category": "health", "is_essential": True},
        {"amount": 900, "category": "transport", "is_essential": False},
        {"amount": 5000, "category": "education", "is_essential": True},
    ]

    for idx, payload in enumerate(samples):
        # Use guest endpoint for pure stateless comparison without DB 30-day history drift
        guest_payload = {**payload, "monthly_income": 40000, "hourly_earnings": 250}
        r_without = client.post("/api/simulate/guest", json=guest_payload)
        r_with = client.post("/api/simulate/guest", json={**guest_payload, "planned_date": future})
        assert r_without.status_code == 200
        assert r_with.status_code == 200
        b1, b2 = r_without.json(), r_with.json()
        assert b1["verdict"] == b2["verdict"], f"sample {idx} verdict mismatch"
        assert b1["score"] == b2["score"], f"sample {idx} score mismatch"
        assert b1["sentence"] == b2["sentence"], f"sample {idx} sentence mismatch"
        assert b1["reasons"] == b2["reasons"], f"sample {idx} reasons mismatch"


def test_decisions_date_range_filtering_and_csv(date_client):
    client, TestingSession = date_client
    h_a = _register(client, "usera@clar.local")
    h_b = _register(client, "userb@clar.local")

    # Seed 25 decisions for User A across Dec 1 - Dec 25 IST, and 3 for User B
    db = TestingSession()
    user_a = db.query(User).filter(User.email == "usera@clar.local").first()
    user_b = db.query(User).filter(User.email == "userb@clar.local").first()
    for day in range(1, 26):
        # 12:00 IST on Dec `day`, 2026
        dt_utc = datetime(2026, 12, day, 12, 0, 0, tzinfo=IST).astimezone(timezone.utc)
        db.add(
            DecisionLog(
                user_id=user_a.id,
                amount_paise=day * 10000,
                category="food" if day % 2 else "shopping",
                decision="ALLOW",
                reasons=["ok"],
                created_at=dt_utc,
            )
        )
    for day in (5, 10, 15):
        dt_utc = datetime(2026, 12, day, 12, 0, 0, tzinfo=IST).astimezone(timezone.utc)
        db.add(
            DecisionLog(
                user_id=user_b.id,
                amount_paise=99900,
                category="other",
                decision="WARN",
                reasons=["other user"],
                created_at=dt_utc,
            )
        )
    db.commit()
    db.close()

    # Inclusive range Dec 5..Dec 10 -> 6 rows for User A, never User B
    r_range = client.get("/api/decisions?date_from=2026-12-05&date_to=2026-12-10&limit=100", headers=h_a)
    assert r_range.status_code == 200
    data = r_range.json()
    assert data["total"] == 6
    assert len(data["items"]) == 6
    assert all(item["category"] != "other" for item in data["items"])

    # CSV export honors the same filter
    r_csv = client.get("/api/decisions/export/csv?date_from=2026-12-05&date_to=2026-12-10", headers=h_a)
    assert r_csv.status_code == 200
    rows = list(csv.reader(io.StringIO(r_csv.text)))
    assert rows[0][-1] == "planned_date"
    assert len(rows) == 1 + 6

    # Single-day range
    r_single = client.get("/api/decisions?date_from=2026-12-07&date_to=2026-12-07", headers=h_a)
    assert r_single.status_code == 200
    assert r_single.json()["total"] == 1

    # Validation errors -> 422
    assert client.get("/api/decisions?date_from=2026-12-10&date_to=2026-12-05", headers=h_a).status_code == 422
    assert client.get("/api/decisions?date_from=2026-13-01&date_to=2026-12-05", headers=h_a).status_code == 422
    assert client.get("/api/decisions?month=2026-12&date_from=2026-12-01&date_to=2026-12-05", headers=h_a).status_code == 422

    # Insights custom range + conflict check
    r_ins = client.get("/api/insights/monthly?date_from=2026-12-05&date_to=2026-12-10", headers=h_a)
    assert r_ins.status_code == 200
    ins_data = r_ins.json()
    assert ins_data["total"] == 6
    assert ins_data["date_from"] == "2026-12-05"
    assert ins_data["date_to"] == "2026-12-10"
    assert client.get("/api/insights/monthly?month=2026-12&date_from=2026-12-01&date_to=2026-12-05", headers=h_a).status_code == 422


def test_goals_target_date_validation(date_client):
    client, _ = date_client
    headers = _register(client, "goals@clar.local")
    today = today_ist()

    # Past date -> 422
    r_bad = client.post(
        "/api/goals",
        headers=headers,
        json={"title": "Laptop", "target_amount": 50000, "target_date": (today - timedelta(days=1)).isoformat()},
    )
    assert r_bad.status_code == 422

    # Future date -> 200
    target = (today + timedelta(days=90)).isoformat()
    r_ok = client.post(
        "/api/goals",
        headers=headers,
        json={"title": "Laptop", "target_amount": 50000, "monthly_contribution": 5000, "target_date": target},
    )
    assert r_ok.status_code == 200
    assert r_ok.json()["target_date"] == target
    gid = r_ok.json()["id"]

    # Update target_date
    new_target = (today + timedelta(days=120)).isoformat()
    r_upd = client.put(f"/api/goals/{gid}", headers=headers, json={"target_date": new_target})
    assert r_upd.status_code == 200
    assert r_upd.json()["target_date"] == new_target


def test_alembic_migration_idempotent_on_db_copy(tmp_path: Path, monkeypatch):
    src_db = Path("artifacts/db_backup_before_dates/.e2e_test.db")
    if not src_db.exists():
        pytest.skip("Backup DB not present")

    copy_db = tmp_path / "copy.db"
    shutil.copyfile(src_db, copy_db)
    db_url = f"sqlite:///{copy_db.as_posix()}"
    monkeypatch.setenv("DATABASE_URL", db_url)
    from backend.core import config as core_config
    monkeypatch.setattr(core_config.settings, "DATABASE_URL", db_url)

    # Record pre-migration row counts & decision_logs checksum
    conn_before = sqlite3.connect(copy_db)
    tables = [
        r[0]
        for r in conn_before.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
        ).fetchall()
    ]
    counts_before = {t: conn_before.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0] for t in tables}
    rows_before = conn_before.execute(
        "SELECT id, user_id, amount_paise, category, decision, reasons, created_at FROM decision_logs ORDER BY id"
    ).fetchall()
    conn_before.close()

    cfg = Config("alembic.ini")
    cfg.set_main_option("sqlalchemy.url", f"sqlite:///{copy_db.as_posix()}")

    # Stamp at previous head if unversioned, then upgrade -> upgrade (idempotent) -> downgrade -> upgrade
    insp_eng = create_engine(f"sqlite:///{copy_db.as_posix()}")
    if "alembic_version" not in inspect(insp_eng).get_table_names():
        command.stamp(cfg, "a1b2c3d4e5f6")

    command.upgrade(cfg, "head")
    command.upgrade(cfg, "head")  # second upgrade is a no-op

    conn_after = sqlite3.connect(copy_db)
    cols = [r[1] for r in conn_after.execute("PRAGMA table_info(decision_logs)").fetchall()]
    assert "planned_date" in cols
    counts_after = {t: conn_after.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0] for t in tables}
    assert counts_after == counts_before
    rows_after = conn_after.execute(
        "SELECT id, user_id, amount_paise, category, decision, reasons, created_at FROM decision_logs ORDER BY id"
    ).fetchall()
    assert rows_after == rows_before
    null_check = conn_after.execute(
        "SELECT COUNT(*) FROM decision_logs WHERE planned_date IS NOT NULL"
    ).fetchone()[0]
    assert null_check == 0
    conn_after.close()

    # Downgrade restores previous shape, then upgrade again
    command.downgrade(cfg, "a1b2c3d4e5f6")
    conn_down = sqlite3.connect(copy_db)
    cols_down = [r[1] for r in conn_down.execute("PRAGMA table_info(decision_logs)").fetchall()]
    assert "planned_date" not in cols_down
    conn_down.close()

    command.upgrade(cfg, "head")
    conn_up2 = sqlite3.connect(copy_db)
    cols_up2 = [r[1] for r in conn_up2.execute("PRAGMA table_info(decision_logs)").fetchall()]
    assert "planned_date" in cols_up2
    conn_up2.close()
