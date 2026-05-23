import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Mail, Lock, Eye, EyeOff, Loader2, Building2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import useAuthStore from '../../stores/authStore';
import './LoginForm.css';

function LoginForm() {
  const navigate = useNavigate();
  const { login, isLoading, error, clearError } = useAuthStore();
  const [form, setForm] = useState({
    email: '',
    password: '',
    tenantSlug: '',
    rememberMe: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [shakeError, setShakeError] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (error) clearError();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await login(form.email, form.password, form.tenantSlug);
      toast.success('Successfully signed in!');
      navigate('/dashboard', { replace: true });
    } catch {
      setShakeError(true);
      setTimeout(() => setShakeError(false), 600);
    }
  };

  return (
    <div className="login-page">
      <div className="login-bg">
        <div className="login-bg__orb login-bg__orb--1" />
        <div className="login-bg__orb login-bg__orb--2" />
        <div className="login-bg__orb login-bg__orb--3" />
        <div className="login-bg__grid" />
      </div>

      <div className={`login-card ${shakeError ? 'animate-shake' : ''}`}>
        <div className="login-card__header">
          <div className="login-logo">
            <div className="login-logo__icon">
              <Shield size={28} strokeWidth={2.5} />
            </div>
            <div className="login-logo__glow" />
          </div>
          <h1 className="login-card__title">Adhikara</h1>
          <p className="login-card__subtitle">Enterprise Access Control</p>
        </div>

        {error && (
          <div className="login-error" id="login-error">
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="login-form">
          <div className="input-group">
            <label htmlFor="login-tenant">Organization</label>
            <div className="input-wrapper">
              <Building2 size={18} className="input-icon" />
              <input
                type="text"
                id="login-tenant"
                name="tenantSlug"
                className="input"
                placeholder="your-org"
                value={form.tenantSlug}
                onChange={handleChange}
                required
                autoComplete="organization"
              />
              <span className="login-tenant-suffix">.adhikara.dev</span>
            </div>
          </div>

          <div className="input-group">
            <label htmlFor="login-email">Email Address</label>
            <div className="input-wrapper">
              <Mail size={18} className="input-icon" />
              <input
                type="email"
                id="login-email"
                name="email"
                className="input"
                placeholder="admin@company.com"
                value={form.email}
                onChange={handleChange}
                required
                autoComplete="email"
              />
            </div>
          </div>

          <div className="input-group">
            <label htmlFor="login-password">Password</label>
            <div className="input-wrapper">
              <Lock size={18} className="input-icon" />
              <input
                type={showPassword ? 'text' : 'password'}
                id="login-password"
                name="password"
                className="input"
                placeholder="Enter your password"
                value={form.password}
                onChange={handleChange}
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                className="input-action"
                onClick={() => setShowPassword(!showPassword)}
                id="login-toggle-password"
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="login-options">
            <label className="checkbox-wrapper" htmlFor="login-remember">
              <div
                className={`checkbox ${form.rememberMe ? 'checked' : ''}`}
                onClick={() => setForm((p) => ({ ...p, rememberMe: !p.rememberMe }))}
              >
                {form.rememberMe && (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </div>
              <input type="checkbox" id="login-remember" className="sr-only" name="rememberMe" checked={form.rememberMe} onChange={handleChange} />
              <span className="text-sm text-secondary">Remember me</span>
            </label>
          </div>

          <button
            type="submit"
            className="btn btn--primary btn--lg login-submit"
            disabled={isLoading}
            id="login-submit-btn"
          >
            {isLoading ? (
              <>
                <Loader2 size={18} className="login-spinner" />
                Signing in...
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <div className="login-card__footer">
          <p className="text-sm text-secondary">
            Sign in with credentials provided by your administrator.
          </p>
        </div>
      </div>
    </div>
  );
}

export default LoginForm;
