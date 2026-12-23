from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_db
from app.models.expense import ExpenseCategory, ExpenseEntry
from app.models.user import User
from app.schemas.finance import ExpenseCreate, ExpenseOut, ExpenseUpdate
from app.services.analytics import parse_month_bounds

router = APIRouter(prefix="/api/expenses", tags=["Expenses"])


@router.get("", response_model=list[ExpenseOut])
def list_expenses(
    month: str | None = Query(default=None, pattern=r"^\d{4}-\d{2}$"),
    category: ExpenseCategory | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(ExpenseEntry).filter(ExpenseEntry.user_id == current_user.id)
    if month:
        start_date, end_date = parse_month_bounds(month)
        query = query.filter(ExpenseEntry.entry_date >= start_date, ExpenseEntry.entry_date <= end_date)
    if category:
        query = query.filter(ExpenseEntry.category == category.value)
    return query.order_by(ExpenseEntry.entry_date.desc(), ExpenseEntry.id.desc()).all()


@router.post("", response_model=ExpenseOut, status_code=status.HTTP_201_CREATED)
def create_expense(
    payload: ExpenseCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = ExpenseEntry(
        user_id=current_user.id,
        title=payload.title.strip(),
        category=payload.category.value,
        amount=payload.amount,
        entry_date=payload.entry_date,
        notes=payload.notes.strip() if payload.notes else None,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.put("/{expense_id}", response_model=ExpenseOut)
def update_expense(
    expense_id: int,
    payload: ExpenseUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = (
        db.query(ExpenseEntry)
        .filter(ExpenseEntry.id == expense_id, ExpenseEntry.user_id == current_user.id)
        .first()
    )
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Expense entry not found.")

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field == "category" and value is not None:
            value = value.value
        elif isinstance(value, str):
            value = value.strip() or None if field == "notes" else value.strip()
        setattr(entry, field, value)

    db.commit()
    db.refresh(entry)
    return entry


@router.delete("/{expense_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_expense(
    expense_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = (
        db.query(ExpenseEntry)
        .filter(ExpenseEntry.id == expense_id, ExpenseEntry.user_id == current_user.id)
        .first()
    )
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Expense entry not found.")

    db.delete(entry)
    db.commit()
