import uuid
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    TypeDecorator,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import relationship

try:
    from backend.db.base import Base
except ImportError:
    from db.base import Base


class CoercedUUID(TypeDecorator):
    """UUID column type that accepts both uuid.UUID instances and UUID strings."""

    impl = Uuid(as_uuid=True)
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        if isinstance(value, uuid.UUID):
            return value
        return uuid.UUID(str(value))

    def process_result_value(self, value, dialect):
        if value is None:
            return None
        if isinstance(value, uuid.UUID):
            return value
        return uuid.UUID(str(value))


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(CoercedUUID(), primary_key=True, default=uuid.uuid4)
    email = Column(String(320), unique=True, nullable=True, index=True)
    password_hash = Column(String(255), nullable=True)
    name = Column(String(200), nullable=True)
    is_guest = Column(Boolean, nullable=False, default=False)
    google_sub = Column(String(255), unique=True, nullable=True, index=True)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at = Column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    profile = relationship(
        "Profile", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    goals = relationship("Goal", back_populates="user", cascade="all, delete-orphan")
    decisions = relationship(
        "Decision", back_populates="user", cascade="all, delete-orphan"
    )
    decision_logs = relationship(
        "DecisionLog", back_populates="user", cascade="all, delete-orphan"
    )
    decision_feedbacks = relationship(
        "DecisionFeedback", back_populates="user", cascade="all, delete-orphan"
    )
    sandbox_scenarios = relationship(
        "SandboxScenario", back_populates="user", cascade="all, delete-orphan"
    )


class Goal(Base):
    __tablename__ = "goals"

    id = Column(CoercedUUID(), primary_key=True, default=uuid.uuid4)
    user_id = Column(
        CoercedUUID(),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title = Column(String(200), nullable=False, default="Financial Goal")
    target_amount = Column(Float, nullable=False, default=0.0)
    saved_amount = Column(Float, nullable=False, default=0.0)
    monthly_contribution = Column(Float, nullable=False, default=0.0)
    active = Column(Boolean, nullable=False, default=True)
    target_amount_paise = Column(BigInteger, nullable=False, default=0)
    saved_amount_paise = Column(BigInteger, nullable=False, default=0)
    target_date = Column(Date, nullable=True)
    monthly_amount_paise = Column(BigInteger, nullable=False, default=0)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at = Column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    __table_args__ = (
        CheckConstraint("target_amount_paise >= 0", name="ck_goals_target_nonneg"),
        CheckConstraint("saved_amount_paise >= 0", name="ck_goals_saved_nonneg"),
        CheckConstraint("monthly_amount_paise >= 0", name="ck_goals_monthly_nonneg"),
    )

    user = relationship("User", back_populates="goals")


class Profile(Base):
    __tablename__ = "profiles"

    id = Column(CoercedUUID(), primary_key=True, default=uuid.uuid4)
    user_id = Column(
        CoercedUUID(),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )
    monthly_income = Column(Float, nullable=False, default=0.0)
    hourly_earnings = Column(Float, nullable=False, default=0.0)
    monthly_hours = Column(Float, nullable=False, default=160.0)
    discretionary_budget = Column(Float, nullable=False, default=0.0)
    essential_expenses = Column(Float, nullable=False, default=0.0)
    spends_per_day = Column(Integer, nullable=False, default=0)
    small_spend_total = Column(Float, nullable=False, default=0.0)
    persona = Column(String(32), nullable=False, default="aspirant")
    monthly_income_paise = Column(BigInteger, nullable=False, default=0)
    hourly_income_paise = Column(BigInteger, nullable=False, default=0)
    daily_spend_count = Column(Integer, nullable=False, default=0)
    monthly_micro_spend_total_paise = Column(BigInteger, nullable=False, default=0)
    active_goal_id = Column(
        CoercedUUID(),
        ForeignKey("goals.id", ondelete="SET NULL"),
        nullable=True,
    )
    goal_active = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at = Column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    __table_args__ = (
        CheckConstraint("monthly_income_paise >= 0", name="ck_profiles_monthly_nonneg"),
        CheckConstraint("hourly_income_paise >= 0", name="ck_profiles_hourly_nonneg"),
        CheckConstraint("daily_spend_count >= 0", name="ck_profiles_daily_spend_count_nonneg"),
        CheckConstraint(
            "monthly_micro_spend_total_paise >= 0",
            name="ck_profiles_micro_spend_nonneg",
        ),
    )

    user = relationship("User", back_populates="profile")
    active_goal = relationship("Goal", foreign_keys=[active_goal_id])


class Decision(Base):
    __tablename__ = "decisions"

    id = Column(CoercedUUID(), primary_key=True, default=uuid.uuid4)
    user_id = Column(
        CoercedUUID(),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    amount = Column(Float, nullable=False)
    category = Column(String(64), nullable=False)
    is_essential = Column(Boolean, nullable=False, default=False)
    verdict = Column(String(16), nullable=False)
    score = Column(Integer, nullable=False, default=0)
    reasons_json = Column(Text, nullable=False, default="[]")
    sentence = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False, index=True)

    user = relationship("User", back_populates="decisions")
    outcome = relationship(
        "Outcome",
        back_populates="decision",
        uselist=False,
        cascade="all, delete-orphan",
    )


class Outcome(Base):
    __tablename__ = "outcomes"

    decision_id = Column(
        CoercedUUID(),
        ForeignKey("decisions.id", ondelete="CASCADE"),
        primary_key=True,
    )
    status = Column(String(32), nullable=False, default="undecided")
    updated_at = Column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    __table_args__ = (
        CheckConstraint(
            "status IN ('purchased', 'delayed', 'skipped', 'undecided')",
            name="ck_outcomes_status_valid",
        ),
    )

    decision = relationship("Decision", back_populates="outcome")


class DecisionLog(Base):
    __tablename__ = "decision_logs"

    id = Column(CoercedUUID(), primary_key=True, default=uuid.uuid4)
    user_id = Column(
        CoercedUUID(),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    amount_paise = Column(BigInteger, nullable=False)
    category = Column(String(64), nullable=False)
    decision = Column(String(16), nullable=False)
    reasons = Column(JSON, nullable=False)
    planned_date = Column(Date, nullable=True)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False, index=True)

    __table_args__ = (
        CheckConstraint("amount_paise > 0", name="ck_decision_logs_amount_pos"),
        CheckConstraint(
            "decision IN ('ALLOW', 'WARN', 'REFLECT')",
            name="ck_decision_logs_decision_valid",
        ),
    )

    user = relationship("User", back_populates="decision_logs")
    feedback = relationship(
        "DecisionFeedback",
        back_populates="decision_log",
        uselist=False,
        cascade="all, delete-orphan",
    )

    @property
    def amount(self) -> Decimal:
        return Decimal(self.amount_paise) / Decimal(100)


class DecisionFeedback(Base):
    __tablename__ = "decision_feedback"

    id = Column(CoercedUUID(), primary_key=True, default=uuid.uuid4)
    decision_id = Column(
        CoercedUUID(),
        ForeignKey("decision_logs.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )
    user_id = Column(
        CoercedUUID(),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    outcome = Column(String(32), nullable=False, default="undecided")
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at = Column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    __table_args__ = (
        CheckConstraint(
            "outcome IN ('purchased', 'delayed', 'skipped', 'undecided')",
            name="ck_decision_feedback_outcome_valid",
        ),
    )

    decision_log = relationship("DecisionLog", back_populates="feedback")
    user = relationship("User", back_populates="decision_feedbacks")


class SandboxScenario(Base):
    __tablename__ = "sandbox_scenarios"

    id = Column(CoercedUUID(), primary_key=True, default=uuid.uuid4)
    user_id = Column(
        CoercedUUID(),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    kind = Column(String(64), nullable=False, default="simulation")
    inputs_json = Column(Text, nullable=False, default="{}")
    projections_json = Column(Text, nullable=False, default="{}")
    name = Column(String(128), nullable=False, default="Sandbox Scenario")
    amount_paise = Column(BigInteger, nullable=False, default=0)
    category = Column(String(64), nullable=False, default="other")
    decision = Column(String(16), nullable=False, default="ALLOW")
    reasons = Column(JSON, nullable=False, default=list)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)

    __table_args__ = (
        CheckConstraint("amount_paise >= 0", name="ck_sandbox_scenarios_amount_nonneg"),
        CheckConstraint(
            "decision IN ('ALLOW', 'WARN', 'REFLECT')",
            name="ck_sandbox_scenarios_decision_valid",
        ),
    )

    user = relationship("User", back_populates="sandbox_scenarios")


class BenchmarkCache(Base):
    __tablename__ = "benchmark_cache"

    id = Column(CoercedUUID(), primary_key=True, default=uuid.uuid4)
    source = Column(String(64), nullable=False, index=True)
    key = Column(String(128), nullable=False, index=True)
    value = Column(JSON, nullable=False)
    fetched_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False, index=True)

    __table_args__ = (
        UniqueConstraint("source", "key", name="uq_benchmark_cache_source_key"),
    )
