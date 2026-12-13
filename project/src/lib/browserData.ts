import { readCompletions } from './habits';
import { findMood } from './moods';
import { LIMITS, type ChatMessage, type UserData } from './types';

// Before accounts moved to the server, MindMate kept everything in this browser:
//   mindmate_accounts    { [email]: { user: { id } } }
//   mindmate_user        the signed-in user
//   mindmate_data_<id>   their moods, habits and chats
const ACCOUNTS = 'mindmate_accounts';
const USER = 'mindmate_user';
const dataKey = (id: string) => `mindmate_data_${id}`;

function read(key: string) {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

export const hasBrowserAccount = () =>
  localStorage.getItem(USER) !== null || localStorage.getItem(ACCOUNTS) !== null;

// Ids this email used in this browser. Matching on email means that on a shared
// computer nobody is offered someone else's data.
function browserIds(email: string): string[] {
  const wanted = email.toLowerCase();
  const current = read(USER);
  const ids = [read(ACCOUNTS)?.[wanted]?.user?.id, current?.email?.toLowerCase() === wanted ? current.id : null];
  return [...new Set(ids.filter((id): id is string => typeof id === 'string'))];
}

const isUuid = (id: unknown) => typeof id === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);

/* eslint-disable @typescript-eslint/no-explicit-any -- old saved data has no guaranteed shape */
const withIds = (items: any[] | undefined) =>
  (items ?? []).map(item => ({ ...item, id: isUuid(item.id) ? item.id : crypto.randomUUID() }));

const hasDate = (item: { timestamp: string }) => !Number.isNaN(new Date(item.timestamp).getTime());

export function readBrowserData(email: string): UserData | null {
  const result: UserData = { moods: [], habits: [], chatHistory: [] };

  for (const id of browserIds(email)) {
    const saved = read(dataKey(id));
    if (!saved) continue;

    // The server needs UUIDs. Saving them back means a retried import cannot create duplicates.
    saved.moods = withIds(saved.moods);
    saved.habits = withIds(saved.habits);
    saved.chatHistory = withIds(
      (saved.chatHistory ?? []).flatMap((entry: any) => (entry.userMessage ? [entry.userMessage, entry.aiResponse] : [entry]))
    );
    localStorage.setItem(dataKey(id), JSON.stringify(saved));

    result.moods.push(
      ...saved.moods.filter((m: any) => findMood(m.mood) && hasDate(m)).map((m: any) => ({
        id: m.id,
        mood: m.mood,
        intensity: m.intensity,
        notes: (m.notes ?? '').slice(0, LIMITS.moodNotes),
        timestamp: new Date(m.timestamp),
      }))
    );
    result.habits.push(
      ...saved.habits.map((h: any) => ({
        id: h.id,
        name: h.name.slice(0, LIMITS.name),
        description: (h.description ?? '').slice(0, LIMITS.habitDescription),
        category: h.category,
        completions: readCompletions(h),
      }))
    );
    result.chatHistory.push(
      ...saved.chatHistory.filter((m: any) => m.content && hasDate(m)).map((m: any): ChatMessage => ({
        id: m.id,
        type: m.type,
        content: m.content.slice(0, LIMITS.chatMessage),
        isCrisis: m.isCrisis ?? false,
        timestamp: new Date(m.timestamp),
      }))
    );
  }

  return result.moods.length + result.habits.length + result.chatHistory.length > 0 ? result : null;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

// Removes this person's data and old account from the browser.
export function clearBrowserData(email: string) {
  const ids = browserIds(email);
  ids.forEach(id => localStorage.removeItem(dataKey(id)));

  const accounts = read(ACCOUNTS);
  if (accounts) {
    delete accounts[email.toLowerCase()];
    if (Object.keys(accounts).length > 0) localStorage.setItem(ACCOUNTS, JSON.stringify(accounts));
    else localStorage.removeItem(ACCOUNTS);
  }
  if (ids.includes(read(USER)?.id)) localStorage.removeItem(USER);
}
