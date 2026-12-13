import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import App from './App';

function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );
}

// Same shape the app saves on sign-up, so this is what a page refresh restores.
function restoreSession() {
  localStorage.setItem(
    'mindmate_user',
    JSON.stringify({
      id: '1',
      email: 'test@example.com',
      name: 'Test User',
      avatar: '👤',
      joinedDate: new Date('2025-06-15T12:00:00Z'),
    })
  );
}

describe('signed out', () => {
  it('shows the sign-in form', () => {
    renderApp();
    expect(screen.getByRole('button', { name: 'Sign In' })).toBeTruthy();
  });
});

describe('signed in', () => {
  it.each([
    ['/', /Welcome back, Test User/],
    ['/chat', 'AI Companion Chat'],
    ['/mood', 'Mood Tracker'],
    ['/habits', 'Habit Builder'],
    ['/support', 'Support Rooms'],
    ['/emergency', 'Crisis Support'],
  ])('renders %s', (path, heading) => {
    restoreSession();
    renderApp(path);
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeTruthy();
  });

  // Known bug, to be fixed in Phase 1: joinedDate is restored as a string, which
  // date-fns rejects. When fixed, replace this with a '/profile' row above.
  it('crashes on /profile after a refresh', () => {
    restoreSession();
    expect(() => renderApp('/profile')).toThrow('Invalid time value');
  });
});
