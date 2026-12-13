import { parseISO, subDays } from 'date-fns';
import { toDayKey } from './habits';
import { averageMoodScore, findMood } from './moods';
import type { Habit, MoodEntry } from './types';

export interface DayMood {
  day: string; // 'yyyy-MM-dd'
  score: number | null; // Average for the day, or null if nothing was logged.
}

// One item for each of the last `length` days, oldest first.
export function dailyMoods(moods: MoodEntry[], today: string, length: number): DayMood[] {
  const byDay = new Map<string, MoodEntry[]>();
  for (const entry of moods) {
    const day = toDayKey(entry.timestamp);
    byDay.set(day, [...(byDay.get(day) ?? []), entry]);
  }
  return Array.from({ length }, (_, i) => {
    const day = toDayKey(subDays(parseISO(today), length - 1 - i));
    return { day, score: averageMoodScore(byDay.get(day) ?? []) };
  });
}

export interface HabitLink {
  name: string;
  doneScore: number;
  otherScore: number;
}

const MIN_DAYS = 5; // Fewer than this on either side says nothing.
const MIN_DIFFERENCE = 0.5;

// Habits whose days had clearly higher moods, biggest difference first.
// This shows what went together, not what caused what.
export function habitLinks(habits: Habit[], days: DayMood[]): HabitLink[] {
  const logged = days.flatMap(({ day, score }) => (score === null ? [] : [{ day, score }]));
  const average = (items: { score: number }[]) => items.reduce((sum, { score }) => sum + score, 0) / items.length;

  return habits
    .flatMap(({ name, completions }) => {
      const done = new Set(completions);
      const first = [...completions].sort()[0];
      // Days before someone started the habit would not be a fair comparison.
      const since = first ? logged.filter(({ day }) => day >= first) : [];
      const onDays = since.filter(({ day }) => done.has(day));
      const offDays = since.filter(({ day }) => !done.has(day));
      if (onDays.length < MIN_DAYS || offDays.length < MIN_DAYS) return [];
      return [{ name, doneScore: average(onDays), otherScore: average(offDays) }];
    })
    .filter(({ doneScore, otherScore }) => doneScore - otherScore >= MIN_DIFFERENCE)
    .sort((a, b) => b.doneScore - b.otherScore - (a.doneScore - a.otherScore));
}

interface Suggestion {
  name: string;
  description: string;
  category: string;
  goodFor: string[]; // Moods it is suggested first for.
}

const SUGGESTIONS: Suggestion[] = [
  { name: 'Morning Meditation', description: '10 minutes of mindfulness', category: 'mindfulness', goodFor: ['anxious', 'stressed'] },
  { name: 'Gratitude Journal', description: "Write 3 things you're grateful for", category: 'journaling', goodFor: ['down', 'sad'] },
  { name: 'Evening Walk', description: '20-minute walk in nature', category: 'exercise', goodFor: ['down', 'sad', 'stressed', 'terrible'] },
  { name: 'Deep Breathing', description: '5 minutes of deep breathing exercises', category: 'mindfulness', goodFor: ['anxious', 'stressed', 'terrible'] },
  { name: 'Read for Pleasure', description: '15 minutes of reading', category: 'learning', goodFor: ['stressed'] },
  { name: 'Hydration Check', description: 'Drink 8 glasses of water', category: 'selfcare', goodFor: [] },
  { name: 'Digital Detox', description: '1 hour without screens before bed', category: 'selfcare', goodFor: ['anxious', 'stressed'] },
  { name: 'Creative Writing', description: 'Write for 15 minutes', category: 'creative', goodFor: ['sad', 'anxious'] },
];

const LOW = 5; // 'down' and everything below it.

// Habits not yet added. If one difficult mood stands out in the last week, the
// ones that suit it come first and `mood` says which it was.
export function suggestHabits(habits: Habit[], moods: MoodEntry[], today: string) {
  const suggestions = SUGGESTIONS.filter(({ name }) => !habits.some(habit => habit.name === name));
  const weekAgo = toDayKey(subDays(parseISO(today), 6));
  const counts = new Map<string, number>();
  for (const { mood, timestamp } of moods) {
    if (toDayKey(timestamp) >= weekAgo && (findMood(mood)?.value ?? 10) <= LOW) {
      counts.set(mood, (counts.get(mood) ?? 0) + 1);
    }
  }
  const mood = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  const suits = ({ goodFor }: Suggestion) => mood !== null && goodFor.includes(mood);
  return {
    mood: suggestions.some(suits) ? mood : null,
    suggestions: [...suggestions.filter(suits), ...suggestions.filter(s => !suits(s))].slice(0, 6),
  };
}
