from backend.db.session import engine
from backend.db.base import Base
from backend.db.models import DecisionLog

Base.metadata.create_all(bind=engine)
print("Database tables created")
