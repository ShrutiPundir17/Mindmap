import type { ReactNode } from 'react';
import { useApp } from '../contexts/AppContext';

// Waits for saved data, so pages never show an empty account by mistake.
// Chat and Emergency do not use this: they must always be available.
export default function NeedsData({ children }: { children: ReactNode }) {
  const { state, reload } = useApp();

  if (state.status === 'ready') return children;
  if (state.status === 'loading') return <p role="status">Loading your data...</p>;
  return (
    <div className="card" role="alert">
      <h1 style={{ fontSize: 'var(--font-size-xl)' }}>We couldn't load your data</h1>
      <p>Nothing has been lost. Check your connection and try again.</p>
      <button className="btn btn-primary" onClick={reload}>Try again</button>
    </div>
  );
}
