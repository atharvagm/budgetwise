import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { api } from '../api/client';
import {
  CATEGORY_COLORS,
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  type ExpenseEntry,
} from '../types';
import { formatCurrency, getTodayISO } from '../utils/format';

interface ExpensesViewProps {
  expenses: ExpenseEntry[];
  month: string;
  onChanged: () => void;
}

export function ExpensesView({ expenses, month, onChanged }: ExpensesViewProps) {
  const defaultDate = getTodayISO().startsWith(month) ? getTodayISO() : `${month}-01`;
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Food');
  const [amount, setAmount] = useState('');
  const [entryDate, setEntryDate] = useState(defaultDate);
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('Food');
    setAmount('');
    setEntryDate(defaultDate);
    setError('');
  };

  const startEdit = (item: ExpenseEntry) => {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setAmount(String(item.amount));
    setEntryDate(item.entry_date);
    setError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      setError('Amount must be greater than 0.');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await api.updateExpense(editingId, {
          title,
          category,
          amount: numAmount,
          entry_date: entryDate,
        });
      } else {
        await api.createExpense({
          title,
          category,
          amount: numAmount,
          entry_date: entryDate,
        });
      }
      resetForm();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save expense.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.deleteExpense(id);
      if (editingId === id) resetForm();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete expense.');
    }
  };

  const visibleExpenses =
    filterCategory === 'ALL'
      ? expenses
      : expenses.filter((e) => e.category === filterCategory);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="card">
        <h3 className="card-title">
          {editingId ? 'Edit Expense' : 'Add Expense'}
          {editingId && (
            <button type="button" className="btn btn-secondary" onClick={resetForm}>
              <X size={14} /> Cancel
            </button>
          )}
        </h3>
        {error && <div className="error-banner">{error}</div>}
        <form onSubmit={handleSubmit} className="form-grid" style={{ gridTemplateColumns: '1.3fr 1fr 0.9fr 1fr auto' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Title</label>
            <input
              className="input"
              placeholder="Groceries, Rent, Netflix..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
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
            <label>Amount</label>
            <input
              className="input"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="1500"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Date</label>
            <input
              className="input"
              type="date"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Plus size={16} />
            {saving ? 'Saving...' : editingId ? 'Update' : 'Add'}
          </button>
        </form>
      </div>

      <div className="card">
        <div className="card-title">
          <span>Expenses ({visibleExpenses.length})</span>
          <select
            className="input"
            style={{ width: 180 }}
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
          >
            <option value="ALL">All Categories</option>
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {visibleExpenses.length === 0 ? (
          <div className="empty-state">No expenses found for this filter.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleExpenses.map((exp) => (
                  <tr key={exp.id}>
                    <td>{exp.entry_date}</td>
                    <td style={{ fontWeight: 600 }}>{exp.title}</td>
                    <td>
                      <span
                        className="badge"
                        style={{
                          background: `${CATEGORY_COLORS[exp.category]}18`,
                          color: CATEGORY_COLORS[exp.category],
                        }}
                      >
                        {exp.category}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>
                      {formatCurrency(exp.amount)}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button className="btn-ghost" title="Edit" onClick={() => startEdit(exp)}>
                        <Pencil size={15} />
                      </button>
                      <button
                        className="btn-ghost"
                        title="Delete"
                        onClick={() => handleDelete(exp.id)}
                      >
                        <Trash2 size={15} color="#dc2626" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
