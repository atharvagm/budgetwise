import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  LogOut,
} from 'lucide-react';
import { api } from './api/client';
import { AuthPage } from './components/AuthPage';
import { BrandLogo } from './components/BrandLogo';
import { BudgetsView } from './components/BudgetsView';
import { DashboardView } from './components/DashboardView';
import { ExpensesView } from './components/ExpensesView';
import { IncomesView } from './components/IncomesView';
import { useAuth } from './context/AuthContext';
import type {
  AIHealthCheckResponse,
  DashboardSummary,
  ExpenseEntry,
  IncomeEntry,
  MonthlyTrendItem,
} from './types';
import { formatMonthLabel, getCurrentMonth, shiftMonth } from './utils/format';

type Tab = 'dashboard' | 'incomes' | 'expenses' | 'budgets';

export function App() {
  const { user, loading: authLoading, logout } = useAuth();
  const [tab, setTab] = useState<Tab>('dashboard');
  const [month, setMonth] = useState(getCurrentMonth());
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [trend, setTrend] = useState<MonthlyTrendItem[]>([]);
  const [incomes, setIncomes] = useState<IncomeEntry[]>([]);
  const [expenses, setExpenses] = useState<ExpenseEntry[]>([]);
  const [aiResult, setAiResult] = useState<AIHealthCheckResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState('');
  const monthInputRef = useRef<HTMLInputElement>(null);

  const loadMonthData = useCallback(async () => {
    if (!user) return;
    setError('');
    try {
      const [sumRes, trendRes, incRes, expRes] = await Promise.all([
        api.getSummary(month),
        api.getTrend(month, 6),
        api.listIncomes(month),
        api.listExpenses(month),
      ]);
      setSummary(sumRes);
      setTrend(trendRes.items);
      setIncomes(incRes);
      setExpenses(expRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load financial data.');
    }
  }, [month, user]);

  useEffect(() => {
    setAiResult(null);
    loadMonthData();
  }, [loadMonthData]);

  const handleRunAI = async () => {
    setAiLoading(true);
    setError('');
    try {
      const result = await api.runHealthCheck(month);
      setAiResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI health check failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      await api.exportCsv(month);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CSV export failed.');
    }
  };

  if (authLoading) {
    return (
      <div className="auth-page">
        <div className="bento-card">Loading BudgetWise...</div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  const navItems: { id: Tab; label: string }[] = [
    { id: 'dashboard', label: 'Overview' },
    { id: 'incomes', label: 'Income' },
    { id: 'expenses', label: 'Transactions' },
    { id: 'budgets', label: 'Budgets' },
  ];

  const initials = user.full_name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="topnav-shell">
      {/* Sleek Top Navigation Bar matching Bento concept */}
      <header className="bento-topnav">
        <div className="bento-topnav-inner">
          <div className="brand-row" style={{ marginBottom: 0 }}>
            <BrandLogo size={32} />
            <span className="bento-brand-text">BudgetWise</span>
          </div>

          <nav className="bento-pill-nav" aria-label="Main navigation">
            {navItems.map((item) => (
              <button
                key={item.id}
                className={`bento-pill-tab ${tab === item.id ? 'active' : ''}`}
                onClick={() => setTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="bento-topnav-right">
            <div className="month-picker bento-month-pill">
              <button
                type="button"
                className="month-nav-btn"
                aria-label="Previous month"
                onClick={() => setMonth((m) => shiftMonth(m, -1))}
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                className="month-label-trigger"
                title="Click to pick a month"
                onClick={() => {
                  const el = monthInputRef.current;
                  if (!el) return;
                  if (typeof el.showPicker === 'function') {
                    el.showPicker();
                  } else {
                    el.click();
                  }
                }}
              >
                <span>{formatMonthLabel(month)}</span>
                <input
                  ref={monthInputRef}
                  type="month"
                  value={month}
                  onChange={(e) => {
                    if (e.target.value) setMonth(e.target.value);
                  }}
                  className="month-hidden-input"
                  aria-label="Select month"
                  tabIndex={-1}
                />
              </button>
              <button
                type="button"
                className="month-nav-btn"
                aria-label="Next month"
                onClick={() => setMonth((m) => shiftMonth(m, 1))}
              >
                <ChevronRight size={15} />
              </button>
            </div>

            <button
              className="bento-icon-action"
              title="Export CSV"
              onClick={handleExportCsv}
            >
              <Download size={16} />
            </button>

            <button
              className="bento-icon-action"
              title="Sign Out"
              onClick={logout}
            >
              <LogOut size={16} />
            </button>

            <div className="bento-avatar" title={`${user.full_name} (${user.email})`}>
              {initials}
            </div>
          </div>
        </div>
      </header>

      <main className="bento-canvas">
        {error && <div className="error-banner">{error}</div>}

        {tab === 'dashboard' && (
          <DashboardView
            summary={summary}
            trend={trend}
            aiResult={aiResult}
            aiLoading={aiLoading}
            onRunAI={handleRunAI}
          />
        )}
        {tab === 'incomes' && (
          <IncomesView incomes={incomes} month={month} onChanged={loadMonthData} />
        )}
        {tab === 'expenses' && (
          <ExpensesView expenses={expenses} month={month} onChanged={loadMonthData} />
        )}
        {tab === 'budgets' && (
          <BudgetsView summary={summary} onChanged={loadMonthData} />
        )}
      </main>
    </div>
  );
}
