from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_db
from app.models.income import IncomeEntry
from app.models.user import User
from app.schemas.finance import IncomeCreate, IncomeOut, IncomeUpdate
from app.services.analytics import parse_month_bounds

router = APIRouter(prefix="/api/incomes", tags=["Incomes"])


@router.get("", response_model=list[IncomeOut])
def list_incomes(
    month: str | None = Query(default=None, pattern=r"^\d{4}-\d{2}$"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(IncomeEntry).filter(IncomeEntry.user_id == current_user.id)
    if month:
        start_date, end_date = parse_month_bounds(month)
        query = query.filter(IncomeEntry.entry_date >= start_date, IncomeEntry.entry_date <= end_date)
    return query.order_by(IncomeEntry.entry_date.desc(), IncomeEntry.id.desc()).all()


@router.post("", response_model=IncomeOut, status_code=status.HTTP_201_CREATED)
def create_income(
    payload: IncomeCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = IncomeEntry(
        user_id=current_user.id,
        source=payload.source.strip(),
        amount=payload.amount,
        entry_date=payload.entry_date,
        notes=payload.notes.strip() if payload.notes else None,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.put("/{income_id}", response_model=IncomeOut)
def update_income(
    income_id: int,
    payload: IncomeUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = (
        db.query(IncomeEntry)
        .filter(IncomeEntry.id == income_id, IncomeEntry.user_id == current_user.id)
        .first()
    )
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Income entry not found.")

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if isinstance(value, str):
            value = value.strip() or None if field == "notes" else value.strip()
        setattr(entry, field, value)

    db.commit()
    db.refresh(entry)
    return entry


@router.delete("/{income_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_income(
    income_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = (
        db.query(IncomeEntry)
        .filter(IncomeEntry.id == income_id, IncomeEntry.user_id == current_user.id)
        .first()
    )
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Income entry not found.")

    db.delete(entry)
    db.commit()
