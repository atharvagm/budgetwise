from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.expense import ExpenseCategory


class IncomeCreate(BaseModel):
    source: str = Field(..., min_length=1, max_length=120)
    amount: Decimal = Field(..., gt=0, max_digits=12, decimal_places=2)
    entry_date: date
    notes: str | None = Field(default=None, max_length=500)


class IncomeUpdate(BaseModel):
    source: str | None = Field(default=None, min_length=1, max_length=120)
    amount: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    entry_date: date | None = None
    notes: str | None = Field(default=None, max_length=500)


class IncomeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    source: str
    amount: float
    entry_date: date
    notes: str | None
    created_at: datetime


class ExpenseCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)
    category: ExpenseCategory
    amount: Decimal = Field(..., gt=0, max_digits=12, decimal_places=2)
    entry_date: date
    notes: str | None = Field(default=None, max_length=500)


class ExpenseUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=120)
    category: ExpenseCategory | None = None
    amount: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    entry_date: date | None = None
    notes: str | None = Field(default=None, max_length=500)


class ExpenseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    category: str
    amount: float
    entry_date: date
    notes: str | None
    created_at: datetime


class BudgetLimitUpsert(BaseModel):
    category: ExpenseCategory
    monthly_limit: Decimal = Field(..., gt=0, max_digits=12, decimal_places=2)


class BudgetLimitOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    category: str
    monthly_limit: float
