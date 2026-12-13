import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as backend from '../lib/backend';
import { bestStreak, currentStreak } from '../lib/habits';
import { useToday } from '../lib/useToday';
import type { ChatMessage, Habit, MoodEntry, UserData } from '../lib/types';

// A habit plus what its completions mean today. Never saved.
interface HabitStatus extends Habit {
  completed: boolean;
  streak: number;
  bestStreak: number;
}

interface AppContextType {
  state: Omit<UserData, 'habits'> & { habits: HabitStatus[]; status: 'loading' | 'ready' | 'failed' };
  // The last change that could not be saved, as a message to show.
  error: string | null;
  setError: (message: string | null) => void;
  reload: () => Promise<void>;
  // These resolve to false if saving failed, so forms can keep what was typed.
  addMoodEntry: (mood: string, intensity: number, notes: string) => Promise<boolean>;
  addHabit: (habit: Omit<Habit, 'id' | 'completions'>) => Promise<boolean>;
  toggleHabit: (habitId: string) => Promise<void>;
  addChatMessages: (messages: ChatMessage[]) => Promise<void>;
  // These also resolve to false if it did not work.
  deleteMood: (id: string) => Promise<boolean>;
  deleteHabit: (id: string) => Promise<boolean>;
  clearChat: () => Promise<boolean>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const withDay = (habit: Habit, day: string, done: boolean): Habit => {
  const others = habit.completions.filter(d => d !== day);
  return { ...habit, completions: done ? [...others, day].sort() : others };
};

// Holds one person's data. App gives it a key, so a different person starts fresh.
export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<UserData>({ moods: [], habits: [], chatHistory: [] });
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [error, setError] = useState<string | null>(null);
  const today = useToday();

  const habits = useMemo(
    () =>
      data.habits.map(habit => ({
        ...habit,
        completed: habit.completions.includes(today),
        streak: currentStreak(habit.completions, today),
        bestStreak: bestStreak(habit.completions),
      })),
    [data.habits, today]
  );

  const reload = useCallback(async () => {
    try {
      const saved = await backend.fetchData();
      const savedIds = new Set(saved.chatHistory.map(message => message.id));
      // Chat works before loading finishes, so keep anything sent in the meantime.
      setData(current => ({
        ...saved,
        chatHistory: [...saved.chatHistory, ...current.chatHistory.filter(message => !savedIds.has(message.id))],
      }));
      setStatus('ready');
    } catch {
      setStatus(current => (current === 'ready' ? current : 'failed'));
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const addMoodEntry = async (mood: string, intensity: number, notes: string) => {
    const entry: MoodEntry = { id: crypto.randomUUID(), mood, intensity, notes, timestamp: new Date() };
    try {
      await backend.saveMoods([entry]);
    } catch {
      setError("Your mood wasn't saved. Check your connection and try again.");
      return false;
    }
    setError(null);
    setData(current => ({ ...current, moods: [entry, ...current.moods] }));
    return true;
  };

  const addHabit = async (details: Omit<Habit, 'id' | 'completions'>) => {
    const habit: Habit = { ...details, id: crypto.randomUUID(), completions: [] };
    try {
      await backend.saveHabits([habit]);
    } catch {
      setError("Your habit wasn't saved. Check your connection and try again.");
      return false;
    }
    setError(null);
    setData(current => ({ ...current, habits: [...current.habits, habit] }));
    return true;
  };

  const setHabitDay = (habitId: string, day: string, done: boolean) =>
    setData(current => ({
      ...current,
      habits: current.habits.map(habit => (habit.id === habitId ? withDay(habit, day, done) : habit)),
    }));

  // One at a time, so quick taps reach the server in the order they were made.
  const completionQueue = useRef<Promise<void>>(Promise.resolve());

  const toggleHabit = (habitId: string) => {
    const habit = habits.find(h => h.id === habitId);
    if (!habit) return Promise.resolve();
    const done = !habit.completed;

    setHabitDay(habitId, today, done); // Shown straight away, undone if saving fails.
    completionQueue.current = completionQueue.current.then(async () => {
      try {
        await backend.saveCompletion(habitId, today, done);
      } catch {
        setHabitDay(habitId, today, !done);
        setError("That change wasn't saved. Check your connection and try again.");
      }
    });
    return completionQueue.current;
  };

  // The save under way, so that clearing the chat cannot overtake it.
  const chatSave = useRef<Promise<unknown>>(Promise.resolve());

  const addChatMessages = async (messages: ChatMessage[]) => {
    // Always shown first: crisis support must not wait for, or depend on, the server.
    setData(current => ({ ...current, chatHistory: [...current.chatHistory, ...messages] }));
    try {
      const save = backend.saveMessages(messages);
      chatSave.current = Promise.allSettled([chatSave.current, save]);
      await save;
    } catch {
      setError("Your last message wasn't saved, so it won't be here next time. Check your connection.");
    }
  };

  // Removed from the screen only once it is really gone.
  const remove = async (onServer: () => Promise<void>, without: (current: UserData) => UserData) => {
    try {
      await onServer();
    } catch {
      return false;
    }
    setData(without);
    return true;
  };

  const deleteMood = (id: string) =>
    remove(() => backend.deleteMood(id), current => ({ ...current, moods: current.moods.filter(m => m.id !== id) }));

  const deleteHabit = (id: string) =>
    remove(
      () => completionQueue.current.then(() => backend.deleteHabit(id)),
      current => ({ ...current, habits: current.habits.filter(h => h.id !== id) })
    );

  const clearChat = () => {
    const cleared = new Set(data.chatHistory.map(({ id }) => id));
    return remove(
      () => chatSave.current.then(() => backend.clearChat()),
      current => ({ ...current, chatHistory: current.chatHistory.filter(({ id }) => !cleared.has(id)) })
    );
  };

  return (
    <AppContext.Provider
      value={{
        state: { ...data, habits, status },
        error,
        setError,
        reload,
        addMoodEntry,
        addHabit,
        toggleHabit,
        addChatMessages,
        deleteMood,
        deleteHabit,
        clearChat,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
