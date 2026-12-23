import csv
import io
from datetime import date

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_db
from app.models.expense import ExpenseEntry
from app.models.income import IncomeEntry
from app.models.user import User
from app.schemas.dashboard import DashboardSummary, TrendResponse
from app.services.analytics import build_dashboard_summary, build_monthly_trend, parse_month_bounds

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


def _default_month() -> str:
    today = date.today()
    return f"{today.year:04d}-{today.month:02d}"


@router.get("/summary", response_model=DashboardSummary)
def get_summary(
    month: str = Query(default_factory=_default_month, pattern=r"^\d{4}-\d{2}$"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return build_dashboard_summary(db, current_user.id, month)


@router.get("/trend", response_model=TrendResponse)
def get_trend(
    month: str = Query(default_factory=_default_month, pattern=r"^\d{4}-\d{2}$"),
    months: int = Query(default=6, ge=2, le=12),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    items = build_monthly_trend(db, current_user.id, month, months)
    return TrendResponse(items=items)


@router.get("/export-csv")
def export_csv(
    month: str = Query(default_factory=_default_month, pattern=r"^\d{4}-\d{2}$"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    start_date, end_date = parse_month_bounds(month)
    incomes = (
        db.query(IncomeEntry)
        .filter(
            IncomeEntry.user_id == current_user.id,
            IncomeEntry.entry_date >= start_date,
            IncomeEntry.entry_date <= end_date,
        )
        .order_by(IncomeEntry.entry_date.asc())
        .all()
    )
    expenses = (
        db.query(ExpenseEntry)
        .filter(
            ExpenseEntry.user_id == current_user.id,
            ExpenseEntry.entry_date >= start_date,
            ExpenseEntry.entry_date <= end_date,
        )
        .order_by(ExpenseEntry.entry_date.asc())
        .all()
    )

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["Type", "Date", "Title/Source", "Category", "Amount", "Notes"])
    for inc in incomes:
        writer.writerow(["Income", inc.entry_date.isoformat(), inc.source, "Income", f"{float(inc.amount):.2f}", inc.notes or ""])
    for exp in expenses:
        writer.writerow(["Expense", exp.entry_date.isoformat(), exp.title, exp.category, f"{float(exp.amount):.2f}", exp.notes or ""])

    buffer.seek(0)
    filename = f"budgetwise-{month}.csv"
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
