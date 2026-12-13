import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

// Frame for the pages that can be read without an account.
export default function PublicPage({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} | MindMate`;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [title]);

  return (
    <main className="main public-page">
      <Link to="/" className="btn btn-sm btn-secondary" style={{ marginBottom: 'var(--space-6)' }}>
        <ArrowLeft size={16} aria-hidden="true" />
        Back to MindMate
      </Link>
      {children}
    </main>
  );
}
