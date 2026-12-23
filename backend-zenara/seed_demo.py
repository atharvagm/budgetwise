from datetime import date
from decimal import Decimal

from app.core.security import hash_password
from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.models.budget_limit import BudgetLimit
from app.models.expense import ExpenseCategory, ExpenseEntry
from app.models.income import IncomeEntry
from app.models.user import User

MONTHLY_DATA = [
    (2026, 7, 118000, 12000, 28000, 13200, 5400, 4800, 2200, 2800, 3500),
    (2026, 8, 95000, 5000, 28000, 14800, 6800, 8200, 4200, 3800, 14000),
    (2026, 9, 98000, 4000, 28000, 15600, 7400, 9500, 6500, 3900, 15800),
    (2026, 10, 92000, 0, 28000, 21500, 12400, 14800, 11500, 4200, 13800),
    (2026, 11, 125000, 14000, 28000, 15900, 6900, 5500, 2900, 3200, 3700),
    (2026, 12, 125000, 18000, 28000, 18500, 6800, 6200, 2400, 3200, 4300),
]

LIMITS = [
    (ExpenseCategory.HOUSING.value, 30000),
    (ExpenseCategory.FOOD.value, 15000),
    (ExpenseCategory.TRANSPORT.value, 8000),
    (ExpenseCategory.ENTERTAINMENT.value, 7000),
    (ExpenseCategory.HEALTH.value, 5000),
    (ExpenseCategory.SUBSCRIPTIONS.value, 4000),
    (ExpenseCategory.OTHER.value, 6000),
]


def _seed_user(db, full_name: str, email: str, reset: bool = False) -> None:
    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            full_name=full_name,
            email=email,
            hashed_password=hash_password("Demo@1234"),
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    elif reset:
        db.query(IncomeEntry).filter(IncomeEntry.user_id == user.id).delete()
        db.query(ExpenseEntry).filter(ExpenseEntry.user_id == user.id).delete()
        db.query(BudgetLimit).filter(BudgetLimit.user_id == user.id).delete()
        db.commit()
    else:
        if db.query(IncomeEntry).filter(IncomeEntry.user_id == user.id).count() > 0:
            return

    for year, month, salary, bonus, housing, food, transport, ent, health, subs, other in MONTHLY_DATA:
        db.add(IncomeEntry(user_id=user.id, source="Monthly Salary", amount=Decimal(salary), entry_date=date(year, month, 1), notes="Primary employer payroll"))
        if bonus > 0:
            db.add(IncomeEntry(user_id=user.id, source="Freelance / Bonus", amount=Decimal(bonus), entry_date=date(year, month, 15), notes="Side consulting project"))

        expenses = [
            ("Apartment Rent", ExpenseCategory.HOUSING.value, housing, 2),
            ("Groceries & Dining Out", ExpenseCategory.FOOD.value, food, 8),
            ("Fuel & Metro Pass", ExpenseCategory.TRANSPORT.value, transport, 11),
            ("Movies & Weekend Outings", ExpenseCategory.ENTERTAINMENT.value, ent, 14),
            ("Gym & Pharmacy", ExpenseCategory.HEALTH.value, health, 18),
            ("Netflix, Spotify & Cloud", ExpenseCategory.SUBSCRIPTIONS.value, subs, 20),
            ("Shopping & Misc", ExpenseCategory.OTHER.value, other, 22),
        ]
        for title, cat, amt, day in expenses:
            db.add(ExpenseEntry(user_id=user.id, title=title, category=cat, amount=Decimal(amt), entry_date=date(year, month, day)))

    for cat, lim in LIMITS:
        db.add(BudgetLimit(user_id=user.id, category=cat, monthly_limit=Decimal(lim)))

    db.commit()


def seed_if_empty() -> None:
    """Auto-seed demo users on startup (for Render/fresh deployments)."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        _seed_user(db, "Demo User", "demo@budgetwise.com", reset=False)
        _seed_user(db, "Demo User 2", "demo2@budgetwise.com", reset=False)
    finally:
        db.close()


def seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        _seed_user(db, "Demo User", "demo@budgetwise.com", reset=True)
        _seed_user(db, "Demo User 2", "demo2@budgetwise.com", reset=True)
        print("Seeded 6 months covering Positive (Jul, Nov, Dec), Normal (Aug, Sep), and Negative (Oct) scenarios.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
