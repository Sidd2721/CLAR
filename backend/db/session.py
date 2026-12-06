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


def init_db():
    try:
        from backend.db import models  # noqa: F401
    except ImportError:
        from db import models  # noqa: F401

    Base.metadata.create_all(bind=engine)
