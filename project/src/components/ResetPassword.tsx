import { useState, type FormEvent } from 'react';
import { useAuth } from '../contexts/AuthContext';

export const MIN_PASSWORD = 8;

export default function ResetPassword() {
  const { finishPasswordReset } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsBusy(true);
    setError('');
    try {
      await finishPasswordReset(password);
    } catch (problem) {
      setError((problem as Error).message);
      setIsBusy(false);
    }
  };

  return (
    <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--space-6)' }}>
      <form onSubmit={handleSubmit} className="card" style={{ width: '100%', maxWidth: '400px' }}>
        <h1 style={{ fontSize: 'var(--font-size-2xl)' }}>Choose a new password</h1>
        <label htmlFor="new-password" style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600 }}>
          New password (at least {MIN_PASSWORD} characters)
        </label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          className="input"
          minLength={MIN_PASSWORD}
          required
          value={password}
          onChange={e => setPassword(e.target.value)}
          style={{ margin: 'var(--space-2) 0 var(--space-4)' }}
        />
        {error && <p role="alert" style={{ color: 'var(--error-700)', fontSize: 'var(--font-size-sm)' }}>{error}</p>}
        <button className="btn btn-primary" style={{ width: '100%' }} disabled={isBusy}>
          {isBusy ? 'Please wait...' : 'Save password'}
        </button>
      </form>
    </main>
  );
}
