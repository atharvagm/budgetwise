from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_db
from app.models.budget_limit import BudgetLimit
from app.models.user import User
from app.schemas.finance import BudgetLimitOut, BudgetLimitUpsert

router = APIRouter(prefix="/api/budgets", tags=["Budget Limits"])


@router.get("", response_model=list[BudgetLimitOut])
def list_budget_limits(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(BudgetLimit)
        .filter(BudgetLimit.user_id == current_user.id)
        .order_by(BudgetLimit.category.asc())
        .all()
    )


@router.put("", response_model=BudgetLimitOut)
def upsert_budget_limit(
    payload: BudgetLimitUpsert,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    existing = (
        db.query(BudgetLimit)
        .filter(
            BudgetLimit.user_id == current_user.id,
            BudgetLimit.category == payload.category.value,
        )
        .first()
    )
    if existing:
        existing.monthly_limit = payload.monthly_limit
        db.commit()
        db.refresh(existing)
        return existing

    budget = BudgetLimit(
        user_id=current_user.id,
        category=payload.category.value,
        monthly_limit=payload.monthly_limit,
    )
    db.add(budget)
    db.commit()
    db.refresh(budget)
    return budget


@router.delete("/{category}", status_code=status.HTTP_204_NO_CONTENT)
def delete_budget_limit(
    category: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    existing = (
        db.query(BudgetLimit)
        .filter(BudgetLimit.user_id == current_user.id, BudgetLimit.category == category)
        .first()
    )
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Budget limit not found.")
    db.delete(existing)
    db.commit()
