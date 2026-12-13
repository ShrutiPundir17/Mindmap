import { addDays, format, parseISO, subDays } from 'date-fns';

// Days are stored as local-time 'yyyy-MM-dd' strings, which also sort correctly.
export const toDayKey = (date: Date) => format(date, 'yyyy-MM-dd');

export function toggleDay(completions: string[], day: string): string[] {
  return completions.includes(day)
    ? completions.filter(d => d !== day)
    : [...completions, day].sort();
}

// Days in a row up to today. Yesterday still counts until today is over.
export function currentStreak(completions: string[], today: string): number {
  const done = new Set(completions);
  let day = parseISO(today);
  if (!done.has(today)) day = subDays(day, 1);
  let streak = 0;
  while (done.has(toDayKey(day))) {
    streak++;
    day = subDays(day, 1);
  }
  return streak;
}

export function bestStreak(completions: string[]): number {
  let best = 0;
  let run = 0;
  let expected = '';
  for (const day of [...new Set(completions)].sort()) {
    run = day === expected ? run + 1 : 1;
    best = Math.max(best, run);
    expected = toDayKey(addDays(parseISO(day), 1));
  }
  return best;
}

interface LegacyHabit {
  completed?: boolean;
  lastCompleted?: string;
}

// Habits saved before completions were stored by date only kept the last one.
export function readCompletions(saved: LegacyHabit & { completions?: string[] }): string[] {
  if (saved.completions) return saved.completions;
  if (!saved.completed || !saved.lastCompleted) return [];
  const date = new Date(saved.lastCompleted);
  return Number.isNaN(date.getTime()) ? [] : [toDayKey(date)];
}
