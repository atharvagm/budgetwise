import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CATEGORY_COLORS,
  type AIHealthCheckResponse,
  type DashboardSummary,
  type MonthlyTrendItem,
} from '../types';
import { formatCurrency } from '../utils/format';

interface DashboardViewProps {
  summary: DashboardSummary | null;
  trend: MonthlyTrendItem[];
  aiResult: AIHealthCheckResponse | null;
  aiLoading: boolean;
  onRunAI: () => void;
}

function SavingsRing({ pct }: { pct: number }) {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = 42;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="bento-ring-wrap">
      <svg width="110" height="110" viewBox="0 0 110 110">
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#2dd4bf" />
          </linearGradient>
        </defs>
        <circle cx="55" cy="55" r={r} stroke="#edf0f4" strokeWidth="9" fill="none" />
        <circle
          cx="55"
          cy="55"
          r={r}
          stroke={pct >= 20 ? 'url(#ringGrad)' : '#f59e0b'}
          strokeWidth="9"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 55 55)"
        />
      </svg>
      <div className="bento-ring-center">
        <strong>{pct.toFixed(1)}%</strong>
        <span>Target: 20%+</span>
      </div>
    </div>
  );
}

export function DashboardView({
  summary,
  trend,
  aiResult,
  aiLoading,
  onRunAI,
}: DashboardViewProps) {
  if (!summary) {
    return <div className="bento-card empty-state">Loading dashboard...</div>;
  }

  const pieData = summary.categories.filter((c) => c.amount > 0);
  const { rule_50_30_20: rule } = summary;
  const hasData = summary.income_count > 0 || summary.expense_count > 0;
  const healthScore = hasData
    ? Math.min(100, Math.max(25, Math.round(50 + summary.savings_rate_pct)))
    : null;

  return (
    <div className="bento-stack">
      {summary.alerts.length > 0 && (
        <div className="alert-banner bento-alert">
          <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            <strong>Budget Alert:</strong> {summary.alerts.join(' · ')}
          </span>
        </div>
      )}

      {/* Row 1: 4-Column Bento KPI Strip */}
      <div className="bento-row-1">
        {/* Net Savings Hero Card with Full-Width Sparkline */}
        <div className="bento-card bento-hero-mint">
          <div className="bento-hero-head">
            <div>
              <div className="bento-muted-title">Net Savings</div>
              <div className={`bento-hero-num ${summary.savings_amount >= 0 ? '' : 'negative'}`}>
                {formatCurrency(summary.savings_amount).replace('.00', '')}
              </div>
            </div>
            <span className={`badge ${summary.savings_amount >= 0 ? 'badge-success' : 'badge-danger'}`}>
              {summary.savings_rate_pct}% saved
            </span>
          </div>
          <div className="bento-hero-chart">
            <ResponsiveContainer width="100%" height={86}>
              <AreaChart data={trend} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
                <defs>
                  <linearGradient id="mintArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Tooltip formatter={(val: number) => formatCurrency(val)} />
                <Area
                  type="monotone"
                  dataKey="savings"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#mintArea)"
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Income Tile */}
        <div className="bento-card bento-tile-v2">
          <div className="bento-soft-icon blue">
            <ArrowUpRight size={17} />
          </div>
          <div className="bento-tile-bottom">
            <div className="bento-muted-title">Income</div>
            <div className="bento-tile-num">
              {formatCurrency(summary.total_income).replace('.00', '')}
            </div>
            <div className="kpi-meta">{summary.income_count} entries this month</div>
          </div>
        </div>

        {/* Expenses Tile */}
        <div className="bento-card bento-tile-v2">
          <div className="bento-soft-icon amber">
            <ArrowDownRight size={17} />
          </div>
          <div className="bento-tile-bottom">
            <div className="bento-muted-title">Expenses</div>
            <div className="bento-tile-num">
              {formatCurrency(summary.total_expenses).replace('.00', '')}
            </div>
            <div className="kpi-meta">{summary.expense_count} entries this month</div>
          </div>
        </div>

        {/* Savings Rate Radial Ring Tile */}
        <div className="bento-card bento-tile-ring">
          <div className="bento-muted-title" style={{ marginBottom: 4 }}>Savings Rate</div>
          <SavingsRing pct={summary.savings_rate_pct} />
        </div>
      </div>

      {/* Row 2: 6-Month Cash Flow + Category Breakdown */}
      <div className="bento-row-2">
        <div className="bento-card">
          <div className="card-title">
            <span>6-Month Cash Flow</span>
            <div className="bento-inline-legend">
              <span><i style={{ background: '#34d399' }} /> Income</span>
              <span><i style={{ background: '#60a5fa' }} /> Expenses</span>
            </div>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={trend} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f2f5" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(15, 23, 42, 0.035)' }}
                  formatter={(val: number) => formatCurrency(val)}
                />
                <Bar dataKey="income" name="Income" fill="#34d399" radius={[8, 8, 2, 2]} barSize={22} />
                <Bar dataKey="expenses" name="Expenses" fill="#60a5fa" radius={[8, 8, 2, 2]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bento-card">
          <div className="card-title">
            <span>Category Breakdown</span>
          </div>
          {pieData.length === 0 ? (
            <div className="empty-state">No expenses recorded for this month yet.</div>
          ) : (
            <div className="bento-donut-layout">
              <div style={{ width: 200, height: 220, flexShrink: 0 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="amount"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={2.5}
                    >
                      {pieData.map((item) => (
                        <Cell
                          key={item.category}
                          fill={CATEGORY_COLORS[item.category] || '#64748b'}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val: number) => formatCurrency(val)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="bento-cat-list">
                {pieData.map((item) => (
                  <div key={item.category} className="bento-cat-row">
                    <span className="bento-cat-name">
                      <i style={{ background: CATEGORY_COLORS[item.category] || '#64748b' }} />
                      {item.category}
                    </span>
                    <span className="bento-cat-stats">
                      <em>{item.share_of_expenses_pct}%</em>
                      <strong>{formatCurrency(item.amount).replace('.00', '')}</strong>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 3: 50/30/20 Tracker + AI Health Check Lavender Card */}
      <div className="bento-row-2">
        <div className="bento-card">
          <h3 className="card-title" style={{ marginBottom: 4 }}>50/30/20 Tracker</h3>
          <p style={{ margin: '0 0 18px', fontSize: 12, color: 'var(--text-muted)' }}>
            Rule-based monthly allocation check
          </p>

          <div className="bento-rule-list">
            <div className="bento-rule-row">
              <div className="bento-rule-meta">
                <strong>Needs 50%</strong>
                <span>
                  {formatCurrency(rule.needs_amount).replace('.00', '')}{' '}
                  <b style={{ color: rule.needs_pct > 50 ? '#dc2626' : '#0f172a' }}>
                    {rule.needs_pct}%
                  </b>
                </span>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    width: `${Math.min(100, (rule.needs_pct / 50) * 100)}%`,
                    background: rule.needs_pct > 50 ? '#dc2626' : '#3b82f6',
                  }}
                />
              </div>
            </div>

            <div className="bento-rule-row">
              <div className="bento-rule-meta">
                <strong>Wants 30%</strong>
                <span>
                  {formatCurrency(rule.wants_amount).replace('.00', '')}{' '}
                  <b style={{ color: rule.wants_pct > 30 ? '#d97706' : '#0f172a' }}>
                    {rule.wants_pct}%
                  </b>
                </span>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    width: `${Math.min(100, (rule.wants_pct / 30) * 100)}%`,
                    background: '#f59e0b',
                  }}
                />
              </div>
            </div>

            <div className="bento-rule-row">
              <div className="bento-rule-meta">
                <strong>Savings 20%</strong>
                <span>
                  {formatCurrency(rule.savings_amount).replace('.00', '')}{' '}
                  <b style={{ color: '#059669' }}>{rule.savings_pct}%</b>
                </span>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    width: `${Math.max(0, Math.min(100, (rule.savings_pct / 20) * 100))}%`,
                    background: '#10b981',
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* AI Health Check Lavender Bento Card */}
        <div className="bento-card bento-ai-lavender">
          <div className="card-title" style={{ marginBottom: 10 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <Sparkles size={17} color="#7c3aed" />
              AI Health Check
            </span>
            <button
              className="btn btn-secondary"
              style={{ borderRadius: 10, padding: '7px 14px', fontSize: 13 }}
              onClick={onRunAI}
              disabled={aiLoading}
            >
              {aiLoading ? 'Analyzing...' : 'Run Health Check →'}
            </button>
          </div>

          <div className="bento-ai-score-row">
            <span className="bento-ai-score">
              {healthScore !== null ? `${healthScore}/100` : '—/100'}
            </span>
            <span className="bento-ai-status">
              {healthScore === null
                ? 'No Data'
                : healthScore >= 75
                  ? 'Healthy'
                  : healthScore >= 50
                    ? 'Fair'
                    : 'Needs Focus'}
            </span>
          </div>

          <p className="bento-ai-desc">
            {aiResult
              ? aiResult.summary
              : !hasData
                ? 'Add your first income or expense entry this month to calculate your financial health score.'
                : `Savings rate is ${summary.savings_rate_pct}% this month. Click Run Health Check to get 3 personalised AI recommendations using your real numbers.`}
          </p>

          {aiResult && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
              <span className="badge" style={{ alignSelf: 'flex-start', background: '#fff' }}>
                {aiResult.provider_used} ({aiResult.model_used})
              </span>
              {aiResult.recommendations.map((rec, idx) => (
                <div key={idx} className="bento-ai-mini-rec">
                  <strong>{idx + 1}. {rec.title}</strong>
                  <span>{rec.insight} <em>{rec.impact}</em></span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
