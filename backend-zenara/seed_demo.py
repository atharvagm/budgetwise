from datetime import date
from decimal import Decimal

from app.core.security import hash_password
from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.models.budget_limit import BudgetLimit
from app.models.expense import ExpenseCategory, ExpenseEntry
from app.models.income import IncomeEntry
from app.models.user import User


def seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        user = db.query(User).first()
        if not user:
            user = User(
                full_name="Demo User",
                email="demo@budgetwise.com",
                hashed_password=hash_password("Demo@1234"),
            )
            db.add(user)
            db.commit()
            db.refresh(user)
            print(f"Created user: {user.email} (password: Demo@1234)")
        else:
            print(f"Seeding data for existing user: {user.email}")

        # Avoid duplicating seed if data already exists for this user
        if db.query(IncomeEntry).filter(IncomeEntry.user_id == user.id).count() > 0:
            print("User already has income entries; skipping duplicate seed.")
            return

        monthly_data = [
            (2026, 7, 118000, 12000, 28000, 13200, 5400, 4800, 2200, 2800, 3500),
            (2026, 8, 118000, 8000, 28000, 14500, 6100, 5200, 1800, 2800, 4100),
            (2026, 9, 120000, 15000, 28000, 15100, 5800, 6400, 3200, 3100, 2900),
            (2026, 10, 120000, 10000, 28000, 16800, 6300, 7200, 2500, 3100, 4800),
            (2026, 11, 125000, 14000, 28000, 15900, 6900, 5500, 2900, 3200, 3700),
            (2026, 12, 125000, 18000, 28000, 18500, 6800, 6200, 2400, 3200, 4300),
        ]

        for year, month, salary, bonus, housing, food, transport, ent, health, subs, other in monthly_data:
            db.add(IncomeEntry(user_id=user.id, source="Monthly Salary", amount=Decimal(salary), entry_date=date(year, month, 1), notes="Primary employer payroll"))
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

        limits = [
            (ExpenseCategory.HOUSING.value, 30000),
            (ExpenseCategory.FOOD.value, 15000),
            (ExpenseCategory.TRANSPORT.value, 8000),
            (ExpenseCategory.ENTERTAINMENT.value, 7000),
            (ExpenseCategory.HEALTH.value, 5000),
            (ExpenseCategory.SUBSCRIPTIONS.value, 4000),
            (ExpenseCategory.OTHER.value, 6000),
        ]
        for cat, lim in limits:
            existing = db.query(BudgetLimit).filter(BudgetLimit.user_id == user.id, BudgetLimit.category == cat).first()
            if not existing:
                db.add(BudgetLimit(user_id=user.id, category=cat, monthly_limit=Decimal(lim)))

        db.commit()
        print("Seeded 6 months of realistic income, expenses, and budget limits.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
