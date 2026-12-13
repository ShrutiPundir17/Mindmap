import type * as Real from '../lib/backend';
import { toReport, type ErrorReport } from '../lib/errorReport';
import type { SessionUser } from '../lib/backend';
import type { ChatMessage, Habit, MoodEntry, User, UserData } from '../lib/types';

// An in-memory stand-in for lib/backend, so app tests never touch the network.
interface Account {
  user: User;
  password: string;
  data: UserData;
}

let accounts = new Map<string, Account>();
let current: Account | null = null;
let listener: ((user: SessionUser | null, isPasswordReset: boolean) => void) | null = null;

export const control = { isOffline: false, mustConfirmEmail: false, resetEmails: [] as string[], errorReports: [] as ErrorReport[] };

export function reset() {
  accounts = new Map();
  current = null;
  Object.assign(control, { isOffline: false, mustConfirmEmail: false, resetEmails: [], errorReports: [] });
}

export function addAccount(email: string, password = 'password123', data: Partial<UserData> = {}) {
  const user = { id: crypto.randomUUID(), email, name: 'Test User', avatar: '👤', joinedDate: new Date('2025-06-15T12:00:00Z') };
  const account: Account = { user, password, data: { moods: [], habits: [], chatHistory: [], ...data } };
  accounts.set(email.toLowerCase(), account);
  return account;
}

export function startSession(account: Account) {
  current = account;
}

export const openPasswordResetLink = () => listener?.(current && sessionOf(current), true);
export const accountExists = (email: string) => accounts.has(email);

const sessionOf = ({ user }: Account): SessionUser => ({
  id: user.id, email: user.email, name: user.name, joinedDate: user.joinedDate,
});

async function online() {
  if (control.isOffline) throw new Error('Something went wrong. Check your connection and try again.');
}

const addNew = <T extends { id: string }>(list: T[], items: T[]) =>
  list.push(...items.filter(item => !list.some(existing => existing.id === item.id)));

// Typed against the real module, so the two cannot drift apart.
const fake: typeof Real = {
  emailLinkFailed: false,
  openedFromPasswordReset: false,
  onSessionChange(callback) {
    listener = callback;
    callback(current && sessionOf(current), false);
    return () => {
      listener = null;
    };
  },
  async signUp(email, password, name) {
    await online();
    const account = addAccount(email, password);
    account.user.name = name;
    if (control.mustConfirmEmail) return true;
    current = account;
    listener?.(sessionOf(account), false);
    return false;
  },
  async signIn(email, password) {
    await online();
    const account = accounts.get(email.toLowerCase());
    if (account?.password !== password) throw new Error('Invalid email or password');
    current = account;
    listener?.(sessionOf(account), false);
  },
  async signOut() {
    await online();
    current = null;
    listener?.(null, false);
  },
  async sendPasswordReset(email) {
    await online();
    control.resetEmails.push(email);
  },
  async updatePassword(password) {
    await online();
    current!.password = password;
  },
  async fetchProfile() {
    await online();
    return { ...current!.user };
  },
  async updateProfile(_id, changes) {
    await online();
    Object.assign(current!.user, changes);
  },
  async fetchData() {
    await online();
    const { moods, habits, chatHistory } = current!.data;
    return structuredClone({
      moods: [...moods].sort((a, b) => +b.timestamp - +a.timestamp),
      habits,
      chatHistory: [...chatHistory].sort((a, b) => +a.timestamp - +b.timestamp),
    });
  },
  async saveMoods(moods: MoodEntry[]) {
    await online();
    addNew(current!.data.moods, moods);
  },
  async saveHabits(habits: Habit[]) {
    await online();
    addNew(current!.data.habits, structuredClone(habits));
  },
  async saveCompletion(habitId, day, done) {
    await online();
    const habit = current!.data.habits.find(h => h.id === habitId)!;
    habit.completions = [...habit.completions.filter(d => d !== day), ...(done ? [day] : [])];
  },
  async saveMessages(messages: ChatMessage[]) {
    await online();
    addNew(current!.data.chatHistory, messages);
  },
  async deleteMood(id) {
    await online();
    current!.data.moods = current!.data.moods.filter(mood => mood.id !== id);
  },
  async deleteHabit(id) {
    await online();
    current!.data.habits = current!.data.habits.filter(habit => habit.id !== id);
  },
  async clearChat() {
    await online();
    current!.data.chatHistory = [];
  },
  reportError(error, code) {
    const report = toReport(error, code);
    if (report) control.errorReports.push(report);
  },
  async deleteAccount() {
    await online();
    accounts.delete(current!.user.email);
    current = null;
    listener?.(null, false);
  },
};

export const {
  emailLinkFailed, openedFromPasswordReset, onSessionChange, signUp, signIn, signOut, sendPasswordReset, updatePassword,
  fetchProfile, updateProfile, fetchData, saveMoods, saveHabits, saveCompletion, saveMessages, deleteMood, deleteHabit, clearChat, deleteAccount, reportError,
} = fake;
