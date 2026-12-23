# BudgetWise — Personal Financial Planning

Full-stack personal finance web app built for the **Zenara Technologies — Adwizr** interview assignment using **React + TypeScript (Vite)** on the frontend, **FastAPI + SQLAlchemy + PostgreSQL** on the backend, **JWT authentication**, and a **multi-provider LLM fallback chain** (`Gemini → OpenAI → Anthropic → Mistral → Local 50/30/20 Rules Fallback`).

## Features

- **JWT Auth:** Signup, login, and protected routes with bcrypt password hashing.
- **Income Management:** Add, edit, and delete monthly income entries.
- **Expense Management:** Add, edit, and delete expenses across `Housing`, `Food`, `Transport`, `Entertainment`, `Health`, `Subscriptions`, and `Other` (with category filtering).
- **Financial Dashboard:**
  - KPI cards: Total Income, Total Expenses, Net Savings, Savings Rate (`%`)
  - 6-month Income vs. Expenses bar chart (month-over-month trend)
  - Category breakdown donut chart
  - **50/30/20 rule** tracker (Needs ≤ 50%, Wants ≤ 30%, Savings ≥ 20%)
- **Category Budget Limits:** Set monthly caps per category with visual over-budget alerts.
- **AI Financial Health Check:** Calls configured LLM providers with the user's actual numbers and returns **3 specific, personalised recommendations** with insight, action, and impact.
- **CSV Export:** Download the selected month's income and expense entries as a CSV file.
- **Responsive UI:** Works cleanly on desktop and mobile screens.

## Project Structure

```text
zenara/
├── backend-zenara/              # FastAPI backend
│   ├── app/
│   │   ├── api/routes/          # auth, incomes, expenses, budgets, dashboard, ai
│   │   ├── core/                # config, security (bcrypt/JWT), dependencies
│   │   ├── db/                  # SQLAlchemy Base & session
│   │   ├── models/              # User, IncomeEntry, ExpenseEntry, BudgetLimit
│   │   ├── schemas/             # Pydantic request/response models
│   │   ├── services/            # analytics (50/30/20, trends), llm_service (fallback chain)
│   │   └── main.py              # FastAPI app entrypoint
│   ├── .env.example
│   └── requirements.txt
└── front-end-zenara/            # React + Vite + TypeScript frontend
    ├── src/
    │   ├── api/client.ts        # Typed REST API client
    │   ├── components/          # AuthPage, DashboardView, IncomesView, ExpensesView, BudgetsView
    │   ├── context/AuthContext.tsx
    │   ├── styles/index.css
    │   ├── utils/format.ts
    │   ├── types.ts
    │   └── App.tsx
    ├── .env.example
    └── package.json
```

## Setup Instructions

### 1. PostgreSQL Database
Create a local PostgreSQL database named `budgetwise`:
```sql
CREATE DATABASE budgetwise;
```

### 2. Backend (`backend-zenara/`)
```bash
cd backend-zenara
# Activate existing venv (Windows PowerShell)
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
# Edit .env with your PostgreSQL URL, JWT_SECRET_KEY, and at least one LLM API key

uvicorn app.main:app --reload --port 8000
```
API docs will be available at `http://127.0.0.1:8000/docs`.

### 3. Frontend (`front-end-zenara/`)
```bash
cd front-end-zenara
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. Vite proxies `/api` requests to `http://127.0.0.1:8000`.

## Environment Variables (`backend-zenara/.env`)

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (`postgresql+psycopg2://...`) |
| `JWT_SECRET_KEY` | Secret key used to sign JWT tokens |
| `JWT_ALGORITHM` | Defaults to `HS256` |
| `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` | Token expiry in minutes (default `1440`) |
| `CORS_ORIGINS` | Allowed frontend origins (comma-separated) |
| `GEMINI_API_KEY` / `GEMINI_MODEL` | Primary LLM provider (optional) |
| `OPENAI_API_KEY` / `OPENAI_MODEL` | 1st fallback LLM provider (optional) |
| `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` | 2nd fallback LLM provider (optional) |
| `MISTRAL_API_KEY` / `MISTRAL_MODEL` | 3rd fallback LLM provider (optional) |

If no LLM API keys are set (or all configured providers fail/rate-limit), the app transparently falls back to a **data-driven 50/30/20 local analysis** using the user's real numbers so the demo always works.

## AI Tools Used

- Built with **Antigravity** (AI coding assistant) for scaffolding the modular FastAPI backend, React/TypeScript frontend, 50/30/20 analytics, multi-provider LLM fallback service, and documentation.
