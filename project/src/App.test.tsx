import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import * as server from './test/fakeBackend';

vi.mock('./lib/backend', () => import('./test/fakeBackend'));

const EMAIL = 'asha@example.com';

function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );
}

function signedIn(data: Parameters<typeof server.addAccount>[2] = {}) {
  const account = server.addAccount(EMAIL, 'password123', data);
  server.startSession(account);
  return account;
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const pageTitle = (name: string | RegExp) => screen.findByRole('heading', { level: 1, name });
const type = (placeholder: string | RegExp, value: string) =>
  fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });

function sendChat(message: string) {
  type(/Share what's on your mind/, message);
  fireEvent.keyPress(screen.getByPlaceholderText(/Share what's on your mind/), { key: 'Enter', charCode: 13 });
}

const hotlines = () => within(screen.getByRole('region', { name: 'Crisis support' }));

beforeEach(() => server.reset());
afterEach(() => vi.useRealTimers());

describe('pages', () => {
  it.each([
    ['/', /Good (morning|afternoon|evening), Test User/],
    ['/chat', 'Companion chat'],
    ['/mood', 'How are you feeling?'],
    ['/habits', 'Habits'],
    ['/support', 'Support Rooms'],
    ['/emergency', 'Crisis Support'],
    ['/profile', 'Test User'],
  ])('renders %s', async (path, heading) => {
    signedIn();
    renderApp(path);
    expect(await pageTitle(heading)).toBeTruthy();
  });
});

describe('without an account', () => {
  it.each([
    ['/emergency', 'Crisis Support'],
    ['/privacy', 'Privacy policy'],
  ])('%s can be read', async (path, heading) => {
    server.control.isOffline = true;
    renderApp(path);
    expect(await pageTitle(heading)).toBeTruthy();
    expect(screen.queryByPlaceholderText('Enter your email')).toBeNull();
  });

  it('other pages ask for a sign-in, and link to both', async () => {
    renderApp('/mood');
    await screen.findByRole('button', { name: 'Sign In' });
    expect(screen.getByRole('link', { name: 'crisis support' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Privacy policy' })).toBeTruthy();
  });
});

describe('helplines', () => {
  const link = (name: string | RegExp) => screen.getByRole('link', { name });

  it('follow the country someone chooses, and remember it', async () => {
    signedIn();
    localStorage.setItem('mindmate_country', 'US');
    const app = renderApp('/emergency');
    await pageTitle('Crisis Support');
    await screen.findByRole('button', { name: 'Sign Out' }); // The page shows before sign-in finishes.
    expect(link('911').getAttribute('href')).toBe('tel:911');

    fireEvent.change(screen.getByLabelText('Helplines for'), { target: { value: 'IN' } });
    const main = await screen.findByRole('link', { name: 'Call 14416 (Tele MANAS)' });
    expect(main.getAttribute('href')).toBe('tel:14416');
    expect(link('112').getAttribute('href')).toBe('tel:112');
    expect(screen.queryByText(/988/)).toBeNull();

    app.unmount();
    renderApp('/emergency');
    await pageTitle('Crisis Support');
    expect(link('Call 14416 (Tele MANAS)')).toBeTruthy();
  });

  it('never show another country’s number when the country is not known', async () => {
    signedIn();
    localStorage.setItem('mindmate_country', 'other');
    renderApp('/emergency');
    await pageTitle('Crisis Support');
    expect(link('Find a free helpline in your country').getAttribute('href')).toBe('https://findahelpline.com');
    expect(document.querySelector('a[href^="tel:"]')).toBeNull();
    expect(screen.getByText(/Call your local emergency number/)).toBeTruthy();
  });
});

describe('deleting', () => {
  const at = (hour: number) => new Date(2026, 0, 5, hour);
  const moods = Array.from({ length: 7 }, (_, i) => ({ id: `m${i}`, mood: 'sad', intensity: 5, notes: `note ${i}`, timestamp: at(i) }));

  it('a mood asks first, and is gone for good', async () => {
    const account = signedIn({ moods });
    renderApp('/mood');
    await screen.findByText('note 6');
    expect(screen.queryByText('note 0')).toBeNull();
    fireEvent.click(button('Show more')); // Older entries can be deleted too.

    const open = () => fireEvent.click(button('Delete sad, Jan 5, 12:00 AM'));
    open();
    expect(document.activeElement).toBe(button('Keep'));
    fireEvent.click(button('Keep'));
    expect(document.activeElement).toBe(button('Delete sad, Jan 5, 12:00 AM'));
    expect(account.data.moods).toHaveLength(7);

    open();
    fireEvent.click(button('Delete'));
    await waitFor(() => expect(screen.queryByText('note 0')).toBeNull());
    expect(account.data.moods.map(({ id }) => id)).not.toContain('m0');
    expect(account.data.moods).toHaveLength(6);
  });

  it('a habit stays, and says so, when the server cannot be reached', async () => {
    const account = signedIn({ habits: [{ id: 'h', name: 'Walk', description: '', category: 'exercise', completions: [] }] });
    renderApp('/habits');
    fireEvent.click(await screen.findByRole('button', { name: 'Delete Walk' }));
    server.control.isOffline = true;
    fireEvent.click(button('Delete'));
    expect(await screen.findByText(/That wasn't deleted/)).toBeTruthy();
    expect(account.data.habits).toHaveLength(1);

    server.control.isOffline = false;
    fireEvent.click(button('Delete'));
    await waitFor(() => expect(screen.queryByText('Walk')).toBeNull());
    expect(account.data.habits).toHaveLength(0);
  });

  it('the chat clears every message', async () => {
    const account = signedIn();
    renderApp('/chat');
    await pageTitle('Companion chat');
    expect(screen.queryByRole('button', { name: 'Clear chat' })).toBeNull();
    sendChat('I want to die');
    fireEvent.click(await screen.findByRole('button', { name: 'Clear chat' }));
    fireEvent.click(button('Delete'));
    await waitFor(() => expect(screen.queryByText('I want to die')).toBeNull());
    expect(account.data.chatHistory).toHaveLength(0);
  });
});

describe('getting around', () => {
  const menu = () => document.getElementById('menu')!;

  it('opens the phone menu, and closes it with Escape or by going to a page', async () => {
    signedIn();
    renderApp('/chat');
    await pageTitle('Companion chat');
    const open = button('Open menu');
    fireEvent.click(open);
    expect(open.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(menu());
    expect(document.getElementById('main')!.hasAttribute('inert')).toBe(true);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(open.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(open);

    fireEvent.click(open);
    fireEvent.click(within(menu()).getByRole('link', { name: 'Habits' }));
    await pageTitle('Habits');
    expect(open.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(document.getElementById('main'));
    expect(document.title).toBe('Habits | MindMate');
  });

  it('says that support rooms are only a preview', async () => {
    signedIn();
    renderApp('/support');
    await pageTitle('Support Rooms');
    expect(screen.getByText(/Messages you type aren't sent to anyone/)).toBeTruthy();
    fireEvent.click(button(/Recovery Support/));
    type(/Nothing is sent/, 'Hello');
    fireEvent.click(button('Add to example'));
    expect(screen.getByText('Hello')).toBeTruthy();
    fireEvent.click(button('Back to rooms'));
    expect(screen.queryByText('Hello')).toBeNull();
  });
});

describe('mood chart', () => {
  const entry = (mood: string, daysAgo: number) => {
    const timestamp = new Date();
    timestamp.setDate(timestamp.getDate() - daysAgo);
    return { id: crypto.randomUUID(), mood, intensity: 5, notes: '', timestamp };
  };

  it('shows each range, and reads days out with the arrow keys', async () => {
    signedIn({ moods: [entry('happy', 0), entry('sad', 2), entry('terrible', 20)] });
    renderApp('/mood');
    await pageTitle('How are you feeling?');
    const chart = () => screen.getByRole('img', { name: /Mood over the last/ });
    expect(chart().getAttribute('aria-label')).toContain('2 of 7 days logged, average 6.5 out of 10');
    // Two days that are not next to each other are not joined.
    expect(chart().querySelector('path')!.getAttribute('d')!.match(/L/)).toBeNull();

    fireEvent.keyDown(chart(), { key: 'ArrowLeft' });
    expect(screen.getByText(/, .* out of 10$/).textContent).toMatch(/9\.0 out of 10/);
    fireEvent.keyDown(chart(), { key: 'ArrowLeft' });
    expect(screen.getByText(/, .* out of 10$/).textContent).toMatch(/4\.0 out of 10/);

    fireEvent.click(button('30 days'));
    expect(chart().getAttribute('aria-label')).toContain('3 of 30 days logged');
  });

  it('invites the first entry when there is nothing to draw', async () => {
    signedIn();
    renderApp('/mood');
    expect(await screen.findByText(/Log your first mood to start your chart/)).toBeTruthy();
  });
});

describe('accounts', () => {
  function fillSignUp() {
    fireEvent.click(button('Sign up'));
    type('Enter your full name', 'Asha');
    type('Enter your email', EMAIL);
    type('Enter your password', 'correct horse');
    type('Confirm your password', 'correct horse');
    fireEvent.click(button('Create Account'));
    // Nothing happens without agreeing to the privacy policy.
    expect(server.accountExists(EMAIL)).toBe(false);
    fireEvent.click(screen.getByRole('checkbox', { name: /18 or over, and I agree/ }));
    fireEvent.click(button('Create Account'));
  }

  it('signs up, signs out, and keeps data for next time', async () => {
    renderApp('/habits');
    await screen.findByRole('button', { name: 'Sign In' });
    fillSignUp();

    await pageTitle('Habits');
    fireEvent.click(button('Add Morning Meditation'));
    await screen.findByText('0/1');
    fireEvent.click(button('Sign Out'));

    await screen.findByRole('button', { name: 'Sign In' });
    type('Enter your email', EMAIL);
    type('Enter your password', 'wrong');
    fireEvent.click(button('Sign In'));
    await screen.findByText('Invalid email or password');
    // The email is still filled in, so only the password needs retyping.
    expect((screen.getByPlaceholderText('Enter your email') as HTMLInputElement).value).toBe(EMAIL);

    type('Enter your password', 'correct horse');
    fireEvent.click(button('Sign In'));
    await pageTitle('Habits');
    expect(await screen.findByText('0/1')).toBeTruthy();
  });

  it('asks new people to confirm their email', async () => {
    server.control.mustConfirmEmail = true;
    renderApp();
    await screen.findByRole('button', { name: 'Sign In' });
    fillSignUp();
    expect(await screen.findByText(/Check your email for a link/)).toBeTruthy();
    expect(button('Sign In')).toBeTruthy();
  });

  it('sends a password reset link', async () => {
    renderApp();
    fireEvent.click(await screen.findByRole('button', { name: 'Forgot your password?' }));
    type('Enter your email', EMAIL);
    fireEvent.click(button('Email me a reset link'));
    expect(await screen.findByText(/If that email has an account/)).toBeTruthy();
    expect(server.control.resetEmails).toEqual([EMAIL]);
  });

  it('asks for a new password after a reset link is opened', async () => {
    const account = signedIn();
    renderApp();
    await pageTitle(/Good (morning|afternoon|evening)/);
    act(() => server.openPasswordResetLink());
    fireEvent.change(screen.getByLabelText(/New password/), { target: { value: 'a new password' } });
    fireEvent.click(button('Save password'));
    await pageTitle(/Good (morning|afternoon|evening)/);
    expect(account.password).toBe('a new password');
  });
});

describe('home', () => {
  it('ticks a habit, and remembers the last mood', async () => {
    const account = signedIn({
      moods: [{ id: '1', mood: 'sad', intensity: 5, notes: '', timestamp: new Date() }],
      habits: [{ id: 'h', name: 'Walk', description: '', category: 'exercise', completions: [] }],
    });
    renderApp();
    expect(await screen.findByText(/You felt sad less than a minute ago/)).toBeTruthy();
    fireEvent.click(button('Walk, done today'));
    await waitFor(() => expect(account.data.habits[0].completions).toHaveLength(1));
    expect(screen.getByText(/1 of 1 done/)).toBeTruthy();
  });

  it('says that a new mood is saved, and starts over', async () => {
    const account = signedIn();
    renderApp('/mood');
    fireEvent.click(await screen.findByRole('button', { name: 'happy' }));
    fireEvent.click(button('Save mood'));
    expect(await screen.findByText('Saved. You felt happy.')).toBeTruthy();
    expect(account.data.moods).toMatchObject([{ mood: 'happy', intensity: 5 }]);
    expect(button('happy').getAttribute('aria-pressed')).toBe('false');
  });
});

describe('profile', () => {
  it('saves a new name and avatar', async () => {
    const account = signedIn();
    account.user.avatar = '🦋'; // From when avatars were emoji: still shown.
    renderApp('/profile');
    fireEvent.click(await screen.findByRole('button', { name: 'Edit name' }));
    expect(screen.getAllByText('🦋').length).toBeGreaterThan(0);
    const input = screen.getByLabelText('Your name');
    fireEvent.change(input, { target: { value: 'New Name' } });
    fireEvent.blur(input);
    await waitFor(() => expect(account.user.name).toBe('New Name'));
    fireEvent.click(button('Use the dusk colours'));
    await waitFor(() => expect(button('Use the dusk colours').getAttribute('aria-pressed')).toBe('true'));
    expect(account.user).toMatchObject({ name: 'New Name', avatar: 'dusk' });
  });

  it('deletes the account only after typing DELETE', async () => {
    signedIn();
    renderApp('/profile');
    fireEvent.click(await screen.findByRole('button', { name: 'Settings' }));
    fireEvent.click(button('Delete Account'));
    expect((button('Delete everything') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText(/Type DELETE/), { target: { value: 'DELETE' } });
    fireEvent.click(button('Delete everything'));
    await screen.findByRole('button', { name: 'Sign In' });
    expect(server.accountExists(EMAIL)).toBe(false);
  });
});

describe('chat', () => {
  it('shows hotlines immediately in a crisis, and still after a refresh', async () => {
    signedIn();
    localStorage.setItem('mindmate_country', 'US');
    const app = renderApp('/chat');
    await pageTitle('Companion chat');
    sendChat('I want to die');
    expect(hotlines().getByRole('link', { name: /Call 988/ }).getAttribute('href')).toBe('tel:988');
    expect(hotlines().getByRole('link', { name: 'Find more helplines' })).toBeTruthy();
    await act(async () => {});

    app.unmount();
    renderApp('/chat');
    expect(await screen.findByText('I want to die')).toBeTruthy();
    expect(hotlines().getByRole('link', { name: /Call 988/ })).toBeTruthy();
  });

  it('shows hotlines even when the server cannot be reached', async () => {
    signedIn();
    localStorage.setItem('mindmate_country', 'GB');
    server.control.isOffline = true;
    renderApp('/chat');
    await pageTitle('Companion chat');
    sendChat('I want to die');
    expect(hotlines().getByRole('link', { name: /Call 116 123/ })).toBeTruthy();
    expect(await screen.findByText(/last message wasn't saved/)).toBeTruthy();
  });

  it('replies to an everyday message without hotlines', async () => {
    signedIn();
    renderApp('/chat');
    await pageTitle('Companion chat');
    vi.useFakeTimers();
    sendChat("I'm not feeling good");
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(screen.getByText(/these feelings are valid/)).toBeTruthy();
    expect(screen.getAllByText("I'm not feeling good")).toHaveLength(1);
    expect(screen.queryByRole('region', { name: 'Crisis support' })).toBeNull();
  });
});

describe('when the server cannot be reached', () => {
  it('offers a retry instead of showing an empty account', async () => {
    signedIn({ moods: [{ id: '1', mood: 'happy', intensity: 5, notes: '', timestamp: new Date() }] });
    server.control.isOffline = true;
    renderApp('/mood');
    await screen.findByText("We couldn't load your data");
    server.control.isOffline = false;
    fireEvent.click(button('Try again'));
    expect(await screen.findByRole('img', { name: /1 of 7 days logged, average 9\.0/ })).toBeTruthy();
  });

  it('keeps what was typed when a mood is not saved', async () => {
    signedIn();
    renderApp('/mood');
    await pageTitle('How are you feeling?');
    fireEvent.click(button('sad'));
    type(/What's behind it/, 'a long private note');
    server.control.isOffline = true;
    fireEvent.click(button('Save mood'));
    expect(await screen.findByText(/Your mood wasn't saved/)).toBeTruthy();
    expect(screen.getByDisplayValue('a long private note')).toBeTruthy();
  });

  it('undoes a habit tick that was not saved', async () => {
    signedIn({ habits: [{ id: 'h', name: 'Walk', description: '', category: 'exercise', completions: [] }] });
    renderApp('/habits');
    await screen.findByText('0/1');
    server.control.isOffline = true;
    fireEvent.click(button('Walk, done today'));
    expect(screen.getByText('1/1')).toBeTruthy();
    expect(await screen.findByText('0/1')).toBeTruthy();
    expect(screen.getByText(/wasn't saved/)).toBeTruthy();
  });
});

describe('habits', () => {
  it('reset at midnight while the app is open', async () => {
    vi.useFakeTimers({ now: new Date(2026, 2, 1, 23, 58) });
    signedIn({ habits: [{ id: 'h', name: 'Walk', description: '', category: 'exercise', completions: ['2026-03-01'] }] });
    renderApp('/habits');
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(screen.getByText('1/1')).toBeTruthy();
    await act(() => vi.advanceTimersByTimeAsync(3 * 60_000));
    expect(screen.getByText('0/1')).toBeTruthy();
  });
});

describe('importing data saved in the browser', () => {
  const when = '2026-12-01T10:00:00.000Z';
  function saveOldData(email: string) {
    localStorage.setItem('mindmate_accounts', JSON.stringify({ [email]: { user: { id: '17' }, salt: 's', hash: 'h' } }));
    localStorage.setItem(
      'mindmate_data_17',
      JSON.stringify({
        moods: [{ id: '1', mood: 'happy', intensity: 5, notes: 'n', timestamp: when }],
        habits: [{ id: '2', name: 'Walk', description: '', category: 'exercise', streak: 4, completed: true, lastCompleted: when }],
        chatHistory: [
          { userMessage: { id: '3', type: 'user', content: 'hi', timestamp: when }, aiResponse: { id: '4', type: 'ai', content: 'hello', timestamp: when } },
        ],
      })
    );
  }

  it('uploads nothing until asked, then moves everything once', async () => {
    saveOldData(EMAIL);
    const account = signedIn();
    renderApp('/mood');
    await screen.findByText(/1 mood, 1 habit and 2 chat messages/);
    expect(account.data.moods).toHaveLength(0);

    // A failed attempt keeps the browser copy and can be repeated safely.
    server.control.isOffline = true;
    fireEvent.click(button('Import'));
    await screen.findByText(/import did not finish/);
    expect(localStorage.getItem('mindmate_data_17')).not.toBeNull();

    server.control.isOffline = false;
    fireEvent.click(button('Import'));
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Import saved data' })).toBeNull());
    expect(account.data.moods).toHaveLength(1);
    expect(account.data.habits[0].completions).toHaveLength(1);
    expect(account.data.chatHistory.map(m => m.content)).toEqual(['hi', 'hello']);
    expect(localStorage.length).toBe(0);
  });

  it("never offers one person another person's data", async () => {
    saveOldData('someone.else@example.com');
    signedIn();
    renderApp('/mood');
    await pageTitle('How are you feeling?');
    expect(screen.queryByRole('region', { name: 'Import saved data' })).toBeNull();
    expect(localStorage.getItem('mindmate_data_17')).not.toBeNull();
  });

  it('deletes the browser copy only after confirming', async () => {
    saveOldData(EMAIL);
    const account = signedIn();
    renderApp('/mood');
    fireEvent.click(await screen.findByRole('button', { name: 'Delete without importing' }));
    expect(localStorage.getItem('mindmate_data_17')).not.toBeNull();
    fireEvent.click(button('Yes, delete it permanently'));
    expect(localStorage.length).toBe(0);
    expect(account.data.moods).toHaveLength(0);
  });
});
