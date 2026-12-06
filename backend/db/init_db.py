from backend.db.session import engine
from backend.db.base import Base
import backend.db.models  # noqa: F401 - register all models on Base.metadata


def init_db() -> None:
    Base.metadata.create_all(bind=engine)


if __name__ == "__main__":
    init_db()
    print("Database tables created")
