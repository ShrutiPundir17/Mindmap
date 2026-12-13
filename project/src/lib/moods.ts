// Best to worst. Colours run from warm to cool, and stay readable on the
// app's dark surfaces.
export const moodOptions = [
  { name: 'ecstatic', color: '#ff9d7a', value: 10 },
  { name: 'happy', color: '#ffbf6e', value: 9 },
  { name: 'good', color: '#dcd67c', value: 8 },
  { name: 'okay', color: '#8fd99e', value: 7 },
  { name: 'meh', color: '#58cdb2', value: 6 },
  { name: 'down', color: '#4cc0cf', value: 5 },
  { name: 'sad', color: '#4fb0e6', value: 4 },
  { name: 'anxious', color: '#649df2', value: 3 },
  { name: 'stressed', color: '#7c8cf3', value: 2 },
  { name: 'terrible', color: '#9486ee', value: 1 },
];

export function findMood(name: string) {
  return moodOptions.find(option => option.name === name);
}

// The colour for an average, which falls between two moods.
export function scoreColor(score: number): string {
  return moodOptions[Math.min(9, Math.max(0, 10 - Math.round(score)))].color;
}

// Average of how good each mood is (1-10), or null if there is nothing to average.
// Intensity is left out: it says how strong a feeling is, not whether it is good.
export function averageMoodScore(entries: { mood: string }[]): number | null {
  const scores = entries.flatMap(entry => findMood(entry.mood)?.value ?? []);
  if (scores.length === 0) return null;
  return scores.reduce((sum, score) => sum + score, 0) / scores.length;
}
