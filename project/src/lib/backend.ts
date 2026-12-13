import type { AuthError, Session } from '@supabase/supabase-js';
import { toReport } from './errorReport';
import { POLICY_DATE } from './policy';
import { emailLinkFailed, openedFromPasswordReset, supabase } from './supabase';
import type { ChatMessage, Habit, MoodEntry, User, UserData } from './types';

// Everything the app asks of the server goes through this file.
// Functions throw an Error with a message that is safe to show.

export { emailLinkFailed, openedFromPasswordReset };

// Accounts ------------------------------------------------------------------

const AUTH_MESSAGES: Record<string, string> = {
  invalid_credentials: 'Invalid email or password',
  email_not_confirmed: 'Please confirm your email first. Check your inbox for the link.',
  over_email_send_rate_limit: 'Too many emails sent. Please wait a while and try again.',
  over_request_rate_limit: 'Too many attempts. Please wait a few minutes and try again.',
  same_password: 'Please choose a password you have not used here before.',
};

function checkAuth(error: AuthError | null) {
  if (!error) return;
  if (error.name === 'AuthRetryableFetchError') {
    throw new Error("We couldn't reach the server. Check your connection and try again.");
  }
  throw new Error(AUTH_MESSAGES[error.code ?? ''] ?? error.message);
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  joinedDate: Date;
}

const toSessionUser = (session: Session | null): SessionUser | null =>
  session && {
    id: session.user.id,
    email: session.user.email ?? '',
    name: session.user.user_metadata.name || 'Friend',
    joinedDate: new Date(session.user.created_at),
  };

// Reports who is signed in now and on every change. Do not call other backend
// functions directly inside the callback: supabase-js can deadlock.
export function onSessionChange(
  callback: (user: SessionUser | null, isPasswordReset: boolean) => void
): () => void {
  const { data } = supabase.auth.onAuthStateChange((event, session) =>
    callback(toSessionUser(session), event === 'PASSWORD_RECOVERY')
  );
  return () => data.subscription.unsubscribe();
}

// Returns true if the person must confirm their email before signing in.
export async function signUp(email: string, password: string, name: string): Promise<boolean> {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name, policy_accepted: POLICY_DATE }, emailRedirectTo: window.location.origin },
  });
  checkAuth(error);
  return !data.session;
}

export async function signIn(email: string, password: string) {
  checkAuth((await supabase.auth.signInWithPassword({ email, password })).error);
}

// Only this device: other devices stay signed in.
export async function signOut() {
  checkAuth((await supabase.auth.signOut({ scope: 'local' })).error);
}

export async function sendPasswordReset(email: string) {
  checkAuth((await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin })).error);
}

export async function updatePassword(password: string) {
  checkAuth((await supabase.auth.updateUser({ password })).error);
}

// Counts an error, without anything personal. Never throws, and needs no sign-in.
export function reportError(error: unknown, code?: string) {
  const report = toReport(error, code);
  if (!report || !import.meta.env.PROD) return;
  supabase
    .rpc('report_error', {
      error_kind: report.kind, error_page: report.page, error_place: report.place, app_version: report.version,
    })
    .then(() => {}, () => {});
}

// Data ----------------------------------------------------------------------

function check(result: { error: { message: string; code?: string } | null }) {
  if (!result.error) return;
  // There is no code when the connection failed, which is not a fault in the app.
  if (result.error.code) reportError(new Error(), result.error.code);
  console.error('Request failed:', result.error.message);
  throw new Error('Something went wrong. Check your connection and try again.');
}

const PAGE = 1000; // The most rows the API returns at once.

async function fetchAll<Row>(
  page: (from: number, to: number) => PromiseLike<{ data: Row[] | null; error: { message: string } | null }>
): Promise<Row[]> {
  const rows: Row[] = [];
  for (;;) {
    const result = await page(rows.length, rows.length + PAGE - 1);
    check(result);
    const batch = result.data ?? [];
    rows.push(...batch);
    if (batch.length < PAGE) return rows;
  }
}

export async function fetchProfile(user: SessionUser): Promise<User> {
  const result = await supabase.from('profiles').select('name, avatar').eq('id', user.id).single();
  check(result);
  return { ...user, name: result.data!.name, avatar: result.data!.avatar };
}

export async function updateProfile(userId: string, changes: { name?: string; avatar?: string }) {
  check(await supabase.from('profiles').update(changes).eq('id', userId));
}

export async function fetchData(): Promise<UserData> {
  // Each list is also ordered by a unique column, so pages never overlap.
  const [moods, habits, completions, messages] = await Promise.all([
    fetchAll((from, to) =>
      supabase.from('moods').select('*').order('created_at', { ascending: false }).order('id').range(from, to)
    ),
    fetchAll((from, to) => supabase.from('habits').select('*').order('created_at').order('id').range(from, to)),
    fetchAll((from, to) => supabase.from('habit_completions').select('*').order('day').order('habit_id').range(from, to)),
    fetchAll((from, to) => supabase.from('chat_messages').select('*').order('created_at').order('id').range(from, to)),
  ]);

  const daysByHabit = new Map<string, string[]>();
  for (const { habit_id, day } of completions) {
    daysByHabit.set(habit_id, [...(daysByHabit.get(habit_id) ?? []), day]);
  }

  return {
    moods: moods.map(({ id, mood, intensity, notes, created_at }) => ({
      id, mood, intensity, notes, timestamp: new Date(created_at),
    })),
    habits: habits.map(({ id, name, description, category }) => ({
      id, name, description, category, completions: daysByHabit.get(id) ?? [],
    })),
    chatHistory: messages.map(({ id, role, content, is_crisis, created_at }) => ({
      id, type: role === 'user' ? 'user' : 'ai', content, isCrisis: is_crisis, timestamp: new Date(created_at),
    })),
  };
}

// Saving the same id twice does nothing, so a failed save is always safe to repeat.
const SKIP_EXISTING = { ignoreDuplicates: true };

export async function saveMoods(moods: MoodEntry[]) {
  if (moods.length === 0) return;
  check(await supabase.from('moods').upsert(
    moods.map(({ timestamp, ...mood }) => ({ ...mood, created_at: timestamp.toISOString() })),
    SKIP_EXISTING
  ));
}

export async function saveHabits(habits: Habit[]) {
  if (habits.length === 0) return;
  const now = Date.now();
  check(await supabase.from('habits').upsert(
    habits.map(({ id, name, description, category }, i) => ({
      id, name, description, category, created_at: new Date(now + i).toISOString(), // keeps their order
    })),
    SKIP_EXISTING
  ));
  const days = habits.flatMap(habit => habit.completions.map(day => ({ habit_id: habit.id, day })));
  if (days.length > 0) check(await supabase.from('habit_completions').upsert(days, SKIP_EXISTING));
}

export async function saveCompletion(habitId: string, day: string, done: boolean) {
  const table = supabase.from('habit_completions');
  check(
    done
      ? await table.upsert({ habit_id: habitId, day }, SKIP_EXISTING)
      : await table.delete().eq('habit_id', habitId).eq('day', day)
  );
}

export async function saveMessages(messages: ChatMessage[]) {
  if (messages.length === 0) return;
  check(await supabase.from('chat_messages').upsert(
    messages.map(({ id, type, content, isCrisis, timestamp }) => ({
      id, role: type, content, is_crisis: isCrisis ?? false, created_at: timestamp.toISOString(),
    })),
    SKIP_EXISTING
  ));
}

// The database's privacy rules limit each of these to the person's own rows.
export async function deleteMood(id: string) {
  check(await supabase.from('moods').delete().eq('id', id));
}

// The days it was done go with it.
export async function deleteHabit(id: string) {
  check(await supabase.from('habits').delete().eq('id', id));
}

export async function clearChat() {
  // Every message has an id. The database refuses a delete with no condition.
  check(await supabase.from('chat_messages').delete().not('id', 'is', null));
}

// Permanently deletes the signed-in person's account and everything they saved.
export async function deleteAccount() {
  check(await supabase.rpc('delete_my_account'));
  await supabase.auth.signOut({ scope: 'local' });
}
