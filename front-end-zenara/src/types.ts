export const EXPENSE_CATEGORIES = [
  'Housing',
  'Food',
  'Transport',
  'Entertainment',
  'Health',
  'Subscriptions',
  'Other',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  Housing: '#0f766e',
  Food: '#f59e0b',
  Transport: '#3b82f6',
  Entertainment: '#8b5cf6',
  Health: '#10b981',
  Subscriptions: '#ec4899',
  Other: '#64748b',
};

export interface User {
  id: number;
  full_name: string;
  email: string;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface IncomeEntry {
  id: number;
  source: string;
  amount: number;
  entry_date: string;
  notes: string | null;
  created_at: string;
}

export interface ExpenseEntry {
  id: number;
  title: string;
  category: ExpenseCategory;
  amount: number;
  entry_date: string;
  notes: string | null;
  created_at: string;
}

export interface BudgetLimit {
  id: number;
  category: ExpenseCategory;
  monthly_limit: number;
}

export interface CategoryBreakdownItem {
  category: ExpenseCategory;
  amount: number;
  share_of_expenses_pct: number;
  share_of_income_pct: number;
  budget_limit: number | null;
  is_over_budget: boolean;
}

export interface Rule503020 {
  needs_amount: number;
  needs_pct: number;
  wants_amount: number;
  wants_pct: number;
  savings_amount: number;
  savings_pct: number;
}

export interface DashboardSummary {
  month: string;
  total_income: number;
  total_expenses: number;
  savings_amount: number;
  savings_rate_pct: number;
  income_count: number;
  expense_count: number;
  rule_50_30_20: Rule503020;
  categories: CategoryBreakdownItem[];
  alerts: string[];
}

export interface MonthlyTrendItem {
  month: string;
  label: string;
  income: number;
  expenses: number;
  savings: number;
  savings_rate_pct: number;
}

export interface AIRecommendation {
  title: string;
  insight: string;
  action: string;
  impact: string;
}

export interface AIHealthCheckResponse {
  month: string;
  provider_used: string;
  model_used: string;
  summary: string;
  recommendations: AIRecommendation[];
  fallback_notice: string | null;
}
