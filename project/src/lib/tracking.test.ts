import { describe, expect, it } from 'vitest';
import { bestStreak, currentStreak, readCompletions, toDayKey, toggleDay } from './habits';
import { averageMoodScore } from './moods';

describe('habit streaks', () => {
  const days = ['2026-02-27', '2026-02-28', '2026-03-01'];

  it('counts days in a row, across month ends', () => {
    expect(currentStreak(days, '2026-03-01')).toBe(3);
  });
  it('keeps the streak until the day is over, then resets it', () => {
    expect(currentStreak(days, '2026-03-02')).toBe(3);
    expect(currentStreak(days, '2026-03-03')).toBe(0);
  });
  it('does not grow when a habit is unticked and ticked again', () => {
    let completions: string[] = [];
    for (let i = 0; i < 5; i++) completions = toggleDay(completions, '2026-03-01');
    expect(currentStreak(completions, '2026-03-01')).toBe(1);
  });
  it('remembers the best streak after a gap', () => {
    expect(bestStreak([...days, '2026-03-05'])).toBe(3);
    expect(bestStreak([])).toBe(0);
  });
  it('reads habits saved in the old format', () => {
    const date = new Date(2026, 1, 3, 12);
    expect(readCompletions({ completed: true, lastCompleted: date.toISOString() })).toEqual([toDayKey(date)]);
    expect(readCompletions({ completed: false, lastCompleted: date.toISOString() })).toEqual([]);
    expect(readCompletions({ completed: true, lastCompleted: 'garbage' })).toEqual([]);
  });
});

describe('averageMoodScore', () => {
  it('scores the mood, ignoring intensity', () => {
    const entry = { mood: 'terrible', intensity: 10 };
    expect(averageMoodScore([entry])).toBe(1);
  });
  it('averages known moods and skips unknown ones', () => {
    expect(averageMoodScore([{ mood: 'happy' }, { mood: 'anxious' }, { mood: 'other' }])).toBe(6);
    expect(averageMoodScore([])).toBeNull();
  });
});
