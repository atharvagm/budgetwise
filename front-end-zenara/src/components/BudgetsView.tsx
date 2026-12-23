import { useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { api } from '../api/client';
import {
  CATEGORY_COLORS,
  EXPENSE_CATEGORIES,
  type DashboardSummary,
  type ExpenseCategory,
} from '../types';
import { formatCurrency } from '../utils/format';

interface BudgetsViewProps {
  summary: DashboardSummary | null;
  onChanged: () => void;
}

export function BudgetsView({ summary, onChanged }: BudgetsViewProps) {
  const [category, setCategory] = useState<ExpenseCategory>('Food');
  const [limit, setLimit] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const numLimit = Number(limit);
    if (!numLimit || numLimit <= 0) {
      setError('Budget limit must be greater than 0.');
      return;
    }
    setSaving(true);
    try {
      await api.upsertBudget({ category, monthly_limit: numLimit });
      setLimit('');
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save budget limit.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: ExpenseCategory) => {
    try {
      await api.deleteBudget(cat);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove budget limit.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="card">
        <h3 className="card-title">Set Monthly Budget Limit</h3>
        {error && <div className="error-banner">{error}</div>}
        <form
          onSubmit={handleSave}
          className="form-grid"
          style={{ gridTemplateColumns: '1fr 1fr auto' }}
        >
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Category</label>
            <select
              className="input"
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Monthly Limit</label>
            <input
              className="input"
              type="number"
              step="0.01"
              min="1"
              placeholder="15000"
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Limit'}
          </button>
        </form>
      </div>

      <div className="card">
        <h3 className="card-title">Category Progress</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {(summary?.categories || []).map((item) => {
            const pct = item.budget_limit
              ? Math.min(100, (item.amount / item.budget_limit) * 100)
              : 0;
            return (
              <div
                key={item.category}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 14,
                  background: item.is_over_budget ? '#fef2f2' : 'var(--surface-muted)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong style={{ color: CATEGORY_COLORS[item.category] }}>{item.category}</strong>
                    {item.is_over_budget && (
                      <span className="badge badge-danger">Over Budget</span>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>
                      {formatCurrency(item.amount)}
                      {item.budget_limit ? ` / ${formatCurrency(item.budget_limit)}` : ' (No limit set)'}
                    </span>
                    {item.budget_limit && (
                      <button
                        className="btn-ghost"
                        title="Remove limit"
                        onClick={() => handleDelete(item.category)}
                      >
                        <Trash2 size={14} color="#dc2626" />
                      </button>
                    )}
                  </div>
                </div>
                {item.budget_limit && (
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${pct}%`,
                        background: item.is_over_budget ? '#dc2626' : CATEGORY_COLORS[item.category],
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
