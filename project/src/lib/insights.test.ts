import { describe, expect, it } from 'vitest';
import { dailyMoods, habitLinks, suggestHabits } from './insights';
import type { Habit, MoodEntry } from './types';

const TODAY = '2026-03-20';
const day = (n: number) => `2026-03-${String(n).padStart(2, '0')}`;
const mood = (name: string, n: number, hour = 12): MoodEntry => ({
  id: `${n}-${hour}`, mood: name, intensity: 5, notes: '', timestamp: new Date(2026, 2, n, hour),
});
const habit = (name: string, days: number[]): Habit => ({
  id: name, name, description: '', category: 'exercise', completions: days.map(day),
});
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

describe('daily moods', () => {
  it('averages each day and leaves days without an entry empty', () => {
    expect(dailyMoods([mood('happy', 20, 8), mood('down', 20, 23), mood('sad', 18, 0)], TODAY, 3)).toEqual([
      { day: day(18), score: 4 },
      { day: day(19), score: null },
      { day: day(20), score: 7 },
    ]);
  });
});

describe('habits and mood', () => {
  const links = (habits: Habit[], moods: MoodEntry[]) => habitLinks(habits, dailyMoods(moods, TODAY, 90));
  const goodOn = (days: number[]) => range(1, 20).map(n => mood(days.includes(n) ? 'good' : 'down', n));

  it('finds a habit whose days were better', () => {
    const days = [1, 3, 5, 7, 9, 11];
    expect(links([habit('Walk', days)], goodOn(days))).toEqual([{ name: 'Walk', doneScore: 8, otherScore: 5 }]);
  });
  it('says nothing from too few days', () => {
    const days = [1, 3, 5, 7];
    expect(links([habit('Walk', days)], goodOn(days))).toEqual([]);
  });
  it('does not count the days before a habit was started', () => {
    const days = range(13, 20);
    expect(links([habit('Walk', days)], goodOn(days))).toEqual([]);
  });
  it('does not report habits with the same or worse moods', () => {
    const moods = range(1, 20).map(n => mood(n % 2 ? 'down' : 'good', n));
    expect(links([habit('Late nights', [1, 3, 5, 7, 9])], moods)).toEqual([]);
  });
});

describe('habit suggestions', () => {
  it('puts habits for this week’s hardest mood first', () => {
    const { mood: reason, suggestions } = suggestHabits([], [mood('sad', 20), mood('sad', 18), mood('stressed', 19)], TODAY);
    expect(reason).toBe('sad');
    expect(suggestions).toHaveLength(6);
    expect(suggestions[0].goodFor).toContain('sad');
  });
  it('gives no reason for good or old moods', () => {
    expect(suggestHabits([], [mood('happy', 20), mood('sad', 10)], TODAY).mood).toBeNull();
  });
  it('leaves out habits already added', () => {
    const { suggestions } = suggestHabits([habit('Evening Walk', [])], [mood('sad', 20)], TODAY);
    expect(suggestions.map(({ name }) => name)).not.toContain('Evening Walk');
  });
});
