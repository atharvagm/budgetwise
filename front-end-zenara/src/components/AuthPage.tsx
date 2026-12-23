import { useState, type FormEvent } from 'react';
import { ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandLogo';

export function AuthPage() {
  const { login, signup } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await signup(fullName, email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-split">
      {/* Left Brand Showcase Panel */}
      <div className="auth-brand-panel">
        <div className="brand-row" style={{ marginBottom: 0 }}>
          <BrandLogo size={40} light />
          <span className="auth-brand-name">BudgetWise</span>
        </div>

        <div className="auth-hero-copy">
          <h1>Your calm, intelligent command center for monthly cash flow.</h1>
          <p>
            Track income and expenses, stay aligned with the 50/30/20 rule, and get
            AI-powered personal finance insights built from your real numbers.
          </p>

          <div className="auth-glass-grid">
            <div className="auth-glass-card">
              <div className="glass-label">
                <TrendingUp size={15} /> Savings Rate
              </div>
              <div className="glass-value">34.2%</div>
              <div className="glass-sub">On track above 20% target</div>
            </div>

            <div className="auth-glass-card">
              <div className="glass-label">
                <ShieldCheck size={15} /> 50 / 30 / 20 Rule
              </div>
              <div className="glass-value">Balanced</div>
              <div className="glass-sub">Needs · Wants · Savings</div>
            </div>
          </div>

          <div className="auth-ai-pill">
            <Sparkles size={14} />
            Multi-provider AI Health Check: OpenRouter · Mistral · Gemini
          </div>
        </div>

        <div className="auth-footer-note">
          Built for clarity, privacy, and confident financial decisions.
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="auth-form-panel">
        <div className="auth-form-box">
          <h2 className="auth-title">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="auth-subtitle">
            {mode === 'login'
              ? 'Sign in to view your dashboard and monthly insights.'
              : 'Start organizing your income, budgets, and savings in minutes.'}
          </p>

          {error && <div className="error-banner">{error}</div>}

          <form onSubmit={handleSubmit}>
            {mode === 'signup' && (
              <div className="form-group">
                <label htmlFor="full-name">Full Name</label>
                <input
                  id="full-name"
                  className="input"
                  type="text"
                  placeholder="Aarav Sharma"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                className="input"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                className="input"
                type="password"
                placeholder={mode === 'signup' ? 'Minimum 6 characters' : 'Enter your password'}
                minLength={mode === 'signup' ? 6 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={submitting}>
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Continue'
                  : 'Create Account'}
            </button>
          </form>

          <p className="auth-switch">
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button
              type="button"
              className="auth-switch-btn"
              onClick={() => {
                setMode(mode === 'login' ? 'signup' : 'login');
                setError('');
              }}
            >
              {mode === 'login' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
