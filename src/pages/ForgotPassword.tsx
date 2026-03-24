import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { FormEvent } from 'react';
import Toast from '../components/Toast';
import {
  resetForgotPassword,
  sendForgotPasswordCode,
  verifyForgotPasswordCode,
} from '../services/auth';

type Step = 'email' | 'code' | 'reset';

type ToastState = {
  message: string;
  type: 'success' | 'error' | 'info';
} | null;

type Errors = {
  email?: string;
  code?: string;
  newPassword?: string;
  confirmPassword?: string;
};

const ForgotPassword = () => {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [resetToken, setResetToken] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [toast, setToast] = useState<ToastState>(null);

  const navigate = useNavigate();

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const stepMeta = useMemo(() => {
    if (step === 'email') return { title: 'Forgot Password', subtitle: 'Enter your email to receive a 6-digit code.' };
    if (step === 'code') return { title: 'Verify Code', subtitle: 'Enter the 6-digit code sent to your email.' };
    return { title: 'Set New Password', subtitle: 'Choose a new password for your account.' };
  }, [step]);

  const showToast = (message: string, type: 'success' | 'error' | 'info') => {
    setToast({ message, type });
  };

  const validateEmailStep = () => {
    const nextErrors: Errors = {};
    if (!email.trim()) {
      nextErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      nextErrors.email = 'Enter a valid email address';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateCodeStep = () => {
    const nextErrors: Errors = {};
    if (!/^\d{6}$/.test(code)) {
      nextErrors.code = 'Code must be exactly 6 digits';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateResetStep = () => {
    const nextErrors: Errors = {};
    if (!newPassword.trim()) {
      nextErrors.newPassword = 'New password is required';
    } else if (newPassword.length < 8) {
      nextErrors.newPassword = 'Password must be at least 8 characters';
    }

    if (!confirmPassword.trim()) {
      nextErrors.confirmPassword = 'Confirm your new password';
    } else if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSendCode = async (event: FormEvent) => {
    event.preventDefault();
    if (!validateEmailStep()) return;

    setLoading(true);
    try {
      const response = await sendForgotPasswordCode(email);
      showToast(response.message, 'success');
      setStep('code');
      setErrors({});
    } catch (error) {
      console.error('Send code failed:', error);
      showToast('Unable to send code. Please check your email and try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (event: FormEvent) => {
    event.preventDefault();
    if (!validateCodeStep()) return;

    setLoading(true);
    try {
      const response = await verifyForgotPasswordCode(email, code);
      setResetToken(response.resetToken);
      showToast(response.message, 'success');
      setStep('reset');
      setErrors({});
    } catch (error) {
      console.error('Verify code failed:', error);
      showToast('Invalid code. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (event: FormEvent) => {
    event.preventDefault();
    if (!validateResetStep()) return;

    setLoading(true);
    try {
      const response = await resetForgotPassword({
        email,
        code,
        newPassword,
        resetToken,
      });

      showToast(response.message, 'success');
      window.setTimeout(() => navigate('/login', { replace: true }), 900);
    } catch (error) {
      console.error('Reset password failed:', error);
      showToast('Could not reset password. Please retry the process.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page auth-page-enter">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div className="auth-card auth-card-forgot">
        <div className="auth-header">
          <p className="auth-kicker">InkArt</p>
          <h1 className="auth-title">{stepMeta.title}</h1>
          <p className="auth-subtitle">{stepMeta.subtitle}</p>
          <p className="auth-step">Step {step === 'email' ? '1' : step === 'code' ? '2' : '3'} of 3</p>
        </div>

        {step === 'email' && (
          <form className="auth-form" onSubmit={handleSendCode} noValidate>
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
              />
              {errors.email && <p className="input-error-text">{errors.email}</p>}
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? (
                <span className="btn-spinner">
                  <span className="spinner" />
                  Sending code...
                </span>
              ) : (
                'Send 6-digit Code'
              )}
            </button>
          </form>
        )}

        {step === 'code' && (
          <form className="auth-form" onSubmit={handleVerifyCode} noValidate>
            <div className="input-group">
              <label htmlFor="code" className="input-label">
                Verification Code
              </label>
              <input
                id="code"
                type="text"
                className={`input-field code-field ${errors.code ? 'input-error' : ''}`}
                placeholder="123456"
                maxLength={6}
                value={code}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 6);
                  setCode(digitsOnly);
                  setErrors((prev) => ({ ...prev, code: undefined }));
                }}
              />
              {errors.code && <p className="input-error-text">{errors.code}</p>}
              <p className="auth-helper">Code sent to: {email}</p>
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? (
                <span className="btn-spinner">
                  <span className="spinner" />
                  Verifying...
                </span>
              ) : (
                'Verify Code'
              )}
            </button>

            <button
              type="button"
              className="btn-social"
              onClick={() => {
                setStep('email');
                setCode('');
                setErrors({});
              }}
            >
              Change Email
            </button>
          </form>
        )}

        {step === 'reset' && (
          <form className="auth-form" onSubmit={handleResetPassword} noValidate>
            <div className="input-group">
              <label htmlFor="newPassword" className="input-label">
                New Password
              </label>
              <div className={`password-shell ${errors.newPassword ? 'input-error' : ''}`}>
                <input
                  id="newPassword"
                  type={showPassword ? 'text' : 'password'}
                  className="password-input"
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setErrors((prev) => ({ ...prev, newPassword: undefined }));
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
              {errors.newPassword && <p className="input-error-text">{errors.newPassword}</p>}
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
                  placeholder="Re-enter new password"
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
                  Updating...
                </span>
              ) : (
                'Change Password'
              )}
            </button>
          </form>
        )}

        <p className="auth-footer">
          Remembered your password?{' '}
          <Link to="/login" className="auth-link">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

export default ForgotPassword;
