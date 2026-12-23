import type {
  AIHealthCheckResponse,
  BudgetLimit,
  DashboardSummary,
  ExpenseCategory,
  ExpenseEntry,
  IncomeEntry,
  MonthlyTrendItem,
  TokenResponse,
  User,
} from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';
const TOKEN_KEY = 'budgetwise_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      (data && (data.detail || data.message)) ||
      `Request failed with status ${response.status}`;
    throw new Error(typeof message === 'string' ? message : JSON.stringify(message));
  }
  return data as T;
}

export const api = {
  // Auth
  signup: (payload: { full_name: string; email: string; password: string }) =>
    request<TokenResponse>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<TokenResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  me: () => request<User>('/api/auth/me'),

  // Incomes
  listIncomes: (month: string) => request<IncomeEntry[]>(`/api/incomes?month=${month}`),
  createIncome: (payload: { source: string; amount: number; entry_date: string; notes?: string }) =>
    request<IncomeEntry>('/api/incomes', { method: 'POST', body: JSON.stringify(payload) }),
  updateIncome: (
    id: number,
    payload: Partial<{ source: string; amount: number; entry_date: string; notes: string }>
  ) =>
    request<IncomeEntry>(`/api/incomes/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteIncome: (id: number) => request<void>(`/api/incomes/${id}`, { method: 'DELETE' }),

  // Expenses
  listExpenses: (month: string, category?: string) => {
    const params = new URLSearchParams({ month });
    if (category) params.set('category', category);
    return request<ExpenseEntry[]>(`/api/expenses?${params.toString()}`);
  },
  createExpense: (payload: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    entry_date: string;
    notes?: string;
  }) =>
    request<ExpenseEntry>('/api/expenses', { method: 'POST', body: JSON.stringify(payload) }),
  updateExpense: (
    id: number,
    payload: Partial<{
      title: string;
      category: ExpenseCategory;
      amount: number;
      entry_date: string;
      notes: string;
    }>
  ) =>
    request<ExpenseEntry>(`/api/expenses/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteExpense: (id: number) => request<void>(`/api/expenses/${id}`, { method: 'DELETE' }),

  // Budgets
  listBudgets: () => request<BudgetLimit[]>('/api/budgets'),
  upsertBudget: (payload: { category: ExpenseCategory; monthly_limit: number }) =>
    request<BudgetLimit>('/api/budgets', { method: 'PUT', body: JSON.stringify(payload) }),
  deleteBudget: (category: ExpenseCategory) =>
    request<void>(`/api/budgets/${encodeURIComponent(category)}`, { method: 'DELETE' }),

  // Dashboard
  getSummary: (month: string) => request<DashboardSummary>(`/api/dashboard/summary?month=${month}`),
  getTrend: (month: string, months = 6) =>
    request<{ items: MonthlyTrendItem[] }>(`/api/dashboard/trend?month=${month}&months=${months}`),
  exportCsv: async (month: string) => {
    const token = getStoredToken();
    const res = await fetch(`${API_BASE}/api/dashboard/export-csv?month=${month}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Failed to export CSV');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `budgetwise-${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  },

  // AI Health Check
  runHealthCheck: (month: string) =>
    request<AIHealthCheckResponse>(`/api/ai/health-check?month=${month}`, {
      method: 'POST',
    }),
};
