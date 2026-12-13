import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import * as backend from '../lib/backend';
import { hasBrowserAccount } from '../lib/browserData';
import { MIN_AGE } from '../lib/policy';
import CareNotice from './CareNotice';
import { MIN_PASSWORD } from './ResetPassword';
import { Brain, Mail, Lock, User, Eye, EyeOff, AlertCircle } from 'lucide-react';

export default function AuthForm() {
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const isLogin = mode !== 'signup';
  const [isBusy, setIsBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState(
    backend.emailLinkFailed ? 'That email link has expired or was already used. Please request a new one.' : ''
  );
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    confirmPassword: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (mode === 'signup') {
      if (formData.password !== formData.confirmPassword) return;
      if (formData.name.trim().length < 2) {
        setError('Please enter your name (at least 2 characters).');
        return;
      }
    }

    const email = formData.email.trim();
    setIsBusy(true);
    try {
      if (mode === 'login') {
        await backend.signIn(email, formData.password);
      } else if (mode === 'signup') {
        const mustConfirm = await backend.signUp(email, formData.password, formData.name.trim());
        if (mustConfirm) {
          changeMode('login');
          // Does not reveal whether the email already has an account.
          setNotice('Check your email for a link to finish creating your account. If you already have one, sign in instead.');
        }
      } else {
        await backend.sendPasswordReset(email);
        setNotice('If that email has an account, we have sent a link to reset the password.');
      }
    } catch (problem) {
      setError((problem as Error).message);
    } finally {
      setIsBusy(false);
    }
  };

  const changeMode = (next: typeof mode) => {
    setMode(next);
    setError('');
    setNotice('');
    setFormData({ email: formData.email, password: '', name: '', confirmPassword: '' });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  return (
    <main style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, var(--primary-100) 0%, var(--secondary-100) 100%)',
      padding: 'var(--space-6)',
    }}>
      <div style={{
        width: '100%',
        maxWidth: '400px',
        background: 'white',
        borderRadius: 'var(--radius-2xl)',
        padding: 'var(--space-8)',
        boxShadow: 'var(--shadow-2xl)',
        border: '1px solid var(--neutral-200)',
      }}>
        {/* Logo */}
        <div style={{
          textAlign: 'center',
          marginBottom: 'var(--space-8)',
        }}>
          <div style={{
            width: '80px',
            height: '80px',
            background: 'var(--gradient-primary)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto var(--space-4) auto',
          }}>
            <Brain size={40} color="white" />
          </div>
          <h1 style={{
            fontSize: 'var(--font-size-3xl)',
            fontWeight: '700',
            background: 'var(--gradient-primary)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            margin: '0 0 var(--space-2) 0',
          }}>
            MindMate
          </h1>
          <p style={{
            color: 'var(--neutral-600)',
            fontSize: 'var(--font-size-base)',
            margin: 0,
          }}>
            Your wellness companion
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div role="alert" style={{
            background: 'var(--error-50)',
            border: '1px solid var(--error-200)',
            borderRadius: 'var(--radius-lg)',
            padding: 'var(--space-4)',
            marginBottom: 'var(--space-6)',
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-2)',
          }}>
            <AlertCircle size={20} color="var(--error-500)" />
            <span style={{ color: 'var(--error-700)', fontSize: 'var(--font-size-sm)' }}>
              {error}
            </span>
          </div>
        )}

        {notice && (
          <p role="status" style={{
            background: 'var(--success-50)',
            border: '1px solid var(--success-200)',
            borderRadius: 'var(--radius-lg)',
            padding: 'var(--space-4)',
            color: 'var(--success-800)',
            fontSize: 'var(--font-size-sm)',
          }}>
            {notice}
          </p>
        )}

        {!notice && hasBrowserAccount() && (
          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--neutral-600)' }}>
            Used MindMate in this browser before? Accounts have moved online. Sign up again with the same
            email and we'll offer to bring over your saved moods, habits and chats.
          </p>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <label htmlFor="auth-name" style={{
                display: 'block',
                fontSize: 'var(--font-size-sm)',
                fontWeight: '600',
                color: 'var(--neutral-700)',
                marginBottom: 'var(--space-2)',
              }}>
                Full Name
              </label>
              <div style={{ position: 'relative' }}>
                <User 
                  size={20} 
                  color="var(--neutral-400)"
                  style={{
                    position: 'absolute',
                    left: 'var(--space-3)',
                    top: '50%',
                    transform: 'translateY(-50%)',
                  }}
                />
                <input
                  type="text"
                  id="auth-name"
                name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Enter your full name"
                  className="input"
                  style={{ paddingLeft: 'var(--space-12)' }}
                  required={!isLogin}
                />
              </div>
            </div>
          )}

          <div style={{ marginBottom: 'var(--space-4)' }}>
            <label htmlFor="auth-email" style={{
              display: 'block',
              fontSize: 'var(--font-size-sm)',
              fontWeight: '600',
              color: 'var(--neutral-700)',
              marginBottom: 'var(--space-2)',
            }}>
              Email Address
            </label>
            <div style={{ position: 'relative' }}>
              <Mail 
                size={20} 
                color="var(--neutral-400)"
                style={{
                  position: 'absolute',
                  left: 'var(--space-3)',
                  top: '50%',
                  transform: 'translateY(-50%)',
                }}
              />
              <input
                type="email"
                id="auth-email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="Enter your email"
                className="input"
                style={{ paddingLeft: 'var(--space-12)' }}
                required
              />
            </div>
          </div>

          {mode !== 'forgot' && (
          <div style={{ marginBottom: !isLogin ? 'var(--space-4)' : 'var(--space-6)' }}>
            <label htmlFor="auth-password" style={{
              display: 'block',
              fontSize: 'var(--font-size-sm)',
              fontWeight: '600',
              color: 'var(--neutral-700)',
              marginBottom: 'var(--space-2)',
            }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <Lock 
                size={20} 
                color="var(--neutral-400)"
                style={{
                  position: 'absolute',
                  left: 'var(--space-3)',
                  top: '50%',
                  transform: 'translateY(-50%)',
                }}
              />
              <input
                type={showPassword ? 'text' : 'password'}
                id="auth-password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                placeholder="Enter your password"
                minLength={isLogin ? undefined : MIN_PASSWORD}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                className="input"
                style={{ paddingLeft: 'var(--space-12)', paddingRight: 'var(--space-12)' }}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: 'var(--space-3)',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--neutral-400)',
                }}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>
          )}

          {!isLogin && (
            <div style={{ marginBottom: 'var(--space-6)' }}>
              <label htmlFor="auth-confirmPassword" style={{
                display: 'block',
                fontSize: 'var(--font-size-sm)',
                fontWeight: '600',
                color: 'var(--neutral-700)',
                marginBottom: 'var(--space-2)',
              }}>
                Confirm Password
              </label>
              <div style={{ position: 'relative' }}>
                <Lock 
                  size={20} 
                  color="var(--neutral-400)"
                  style={{
                    position: 'absolute',
                    left: 'var(--space-3)',
                    top: '50%',
                    transform: 'translateY(-50%)',
                  }}
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="auth-confirmPassword"
                name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  placeholder="Confirm your password"
                  className="input"
                  style={{ paddingLeft: 'var(--space-12)' }}
                  required={!isLogin}
                />
              </div>
              {formData.password !== formData.confirmPassword && formData.confirmPassword && (
                <p style={{
                  color: 'var(--error-600)',
                  fontSize: 'var(--font-size-xs)',
                  marginTop: 'var(--space-1)',
                }}>
                  Passwords do not match
                </p>
              )}
            </div>
          )}

          {mode === 'signup' && (
            <label style={{ display: 'flex', gap: 'var(--space-3)', marginBottom: 'var(--space-6)', fontSize: 'var(--font-size-sm)' }}>
              <input type="checkbox" required style={{ width: '20px', height: '20px', flexShrink: 0, accentColor: 'var(--primary-600)' }} />
              <span>
                I'm {MIN_AGE} or over, and I agree that MindMate stores what I choose to save, including about my
                health, as the <Link to="/privacy" target="_blank" style={{ color: 'var(--primary-700)' }}>privacy policy</Link> describes.
              </span>
            </label>
          )}

          <button
            type="submit"
            disabled={isBusy}
            className="btn btn-primary"
            style={{
              width: '100%',
              marginBottom: 'var(--space-6)',
              opacity: isBusy ? 0.7 : 1,
            }}
          >
            {isBusy ? 'Please wait...' : { login: 'Sign In', signup: 'Create Account', forgot: 'Email me a reset link' }[mode]}
          </button>
        </form>

        {/* Toggle Form */}
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: 'var(--neutral-600)', fontSize: 'var(--font-size-sm)' }}>
            {mode === 'login' ? "Don't have an account?" : mode === 'signup' ? 'Already have an account?' : 'Remembered it?'}
            {' '}
            <button
              onClick={() => changeMode(mode === 'login' ? 'signup' : 'login')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--primary-700)',
                fontWeight: '600',
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              {mode === 'login' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
          {mode === 'login' && (
            <button className="btn btn-sm btn-ghost" onClick={() => changeMode('forgot')}>
              Forgot your password?
            </button>
          )}
        </div>

        <div className="footer" style={{ marginTop: 'var(--space-6)' }}>
          <CareNotice />
          <Link to="/privacy">Privacy policy</Link>
        </div>
      </div>
    </main>
  );
}