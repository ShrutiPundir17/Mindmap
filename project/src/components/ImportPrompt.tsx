import { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import * as backend from '../lib/backend';
import { clearBrowserData, readBrowserData } from '../lib/browserData';

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// Offers to move data saved before accounts were on the server. Nothing is
// uploaded unless the person chooses to.
export default function ImportPrompt() {
  const { state } = useAuth();
  const { reload } = useApp();
  const email = state.user!.email;
  const [data, setData] = useState(() => readBrowserData(email));
  const [isBusy, setIsBusy] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [error, setError] = useState('');

  if (!data) return null;

  const remove = () => {
    clearBrowserData(email);
    setData(null);
  };

  const importData = async () => {
    setIsBusy(true);
    setError('');
    try {
      await backend.saveMoods(data.moods);
      await backend.saveHabits(data.habits);
      await backend.saveMessages(data.chatHistory);
    } catch {
      setError('The import did not finish. Your data is still safe in this browser. Please try again.');
      setIsBusy(false);
      return;
    }
    remove();
    await reload();
  };

  return (
    <section
      aria-label="Import saved data"
      className="card"
      style={{ marginBottom: 'var(--space-6)', background: 'var(--primary-50)', border: '1px solid var(--primary-300)' }}
    >
      <h2 style={{ fontSize: 'var(--font-size-lg)', marginBottom: 'var(--space-2)' }}>
        Move your saved data to your account?
      </h2>
      <p style={{ fontSize: 'var(--font-size-sm)' }}>
        This browser has {count(data.moods.length, 'mood')}, {count(data.habits.length, 'habit')} and{' '}
        {count(data.chatHistory.length, 'chat message')} from before. Importing stores them in your private account and
        removes them from this browser.
      </p>
      {error && <p role="alert" style={{ color: 'var(--error-700)', fontSize: 'var(--font-size-sm)' }}>{error}</p>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
        {isConfirmingDelete ? (
          <>
            <button className="btn btn-sm" style={{ background: 'var(--error-600)', color: 'white' }} onClick={remove}>
              Yes, delete it permanently
            </button>
            <button className="btn btn-sm btn-secondary" onClick={() => setIsConfirmingDelete(false)}>Keep it</button>
          </>
        ) : (
          <>
            <button className="btn btn-sm btn-primary" onClick={importData} disabled={isBusy}>
              {isBusy ? 'Importing...' : 'Import'}
            </button>
            <button className="btn btn-sm btn-secondary" onClick={() => setData(null)} disabled={isBusy}>Not now</button>
            <button className="btn btn-sm btn-ghost" onClick={() => setIsConfirmingDelete(true)} disabled={isBusy}>
              Delete without importing
            </button>
          </>
        )}
      </div>
    </section>
  );
}
