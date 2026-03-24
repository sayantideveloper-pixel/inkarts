import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Toast from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { registerUser } from '../services/auth';

type RegisterErrors = {
  name?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
};

type ToastState = {
  message: string;
  type: 'success' | 'error' | 'info';
} | null;

const getPasswordStrength = (value: string): 'weak' | 'fair' | 'strong' => {
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;

  if (score >= 4) return 'strong';
  if (score >= 2) return 'fair';
  return 'weak';
};

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  const { login } = useAuth();
  const navigate = useNavigate();
  const strength = useMemo(() => getPasswordStrength(password), [password]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (message: string, type: 'success' | 'error' | 'info') => {
    setToast({ message, type });
  };

  const validate = (): boolean => {
    const nextErrors: RegisterErrors = {};

    if (!name.trim()) nextErrors.name = 'Full name is required';
    if (!email.trim()) {
      nextErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      nextErrors.email = 'Enter a valid email address';
    }

    if (!phone.trim()) {
      nextErrors.phone = 'Phone number is required';
    } else if (!/^\d{10}$/.test(phone)) {
      nextErrors.phone = 'Phone number must be 10 digits';
    }

    if (!password.trim()) {
      nextErrors.password = 'Password is required';
    } else if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters';
    }

    if (!confirmPassword.trim()) {
      nextErrors.confirmPassword = 'Confirm your password';
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!validate()) return;

    setLoading(true);

    try {
      const data = await registerUser({ name, email, password, phone });
      login(data.accessToken, data.refreshToken, data.user);
      showToast('Account created successfully.', 'success');
      window.setTimeout(() => navigate('/dashboard'), 700);
    } catch (error: unknown) {
      console.error('Register failed:', error);
      showToast('Unable to create account. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page auth-page-enter">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div className="auth-card auth-card-register">
        <div className="auth-header">
          <p className="auth-kicker">InkArt</p>
          <h1 className="auth-title">Create Account</h1>
          <p className="auth-subtitle">Join the luxury print marketplace in under a minute.</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="input-group">
            <label htmlFor="name" className="input-label">
              Full Name
            </label>
            <input
              id="name"
              type="text"
              className={`input-field ${errors.name ? 'input-error' : ''}`}
              placeholder="Aarav Sharma"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              autoComplete="name"
            />
            {errors.name && <p className="input-error-text">{errors.name}</p>}
          </div>

          <div className="input-grid">
            <div className="input-group">
              <label htmlFor="email" className="input-label">
                Email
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
              <label htmlFor="phone" className="input-label">
                Phone Number
              </label>
              <input
                id="phone"
                type="tel"
                className={`input-field ${errors.phone ? 'input-error' : ''}`}
                placeholder="9876543210"
                value={phone}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                  setPhone(digitsOnly);
                  setErrors((prev) => ({ ...prev, phone: undefined }));
                }}
                autoComplete="tel"
              />
              {errors.phone && <p className="input-error-text">{errors.phone}</p>}
            </div>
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
                placeholder="Create a strong password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrors((prev) => ({ ...prev, password: undefined }));
                }}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            <div className="strength-row">
              <div className="strength-track">
                <span className={`strength-fill strength-${strength}`} />
              </div>
              <span className={`strength-label strength-${strength}`}>{strength}</span>
            </div>

            {errors.password && <p className="input-error-text">{errors.password}</p>}
          </div>

          <div className="input-group">
            <label htmlFor="confirmPassword" className="input-label">
              Confirm Password
            </label>
            <div className={`password-shell ${errors.confirmPassword ? 'input-error' : ''}`}>
              <input
                id="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                className="password-input"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                }}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
              >
                {showConfirmPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            {errors.confirmPassword && <p className="input-error-text">{errors.confirmPassword}</p>}
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? (
              <span className="btn-spinner">
                <span className="spinner" />
                Creating account...
              </span>
            ) : (
              'Create Account'
            )}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account?{' '}
          <Link to="/login" className="auth-link">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
