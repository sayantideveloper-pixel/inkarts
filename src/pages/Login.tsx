import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Toast from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { loginUser } from '../services/auth';

type FieldErrors = {
  email?: string;
  password?: string;
};

type ToastState = {
  message: string;
  type: 'success' | 'error' | 'info';
} | null;

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (message: string, type: 'success' | 'error' | 'info') => {
    setToast({ message, type });
  };

  const validate = (): boolean => {
    const nextErrors: FieldErrors = {};
    if (!email.trim()) {
      nextErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      nextErrors.email = 'Enter a valid email address';
    }

    if (!password.trim()) {
      nextErrors.password = 'Password is required';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!validate()) return;

    setLoading(true);

    try {
      const data = await loginUser(email, password);
      login(data.accessToken, data.refreshToken, data.user);
      showToast('Signed in successfully.', 'success');
      window.setTimeout(() => navigate('/dashboard'), 700);
    } catch (error: unknown) {
      console.error('Login failed:', error);
      showToast('Invalid email or password. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    showToast('Social login coming soon', 'info');
  };

  const handleFacebookLogin = () => {
    showToast('Social login coming soon', 'info');
  };

  return (
    <div className="auth-page auth-page-enter">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div className="auth-card">
        <div className="auth-header">
          <p className="auth-kicker">InkArt</p>
          <h1 className="auth-title">Sign In</h1>
          <p className="auth-subtitle">Welcome back to your premium shopping space.</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="input-group">
            <label htmlFor="email" className="input-label">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              className={`input-field ${errors.email ? 'input-error' : ''}`}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              autoComplete="email"
            />
            {errors.email && <p className="input-error-text">{errors.email}</p>}
          </div>

          <div className="input-group">
            <label htmlFor="password" className="input-label">
              Password
            </label>
            <div className={`password-shell ${errors.password ? 'input-error' : ''}`}>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                className="password-input"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrors((prev) => ({ ...prev, password: undefined }));
                }}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            {errors.password && <p className="input-error-text">{errors.password}</p>}
          </div>

          <div className="auth-inline-row">
            <Link to="/forgot-password" className="auth-link-inline">
              Forgot password?
            </Link>
          </div>

          <button id="login-btn" type="submit" className="btn-primary" disabled={loading}>
            {loading ? (
              <span className="btn-spinner">
                <span className="spinner" />
                Signing in...
              </span>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <div className="auth-divider">
          <span>or continue with</span>
        </div>

        <div className="social-grid">
          <button type="button" className="btn-social" onClick={handleGoogleLogin}>
            <svg className="social-icon" viewBox="0 0 18 18" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M9 3.48c1.69 0 2.84.73 3.5 1.35l2.55-2.49C13.5.89 11.46 0 9 0 5.48 0 2.44 2.02.96 4.96l2.96 2.3C4.63 5.04 6.63 3.48 9 3.48z"
              />
              <path
                fill="#4285F4"
                d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84c-.21 1.12-.84 2.07-1.8 2.7l2.91 2.26c1.7-1.56 2.69-3.86 2.69-6.6z"
              />
              <path
                fill="#FBBC05"
                d="M3.92 10.74A5.41 5.41 0 0 1 3.62 9c0-.61.11-1.2.3-1.74L.96 4.96A8.99 8.99 0 0 0 0 9c0 1.45.35 2.82.96 4.04l2.96-2.3z"
              />
              <path
                fill="#34A853"
                d="M9 18c2.46 0 4.53-.81 6.04-2.2l-2.91-2.26c-.81.54-1.84.86-3.13.86-2.37 0-4.37-1.56-5.08-3.78l-2.96 2.3C2.44 15.98 5.48 18 9 18z"
              />
            </svg>
            Google
          </button>
          <button type="button" className="btn-social" onClick={handleFacebookLogin}>
            <svg className="social-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#1877F2"
                d="M24 12a12 12 0 1 0-13.88 11.86v-8.39H7.08V12h3.04V9.36c0-3 1.8-4.66 4.55-4.66 1.32 0 2.7.24 2.7.24v2.95h-1.52c-1.5 0-1.96.93-1.96 1.88V12h3.33l-.53 3.47h-2.8v8.39A12 12 0 0 0 24 12z"
              />
            </svg>
            Facebook
          </button>
        </div>

        <p className="auth-footer">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="auth-link">
            Create one -&gt;
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
