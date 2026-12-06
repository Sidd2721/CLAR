from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

try:
    from backend.core.config import settings
    from backend.db.base import Base  # re-exported for backward compatibility
except ImportError:
    from core.config import settings
    from db.base import Base  # re-exported for backward compatibility


def _build_engine(database_url: str):
    if database_url.startswith("sqlite"):
        eng = create_engine(
            database_url,
            connect_args={"check_same_thread": False},
        )

        @event.listens_for(eng, "connect")
        def _enable_sqlite_fk(dbapi_connection, _connection_record):
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

        return eng

    return create_engine(
        database_url,
        pool_pre_ping=True,
        pool_recycle=300,
        pool_size=5,
        max_overflow=5,
    )


engine = _build_engine(settings.DATABASE_URL)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _reconcile_legacy_schema(target_engine):
    """Idempotently align legacy PostgreSQL/SQLite tables with current ORM columns."""
    from sqlalchemy import inspect, text

    dialect = target_engine.dialect.name
    inspector = inspect(target_engine)
    existing_tables = set(inspector.get_table_names())

    column_specs = {
        "users": [
            ("password_hash", "VARCHAR(255)"),
            ("name", "VARCHAR(200)"),
            ("is_guest", "BOOLEAN NOT NULL DEFAULT false"),
        ],
        "goals": [
            ("target_amount", "DOUBLE PRECISION NOT NULL DEFAULT 0.0"),
            ("saved_amount", "DOUBLE PRECISION NOT NULL DEFAULT 0.0"),
            ("monthly_contribution", "DOUBLE PRECISION NOT NULL DEFAULT 0.0"),
            ("active", "BOOLEAN NOT NULL DEFAULT true"),
        ],
        "profiles": [
            ("monthly_income", "DOUBLE PRECISION NOT NULL DEFAULT 0.0"),
            ("hourly_earnings", "DOUBLE PRECISION NOT NULL DEFAULT 0.0"),
            ("monthly_hours", "DOUBLE PRECISION NOT NULL DEFAULT 160.0"),
            ("discretionary_budget", "DOUBLE PRECISION NOT NULL DEFAULT 0.0"),
            ("essential_expenses", "DOUBLE PRECISION NOT NULL DEFAULT 0.0"),
            ("spends_per_day", "INTEGER NOT NULL DEFAULT 0"),
            ("small_spend_total", "DOUBLE PRECISION NOT NULL DEFAULT 0.0"),
        ],
        "sandbox_scenarios": [
            ("kind", "VARCHAR(64) NOT NULL DEFAULT 'simulation'"),
            ("inputs_json", "TEXT NOT NULL DEFAULT '{}'"),
            ("projections_json", "TEXT NOT NULL DEFAULT '{}'"),
        ],
    }

    with target_engine.begin() as conn:
        if dialect == "postgresql" and "users" in existing_tables:
            user_cols = {col["name"]: col for col in inspector.get_columns("users")}
            if "email" in user_cols and not user_cols["email"].get("nullable", True):
                conn.execute(text("ALTER TABLE users ALTER COLUMN email DROP NOT NULL"))

        for table_name, specs in column_specs.items():
            if table_name not in existing_tables:
                continue
            existing_cols = {col["name"] for col in inspector.get_columns(table_name)}
            for col_name, col_ddl in specs:
                if col_name in existing_cols:
                    continue
                if dialect == "postgresql":
                    conn.execute(
                        text(
                            f"ALTER TABLE {table_name} ADD COLUMN IF NOT EXISTS {col_name} {col_ddl}"
                        )
                    )
                else:
                    conn.execute(
                        text(f"ALTER TABLE {table_name} ADD COLUMN {col_name} {col_ddl}")
                    )

        # Backfill legacy paise/boolean columns into active rupee/boolean columns if present.
        if "goals" in existing_tables:
            goal_cols = {col["name"] for col in inspector.get_columns("goals")}
            if "target_amount_paise" in goal_cols:
                conn.execute(
                    text(
                        "UPDATE goals SET target_amount = target_amount_paise / 100.0 "
                        "WHERE target_amount = 0 AND target_amount_paise IS NOT NULL AND target_amount_paise > 0"
                    )
                )
            if "saved_amount_paise" in goal_cols:
                conn.execute(
                    text(
                        "UPDATE goals SET saved_amount = saved_amount_paise / 100.0 "
                        "WHERE saved_amount = 0 AND saved_amount_paise IS NOT NULL AND saved_amount_paise > 0"
                    )
                )
            if "monthly_contribution_paise" in goal_cols:
                conn.execute(
                    text(
                        "UPDATE goals SET monthly_contribution = monthly_contribution_paise / 100.0 "
                        "WHERE monthly_contribution = 0 AND monthly_contribution_paise IS NOT NULL AND monthly_contribution_paise > 0"
                    )
                )
            if "is_active" in goal_cols:
                conn.execute(
                    text(
                        "UPDATE goals SET active = is_active WHERE is_active IS NOT NULL"
                    )
                )

        if "profiles" in existing_tables:
            prof_cols = {col["name"] for col in inspector.get_columns("profiles")}
            for target_col, paise_col in (
                ("monthly_income", "monthly_income_paise"),
                ("hourly_earnings", "hourly_earnings_paise"),
                ("discretionary_budget", "discretionary_budget_paise"),
                ("essential_expenses", "essential_expenses_paise"),
                ("small_spend_total", "small_spend_total_paise"),
            ):
                if paise_col in prof_cols:
                    conn.execute(
                        text(
                            f"UPDATE profiles SET {target_col} = {paise_col} / 100.0 "
                            f"WHERE {target_col} = 0 AND {paise_col} IS NOT NULL AND {paise_col} > 0"
                        )
                    )
            if "daily_spend_count" in prof_cols:
                conn.execute(
                    text(
                        "UPDATE profiles SET spends_per_day = daily_spend_count "
                        "WHERE spends_per_day = 0 AND daily_spend_count IS NOT NULL AND daily_spend_count > 0"
                    )
                )


def init_db():
    try:
        from backend.db import models  # noqa: F401
    except ImportError:
        from db import models  # noqa: F401

    Base.metadata.create_all(bind=engine)
    _reconcile_legacy_schema(engine)
