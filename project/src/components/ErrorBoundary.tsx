import { Component, type ReactNode } from 'react';
import { reportError } from '../lib/backend';
import { FIND_A_HELPLINE } from '../lib/helplines';

// Shown in place of a page that broke. Uses plain links, so that it works even
// if the rest of the app does not, and always offers a way to crisis support.
export default class ErrorBoundary extends Component<{ children: ReactNode }, { hasFailed: boolean }> {
  state = { hasFailed: false };

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  componentDidCatch(error: unknown) {
    reportError(error);
  }

  render() {
    if (!this.state.hasFailed) return this.props.children;
    return (
      <div className="card" role="alert" style={{ maxWidth: '560px', margin: 'var(--space-8) auto' }}>
        <h1 style={{ fontSize: 'var(--font-size-2xl)' }}>Something went wrong</h1>
        <p>This page stopped working. What you saved before is safe. Loading it again usually helps.</p>
        <button className="btn btn-primary" onClick={() => window.location.reload()}>Load again</button>
        <p style={{ margin: 'var(--space-6) 0 0' }}>
          Need support now? Open <a href="/emergency">crisis support</a>, or find a helpline at{' '}
          <a href={FIND_A_HELPLINE}>findahelpline.com</a>.
        </p>
      </div>
    );
  }
}
