from calendar import monthrange
from collections import defaultdict
from datetime import date

from sqlalchemy.orm import Session

from app.models.budget_limit import BudgetLimit
from app.models.expense import ExpenseCategory, ExpenseEntry
from app.models.income import IncomeEntry
from app.schemas.dashboard import (
    CategoryBreakdownItem,
    DashboardSummary,
    MonthlyTrendItem,
    Rule503020,
)

NEEDS_CATEGORIES = {
    ExpenseCategory.HOUSING.value,
    ExpenseCategory.FOOD.value,
    ExpenseCategory.TRANSPORT.value,
    ExpenseCategory.HEALTH.value,
}

WANTS_CATEGORIES = {
    ExpenseCategory.ENTERTAINMENT.value,
    ExpenseCategory.SUBSCRIPTIONS.value,
    ExpenseCategory.OTHER.value,
}


def parse_month_bounds(month: str) -> tuple[date, date]:
    """Parse 'YYYY-MM' into (start_date, end_date)."""
    year_str, month_str = month.split("-")
    year, month_num = int(year_str), int(month_str)
    last_day = monthrange(year, month_num)[1]
    return date(year, month_num, 1), date(year, month_num, last_day)


def shift_month(month: str, delta: int) -> str:
    year_str, month_str = month.split("-")
    total = int(year_str) * 12 + (int(month_str) - 1) + delta
    new_year, new_month = divmod(total, 12)
    return f"{new_year:04d}-{new_month + 1:02d}"


def build_dashboard_summary(db: Session, user_id: int, month: str) -> DashboardSummary:
    start_date, end_date = parse_month_bounds(month)

    incomes = (
        db.query(IncomeEntry)
        .filter(
            IncomeEntry.user_id == user_id,
            IncomeEntry.entry_date >= start_date,
            IncomeEntry.entry_date <= end_date,
        )
        .all()
    )
    expenses = (
        db.query(ExpenseEntry)
        .filter(
            ExpenseEntry.user_id == user_id,
            ExpenseEntry.entry_date >= start_date,
            ExpenseEntry.entry_date <= end_date,
        )
        .all()
    )
    budget_limits = (
        db.query(BudgetLimit)
        .filter(BudgetLimit.user_id == user_id)
        .all()
    )
    limit_map = {b.category: float(b.monthly_limit) for b in budget_limits}

    total_income = round(sum(float(i.amount) for i in incomes), 2)
    total_expenses = round(sum(float(e.amount) for e in expenses), 2)
    savings_amount = round(total_income - total_expenses, 2)
    savings_rate_pct = round((savings_amount / total_income) * 100, 1) if total_income > 0 else 0.0

    category_totals: dict[str, float] = defaultdict(float)
    for exp in expenses:
        category_totals[exp.category] += float(exp.amount)

    needs_amount = round(sum(amt for cat, amt in category_totals.items() if cat in NEEDS_CATEGORIES), 2)
    wants_amount = round(sum(amt for cat, amt in category_totals.items() if cat in WANTS_CATEGORIES), 2)

    needs_pct = round((needs_amount / total_income) * 100, 1) if total_income > 0 else 0.0
    wants_pct = round((wants_amount / total_income) * 100, 1) if total_income > 0 else 0.0
    savings_pct = round((savings_amount / total_income) * 100, 1) if total_income > 0 else 0.0

    categories: list[CategoryBreakdownItem] = []
    alerts: list[str] = []

    for cat in ExpenseCategory:
        amount = round(category_totals.get(cat.value, 0.0), 2)
        budget_limit = limit_map.get(cat.value)
        is_over = budget_limit is not None and amount > budget_limit
        if is_over and budget_limit is not None:
            over_by = round(amount - budget_limit, 2)
            alerts.append(f"{cat.value} exceeded its budget limit by {over_by:,.2f} ({amount:,.2f} / {budget_limit:,.2f}).")

        categories.append(
            CategoryBreakdownItem(
                category=cat.value,
                amount=amount,
                share_of_expenses_pct=round((amount / total_expenses) * 100, 1) if total_expenses > 0 else 0.0,
                share_of_income_pct=round((amount / total_income) * 100, 1) if total_income > 0 else 0.0,
                budget_limit=budget_limit,
                is_over_budget=is_over,
            )
        )

    categories.sort(key=lambda item: item.amount, reverse=True)

    if total_income > 0 and savings_amount < 0:
        alerts.insert(0, f"You are spending {abs(savings_amount):,.2f} more than your income this month.")
    elif total_income > 0 and savings_rate_pct < 20:
        alerts.append(f"Savings rate is {savings_rate_pct}%, below the 20% benchmark of the 50/30/20 rule.")

    return DashboardSummary(
        month=month,
        total_income=total_income,
        total_expenses=total_expenses,
        savings_amount=savings_amount,
        savings_rate_pct=savings_rate_pct,
        income_count=len(incomes),
        expense_count=len(expenses),
        rule_50_30_20=Rule503020(
            needs_amount=needs_amount,
            needs_pct=needs_pct,
            wants_amount=wants_amount,
            wants_pct=wants_pct,
            savings_amount=savings_amount,
            savings_pct=savings_pct,
        ),
        categories=categories,
        alerts=alerts,
    )


def build_monthly_trend(db: Session, user_id: int, end_month: str, months: int = 6) -> list[MonthlyTrendItem]:
    items: list[MonthlyTrendItem] = []
    for offset in range(-(months - 1), 1):
        m = shift_month(end_month, offset)
        start_date, end_date = parse_month_bounds(m)
        label = start_date.strftime("%b %Y")

        income_sum = sum(
            float(i.amount)
            for i in db.query(IncomeEntry.amount)
            .filter(
                IncomeEntry.user_id == user_id,
                IncomeEntry.entry_date >= start_date,
                IncomeEntry.entry_date <= end_date,
            )
            .all()
        )
        expense_sum = sum(
            float(e.amount)
            for e in db.query(ExpenseEntry.amount)
            .filter(
                ExpenseEntry.user_id == user_id,
                ExpenseEntry.entry_date >= start_date,
                ExpenseEntry.entry_date <= end_date,
            )
            .all()
        )

        income_sum = round(income_sum, 2)
        expense_sum = round(expense_sum, 2)
        savings = round(income_sum - expense_sum, 2)
        rate = round((savings / income_sum) * 100, 1) if income_sum > 0 else 0.0

        items.append(
            MonthlyTrendItem(
                month=m,
                label=label,
                income=income_sum,
                expenses=expense_sum,
                savings=savings,
                savings_rate_pct=rate,
            )
        )
    return items
