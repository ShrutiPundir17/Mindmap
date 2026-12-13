import React, { useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import * as backend from '../lib/backend';
import { hasBrowserAccount } from '../lib/browserData';
import { MIN_AGE } from '../lib/policy';
import CareNotice from './CareNotice';
import { MIN_PASSWORD } from './ResetPassword';
import { Eye, EyeOff } from 'lucide-react';
import { moodOptions } from '../lib/moods';
import { prefersStillness } from '../lib/shader';
import Figure from './Figure';
import MoodDot from './MoodDot';
import Sky from './Sky';

const FEELINGS = ['good', 'sad', 'happy', 'stressed', 'okay', 'anxious', 'ecstatic', 'down'].map(
  name => moodOptions.find(mood => mood.name === name)!
);

// The figure moves from one feeling to the next, to show what the app is about.
function Intro() {
  const [turn, setTurn] = useState(0);
  const { name, color, value } = FEELINGS[turn % FEELINGS.length];

  useEffect(() => {
    if (prefersStillness()) return;
    const timer = setInterval(() => setTurn(turn => turn + 1), 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      <Figure className="stage-figure" score={value} zoom={1.5} lift={0.06} glow={0.7} />
      <div className="stage-text">
        <p className="brand"><MoodDot score={value} size={26} />MindMate</p>
        <h1 className="display">A place for how you feel</h1>
        <p className="auth-feeling" aria-hidden="true">
          Today feels <span key={name} style={{ '--mood': color } as CSSProperties}>{name}</span>
        </p>
      </div>
    </>
  );
}

export default function AuthForm() {
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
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

  const isMismatch = formData.confirmPassword !== '' && formData.password !== formData.confirmPassword;

  return (
    <>
      <Sky />
      <main className="stage auth">
        <Intro />
        <div className="card stage-panel auth-form">
          {error && <p role="alert" className="alert">{error}</p>}
          {notice && <p role="status" className="notice">{notice}</p>}
          {!notice && hasBrowserAccount() && (
            <p className="muted">
              Used MindMate in this browser before? Accounts have moved online. Sign up again with the same
              email and we'll offer to bring over your saved moods, habits and chats.
            </p>
          )}

          <form onSubmit={handleSubmit}>
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-name">Full Name</label>
                <input
                  type="text"
                  id="auth-name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  className="input"
                  required
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email">Email Address</label>
              <input
                type="email"
                id="auth-email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="Enter your email"
                autoComplete="email"
                className="input"
                required
              />
            </div>

            {mode !== 'forgot' && (
              <div>
                <label htmlFor="auth-password">Password</label>
                <div className="password">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="auth-password"
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    placeholder="Enter your password"
                    minLength={mode === 'login' ? undefined : MIN_PASSWORD}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    className="input"
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-ghost icon-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'signup' && (
              <>
                <div>
                  <label htmlFor="auth-confirmPassword">Confirm Password</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="auth-confirmPassword"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    placeholder="Confirm your password"
                    autoComplete="new-password"
                    className="input"
                    aria-describedby={isMismatch ? 'auth-mismatch' : undefined}
                    required
                  />
                  {isMismatch && <p id="auth-mismatch" className="error-text">Passwords do not match</p>}
                </div>
                <label className="consent">
                  <input type="checkbox" required />
                  <span>
                    I'm {MIN_AGE} or over, and I agree that MindMate stores what I choose to save, including about my
                    health, as the <Link to="/privacy" target="_blank">privacy policy</Link> describes.
                  </span>
                </label>
              </>
            )}

            <button type="submit" disabled={isBusy} className="btn btn-primary btn-lg">
              {isBusy ? 'Please wait...' : { login: 'Sign In', signup: 'Create Account', forgot: 'Email me a reset link' }[mode]}
            </button>
          </form>

          <p className="switch">
            {mode === 'login' ? "Don't have an account?" : mode === 'signup' ? 'Already have an account?' : 'Remembered it?'}{' '}
            <button onClick={() => changeMode(mode === 'login' ? 'signup' : 'login')}>
              {mode === 'login' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
          {mode === 'login' && (
            <p className="switch">
              <button onClick={() => changeMode('forgot')}>Forgot your password?</button>
            </p>
          )}

          <div className="footer">
            <CareNotice />
            <Link to="/privacy">Privacy policy</Link>
          </div>
        </div>
      </main>
    </>
  );
}
