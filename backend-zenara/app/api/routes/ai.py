from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_db
from app.models.user import User
from app.schemas.ai import AIHealthCheckResponse
from app.services.analytics import build_dashboard_summary
from app.services.llm_service import generate_health_check

router = APIRouter(prefix="/api/ai", tags=["AI Financial Health Check"])


def _default_month() -> str:
    today = date.today()
    return f"{today.year:04d}-{today.month:02d}"


@router.post("/health-check", response_model=AIHealthCheckResponse)
def run_health_check(
    month: str = Query(default_factory=_default_month, pattern=r"^\d{4}-\d{2}$"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    summary = build_dashboard_summary(db, current_user.id, month)
    return generate_health_check(summary)
