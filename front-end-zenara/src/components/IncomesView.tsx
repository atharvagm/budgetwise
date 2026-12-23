import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { api } from '../api/client';
import type { IncomeEntry } from '../types';
import { formatCurrency, getTodayISO } from '../utils/format';

interface IncomesViewProps {
  incomes: IncomeEntry[];
  month: string;
  onChanged: () => void;
}

export function IncomesView({ incomes, month, onChanged }: IncomesViewProps) {
  const defaultDate = getTodayISO().startsWith(month) ? getTodayISO() : `${month}-01`;
  const [editingId, setEditingId] = useState<number | null>(null);
  const [source, setSource] = useState('');
  const [amount, setAmount] = useState('');
  const [entryDate, setEntryDate] = useState(defaultDate);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setSource('');
    setAmount('');
    setEntryDate(defaultDate);
    setNotes('');
    setError('');
  };

  const startEdit = (item: IncomeEntry) => {
    setEditingId(item.id);
    setSource(item.source);
    setAmount(String(item.amount));
    setEntryDate(item.entry_date);
    setNotes(item.notes || '');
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
        await api.updateIncome(editingId, {
          source,
          amount: numAmount,
          entry_date: entryDate,
          notes,
        });
      } else {
        await api.createIncome({
          source,
          amount: numAmount,
          entry_date: entryDate,
          notes: notes || undefined,
        });
      }
      resetForm();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save income.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.deleteIncome(id);
      if (editingId === id) resetForm();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete income.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="card">
        <h3 className="card-title">
          {editingId ? 'Edit Income Entry' : 'Add Monthly Income'}
          {editingId && (
            <button type="button" className="btn btn-secondary" onClick={resetForm}>
              <X size={14} /> Cancel
            </button>
          )}
        </h3>
        {error && <div className="error-banner">{error}</div>}
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Source</label>
            <input
              className="input"
              placeholder="Salary, Freelance..."
              value={source}
              onChange={(e) => setSource(e.target.value)}
              required
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Amount</label>
            <input
              className="input"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="75000"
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
            {saving ? 'Saving...' : editingId ? 'Update Income' : 'Add Income'}
          </button>
        </form>
      </div>

      <div className="card">
        <h3 className="card-title">Income Entries ({incomes.length})</h3>
        {incomes.length === 0 ? (
          <div className="empty-state">No income recorded for this month yet.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Source</th>
                  <th>Notes</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {incomes.map((inc) => (
                  <tr key={inc.id}>
                    <td>{inc.entry_date}</td>
                    <td style={{ fontWeight: 600 }}>{inc.source}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{inc.notes || '—'}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }} className="positive">
                      {formatCurrency(inc.amount)}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn-ghost"
                        title="Edit"
                        onClick={() => startEdit(inc)}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        className="btn-ghost"
                        title="Delete"
                        onClick={() => handleDelete(inc.id)}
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
