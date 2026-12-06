from fastapi import APIRouter, Depends
from fastapi.security import HTTPBearer
from sqlalchemy.orm import Session

from backend.core.dependencies import get_current_user
from backend.db.repository import get_profile, upsert_profile
from backend.db.session import get_db
from backend.schemas.common import Persona
from backend.schemas.profile import ProfileResponse, ProfileUpdateRequest

security = HTTPBearer()

router = APIRouter(
    prefix="/profile",
    tags=["Profile"],
    dependencies=[Depends(security)],
)


@router.get("", response_model=ProfileResponse)
@router.get("/", response_model=ProfileResponse)
def read_profile(
    user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = get_profile(db, user["user_id"])
    if profile is None:
        return ProfileResponse(
            monthly_income_paise=0,
            hourly_income_paise=0,
            persona=Persona.ASPIRANT,
            active_goal_id=None,
            goal_active=False,
            daily_spend_count=0,
            monthly_micro_spend_total_paise=0,
        )

    return ProfileResponse(
        monthly_income_paise=profile.monthly_income_paise,
        hourly_income_paise=profile.hourly_income_paise,
        persona=Persona(profile.persona),
        active_goal_id=str(profile.active_goal_id) if profile.active_goal_id else None,
        goal_active=profile.goal_active,
        daily_spend_count=profile.daily_spend_count,
        monthly_micro_spend_total_paise=profile.monthly_micro_spend_total_paise,
    )


@router.patch("", response_model=ProfileResponse)
@router.patch("/", response_model=ProfileResponse)
def update_user_profile(
    payload: ProfileUpdateRequest,
    user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    updates = payload.model_dump(exclude_unset=True)
    if "persona" in updates and updates["persona"] is not None:
        updates["persona"] = updates["persona"].value

    profile = upsert_profile(db, user["user_id"], updates)
    return ProfileResponse(
        monthly_income_paise=profile.monthly_income_paise,
        hourly_income_paise=profile.hourly_income_paise,
        persona=Persona(profile.persona),
        active_goal_id=str(profile.active_goal_id) if profile.active_goal_id else None,
        goal_active=profile.goal_active,
        daily_spend_count=profile.daily_spend_count,
        monthly_micro_spend_total_paise=profile.monthly_micro_spend_total_paise,
    )
