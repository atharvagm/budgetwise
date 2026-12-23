from pydantic import BaseModel


class CategoryBreakdownItem(BaseModel):
    category: str
    amount: float
    share_of_expenses_pct: float
    share_of_income_pct: float
    budget_limit: float | None = None
    is_over_budget: bool = False


class Rule503020(BaseModel):
    needs_amount: float
    needs_pct: float
    wants_amount: float
    wants_pct: float
    savings_amount: float
    savings_pct: float


class DashboardSummary(BaseModel):
    month: str
    total_income: float
    total_expenses: float
    savings_amount: float
    savings_rate_pct: float
    income_count: int
    expense_count: int
    rule_50_30_20: Rule503020
    categories: list[CategoryBreakdownItem]
    alerts: list[str]


class MonthlyTrendItem(BaseModel):
    month: str
    label: str
    income: float
    expenses: float
    savings: float
    savings_rate_pct: float


class TrendResponse(BaseModel):
    items: list[MonthlyTrendItem]
