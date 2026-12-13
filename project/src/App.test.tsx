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
    ['/', /Welcome back, Test User/],
    ['/chat', 'AI Companion Chat'],
    ['/mood', 'Mood Tracker'],
    ['/habits', 'Habit Builder'],
    ['/support', 'Support Rooms'],
    ['/emergency', 'Crisis Support'],
    ['/profile', 'Profile'],
  ])('renders %s', async (path, heading) => {
    signedIn();
    renderApp(path);
    expect(await pageTitle(heading)).toBeTruthy();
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
  }

  it('signs up, signs out, and keeps data for next time', async () => {
    renderApp('/habits');
    await screen.findByRole('button', { name: 'Sign In' });
    fillSignUp();

    await pageTitle('Habit Builder');
    fireEvent.click(screen.getAllByRole('button', { name: 'Add' })[0]);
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
    await pageTitle('Habit Builder');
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
    await pageTitle(/Welcome back/);
    act(() => server.openPasswordResetLink());
    fireEvent.change(screen.getByLabelText(/New password/), { target: { value: 'a new password' } });
    fireEvent.click(button('Save password'));
    await pageTitle(/Welcome back/);
    expect(account.password).toBe('a new password');
  });
});

describe('profile', () => {
  it('saves a new name and avatar', async () => {
    const account = signedIn();
    renderApp('/profile');
    fireEvent.click(await screen.findByRole('button', { name: 'Edit name' }));
    const input = screen.getByLabelText('Your name');
    fireEvent.change(input, { target: { value: 'New Name' } });
    fireEvent.blur(input);
    await waitFor(() => expect(account.user.name).toBe('New Name'));
    fireEvent.click(button('Use 🦋 as avatar'));
    await waitFor(() => expect(button('Use 🦋 as avatar').getAttribute('aria-pressed')).toBe('true'));
    expect(account.user).toMatchObject({ name: 'New Name', avatar: '🦋' });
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
    const app = renderApp('/chat');
    await pageTitle('AI Companion Chat');
    sendChat('I want to die');
    expect(hotlines().getByRole('link', { name: /call 988/ }).getAttribute('href')).toBe('tel:988');
    expect(hotlines().getByRole('link', { name: /Outside the US/ })).toBeTruthy();
    await act(async () => {});

    app.unmount();
    renderApp('/chat');
    expect(await screen.findByText('I want to die')).toBeTruthy();
    expect(hotlines().getByRole('link', { name: /call 988/ })).toBeTruthy();
  });

  it('shows hotlines even when the server cannot be reached', async () => {
    signedIn();
    server.control.isOffline = true;
    renderApp('/chat');
    await pageTitle('AI Companion Chat');
    sendChat('I want to die');
    expect(hotlines().getByRole('link', { name: /call 988/ })).toBeTruthy();
    expect(await screen.findByText(/last message wasn't saved/)).toBeTruthy();
  });

  it('shows a reply as it arrives, then saves it', async () => {
    const account = signedIn();
    let finish!: () => void;
    server.control.askAI = async (_conversation, onProgress) => {
      onProgress({ content: 'That sounds', isCrisis: false });
      await new Promise<void>(resolve => (finish = resolve));
      return { content: 'That sounds hard', isCrisis: false };
    };
    renderApp('/chat');
    await pageTitle('AI Companion Chat');
    sendChat("I'm not feeling good");
    expect(await screen.findByText('That sounds')).toBeTruthy();
    // It keeps arriving while another page is open.
    fireEvent.click(screen.getByRole('link', { name: 'Habits' }));
    await act(async () => finish());
    fireEvent.click(screen.getByRole('link', { name: 'AI Chat' }));
    expect(screen.getByText('That sounds hard')).toBeTruthy();
    expect(screen.getAllByText("I'm not feeling good")).toHaveLength(1);
    expect(screen.queryByRole('region', { name: 'Crisis support' })).toBeNull();
    expect(account.data.chatHistory.map(m => m.content)).toEqual(["I'm not feeling good", 'That sounds hard']);
  });

  it('sends the AI the conversation so far', async () => {
    signedIn();
    const askAI = vi.spyOn(server.control, 'askAI');
    renderApp('/chat');
    await pageTitle('AI Companion Chat');
    sendChat('first');
    await screen.findByText('An AI reply');
    sendChat('second');
    await waitFor(() => expect(screen.getAllByText('An AI reply')).toHaveLength(2));
    expect(askAI.mock.calls[1][0].map(m => m.content)).toEqual(['first', 'An AI reply', 'second']);
  });

  it('shows hotlines when the AI notices a crisis, and keeps them if it then fails', async () => {
    const account = signedIn();
    server.control.askAI = async (_conversation, onProgress) => {
      onProgress({ content: '', isCrisis: true });
      throw new Error('cut off');
    };
    renderApp('/chat');
    await pageTitle('AI Companion Chat');
    sendChat('I gave my dog away and wrote everyone a letter');
    expect(await screen.findByText(/I'm really glad you told me/)).toBeTruthy();
    expect(hotlines().getByRole('link', { name: /call 988/ })).toBeTruthy();
    expect(account.data.chatHistory.at(-1)).toMatchObject({ type: 'ai', isCrisis: true });
  });

  it('never asks the AI about a clear crisis message', async () => {
    signedIn();
    const askAI = vi.spyOn(server.control, 'askAI');
    renderApp('/chat');
    await pageTitle('AI Companion Chat');
    sendChat('I want to die');
    await act(async () => {});
    expect(askAI).not.toHaveBeenCalled();
  });

  it('offers to try again when there is no reply', async () => {
    const account = signedIn();
    server.control.askAI = async () => {
      throw new Error("I couldn't reply just now.");
    };
    renderApp('/chat');
    await pageTitle('AI Companion Chat');
    sendChat('hello');
    expect((await screen.findByRole('alert')).textContent).toContain("I couldn't reply just now.");
    expect(within(screen.getByRole('alert')).getByRole('link', { name: 'crisis support' })).toBeTruthy();
    server.control.askAI = async () => ({ content: 'Back again', isCrisis: false });
    fireEvent.click(button('Try again'));
    expect(await screen.findByText('Back again')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(account.data.chatHistory.map(m => m.content)).toEqual(['hello', 'Back again']);
  });

  it('drops a reply still arriving when the person signs out', async () => {
    const account = signedIn();
    let finish!: () => void;
    let signal!: AbortSignal;
    server.control.askAI = async (_conversation, _onProgress, given) => {
      signal = given;
      await new Promise<void>(resolve => (finish = resolve));
      return { content: 'Too late', isCrisis: false };
    };
    renderApp('/chat');
    await pageTitle('AI Companion Chat');
    sendChat('hello');
    await act(async () => {});
    fireEvent.click(button('Sign Out'));
    await screen.findByRole('button', { name: 'Sign In' });
    expect(signal.aborted).toBe(true);
    await act(async () => finish());
    expect(account.data.chatHistory.map(m => m.content)).toEqual(['hello']);
  });

  it('shares moods only after being asked to', async () => {
    const account = signedIn();
    renderApp('/chat');
    const choice = (await screen.findByRole('checkbox', { name: /share my mood check-ins/ })) as HTMLInputElement;
    expect(choice.checked).toBe(false);
    fireEvent.click(choice);
    await waitFor(() => expect(choice.checked).toBe(true));
    expect(account.user.sharesMoodsWithAI).toBe(true);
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
    expect(await screen.findByText('9.0/10')).toBeTruthy();
  });

  it('keeps what was typed when a mood is not saved', async () => {
    signedIn();
    renderApp('/mood');
    await pageTitle('Mood Tracker');
    fireEvent.click(button('Log Mood'));
    fireEvent.click(button(/sad/));
    type(/What's contributing/, 'a long private note');
    server.control.isOffline = true;
    fireEvent.click(button('Save Entry'));
    expect(await screen.findByText(/Your mood wasn't saved/)).toBeTruthy();
    expect(screen.getByDisplayValue('a long private note')).toBeTruthy();
  });

  it('undoes a habit tick that was not saved', async () => {
    signedIn({ habits: [{ id: 'h', name: 'Walk', description: '', category: 'exercise', completions: [] }] });
    renderApp('/habits');
    await screen.findByText('0/1');
    server.control.isOffline = true;
    fireEvent.click(screen.getByText('Walk').closest('div')!.parentElement!.querySelector('button')!);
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
    await pageTitle('Mood Tracker');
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
