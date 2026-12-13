import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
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
    ['/profile', 'Profile'],
  ])('renders %s', (path, heading) => {
    restoreSession();
    renderApp(path);
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeTruthy();
  });
});

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const type = (placeholder: string | RegExp, value: string) =>
  fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });

function sendChat(message: string) {
  type(/Share what's on your mind/, message);
  fireEvent.keyPress(screen.getByPlaceholderText(/Share what's on your mind/), { key: 'Enter', charCode: 13 });
}

describe('accounts', () => {
  it('keeps data through sign-out, a refresh and signing back in', async () => {
    const app = renderApp('/habits');
    fireEvent.click(button('Sign up'));
    type('Enter your full name', 'Asha');
    type('Enter your email', 'Asha@Example.com');
    type('Enter your password', 'correct horse');
    type('Confirm your password', 'correct horse');
    fireEvent.click(button('Create Account'));

    await screen.findByRole('heading', { level: 1, name: 'Habit Builder' });
    fireEvent.click(screen.getAllByRole('button', { name: 'Add' })[0]);
    expect(localStorage.getItem('mindmate_accounts')).not.toContain('correct horse');
    fireEvent.click(button('Sign Out'));

    app.unmount();
    renderApp('/habits');
    type('Enter your email', 'asha@example.com');
    type('Enter your password', 'wrong');
    fireEvent.click(button('Sign In'));
    await screen.findByText('Invalid email or password');

    type('Enter your email', 'asha@example.com');
    type('Enter your password', 'correct horse');
    fireEvent.click(button('Sign In'));
    await screen.findByRole('heading', { level: 1, name: 'Habit Builder' });
    await waitFor(() => expect(screen.getByText('0/1')).toBeTruthy());
  });
});

describe('chat', () => {
  afterEach(() => vi.useRealTimers());

  it('shows hotlines immediately in a crisis, and still after a refresh', () => {
    restoreSession();
    const app = renderApp('/chat');
    sendChat('I want to die');

    const hotlines = () => within(screen.getByRole('region', { name: 'Crisis support' }));
    expect(hotlines().getByRole('link', { name: /call 988/ }).getAttribute('href')).toBe('tel:988');
    expect(hotlines().getByRole('link', { name: /Outside the US/ })).toBeTruthy();

    app.unmount();
    renderApp('/chat');
    expect(screen.getByText('I want to die')).toBeTruthy();
    expect(hotlines().getByRole('link', { name: /call 988/ })).toBeTruthy();
  });

  it('replies to an everyday message without hotlines', () => {
    vi.useFakeTimers();
    restoreSession();
    renderApp('/chat');
    sendChat("I'm not feeling good");
    act(() => void vi.advanceTimersByTime(3000));
    expect(screen.getByText(/these feelings are valid/)).toBeTruthy();
    expect(screen.getAllByText("I'm not feeling good")).toHaveLength(1);
    expect(screen.queryByRole('region', { name: 'Crisis support' })).toBeNull();
  });
});

describe('habits', () => {
  afterEach(() => vi.useRealTimers());

  it('resets at midnight while the app is open, and keeps the streak', () => {
    vi.useFakeTimers({ now: new Date(2026, 2, 1, 23, 58) });
    restoreSession();
    localStorage.setItem(
      'mindmate_data_1',
      JSON.stringify({
        habits: [{ id: 'h', name: 'Walk', description: '', category: 'exercise', completions: ['2026-03-01'] }],
      })
    );
    renderApp('/habits');
    expect(screen.getByText('1/1')).toBeTruthy();
    act(() => void vi.advanceTimersByTime(3 * 60_000));
    expect(screen.getByText('0/1')).toBeTruthy();
    expect(screen.getAllByText('1').length).toBeGreaterThan(0);
  });
});
