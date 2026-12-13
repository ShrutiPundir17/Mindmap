export const moodOptions = [
  { name: 'ecstatic', emoji: '🤩', color: 'var(--success-500)', value: 10 },
  { name: 'happy', emoji: '😊', color: 'var(--success-400)', value: 9 },
  { name: 'good', emoji: '😌', color: 'var(--success-300)', value: 8 },
  { name: 'okay', emoji: '😐', color: 'var(--warning-400)', value: 7 },
  { name: 'meh', emoji: '😑', color: 'var(--neutral-400)', value: 6 },
  { name: 'down', emoji: '😔', color: 'var(--warning-500)', value: 5 },
  { name: 'sad', emoji: '😢', color: 'var(--error-400)', value: 4 },
  { name: 'anxious', emoji: '😰', color: 'var(--error-500)', value: 3 },
  { name: 'stressed', emoji: '😫', color: 'var(--error-600)', value: 2 },
  { name: 'terrible', emoji: '😭', color: 'var(--error-700)', value: 1 },
];

export function findMood(name: string) {
  return moodOptions.find(option => option.name === name);
}

// Average of how good each mood is (1-10), or null if there is nothing to average.
// Intensity is left out: it says how strong a feeling is, not whether it is good.
export function averageMoodScore(entries: { mood: string }[]): number | null {
  const scores = entries.flatMap(entry => findMood(entry.mood)?.value ?? []);
  if (scores.length === 0) return null;
  return scores.reduce((sum, score) => sum + score, 0) / scores.length;
}
