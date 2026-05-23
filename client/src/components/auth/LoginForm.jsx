import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Mail, Lock, Eye, EyeOff, Loader2, Building2, User } from 'lucide-react';
import { toast } from 'react-hot-toast';
import useAuthStore from '../../stores/authStore';
import './LoginForm.css';

function LoginForm() {
  const navigate = useNavigate();
  const { login, register, isLoading, error, clearError } = useAuthStore();
  const [isLogin, setIsLogin] = useState(true);
  const [form, setForm] = useState({
    email: '',
    password: '',
    tenantSlug: '',
    firstName: '',
    lastName: '',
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
    if (isLogin) {
      try {
        await login(form.email, form.password, form.tenantSlug);
        toast.success('Successfully signed in!');
        navigate('/dashboard', { replace: true });
      } catch {
        setShakeError(true);
        setTimeout(() => setShakeError(false), 600);
      }
    } else {
      // Validate signup fields
      if (!form.tenantSlug || !form.firstName || !form.lastName || !form.email || !form.password) {
        toast.error('All fields are required');
        setShakeError(true);
        setTimeout(() => setShakeError(false), 600);
        return;
      }
      try {
        await register({
          email: form.email,
          password: form.password,
          firstName: form.firstName,
          lastName: form.lastName,
          tenantSlug: form.tenantSlug,
        });
        toast.success('Account created successfully! Please sign in.');
        setIsLogin(true);
        // Clear password and personal details but keep slug and email
        setForm((prev) => ({
          ...prev,
          password: '',
          firstName: '',
          lastName: '',
        }));
      } catch {
        setShakeError(true);
        setTimeout(() => setShakeError(false), 600);
      }
    }
  };

  const toggleMode = (e) => {
    e.preventDefault();
    setIsLogin(!isLogin);
    clearError();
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
          <h1 className="login-card__title">
            {isLogin ? 'Adhikara' : 'Create Account'}
          </h1>
          <p className="login-card__subtitle">
            {isLogin ? 'Enterprise Access Control' : 'Get started with Adhikara'}
          </p>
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

          {!isLogin && (
            <>
              <div className="input-group">
                <label htmlFor="signup-firstname">First Name</label>
                <div className="input-wrapper">
                  <User size={18} className="input-icon" />
                  <input
                    type="text"
                    id="signup-firstname"
                    name="firstName"
                    className="input"
                    placeholder="John"
                    value={form.firstName}
                    onChange={handleChange}
                    required
                    autoComplete="given-name"
                  />
                </div>
              </div>

              <div className="input-group">
                <label htmlFor="signup-lastname">Last Name</label>
                <div className="input-wrapper">
                  <User size={18} className="input-icon" />
                  <input
                    type="text"
                    id="signup-lastname"
                    name="lastName"
                    className="input"
                    placeholder="Doe"
                    value={form.lastName}
                    onChange={handleChange}
                    required
                    autoComplete="family-name"
                  />
                </div>
              </div>
            </>
          )}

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
                placeholder={isLogin ? 'Enter your password' : 'Min. 8 characters'}
                value={form.password}
                onChange={handleChange}
                required
                autoComplete={isLogin ? 'current-password' : 'new-password'}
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

          {isLogin && (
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
          )}

          <button
            type="submit"
            className="btn btn--primary btn--lg login-submit"
            disabled={isLoading}
            id="login-submit-btn"
          >
            {isLoading ? (
              <>
                <Loader2 size={18} className="login-spinner" />
                {isLogin ? 'Signing in...' : 'Creating account...'}
              </>
            ) : (
              isLogin ? 'Sign In' : 'Sign Up'
            )}
          </button>
        </form>

        <div className="login-card__footer">
          <p className="text-sm text-secondary">
            {isLogin ? (
              <>
                Don't have an account?{' '}
                <a href="#" className="login-contact-link" onClick={toggleMode}>
                  Register / Sign Up
                </a>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <a href="#" className="login-contact-link" onClick={toggleMode}>
                  Sign In
                </a>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

export default LoginForm;
