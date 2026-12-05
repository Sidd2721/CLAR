from sqlalchemy import Column, Integer, String, Float, DateTime
from datetime import datetime

from backend.db.session import Base


class DecisionLog(Base):
    __tablename__ = "decision_logs"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(String, index=True, nullable=False)

    decision = Column(String, nullable=False)
    reasons = Column(String, nullable=False)  # Stored as joined text

    amount = Column(Float, nullable=False)
    category = Column(String, nullable=False)

    created_at = Column(DateTime, default=datetime.utcnow)
