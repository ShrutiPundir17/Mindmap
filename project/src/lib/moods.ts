// Best to worst. Colours run from warm to cool, and stay visible as lines and
// dots on the app's pale glass.
export const moodOptions = [
  { name: 'ecstatic', color: '#e2553d', value: 10 },
  { name: 'happy', color: '#d06c0c', value: 9 },
  { name: 'good', color: '#a07e00', value: 8 },
  { name: 'okay', color: '#4b9338', value: 7 },
  { name: 'meh', color: '#12917a', value: 6 },
  { name: 'down', color: '#0b8aa3', value: 5 },
  { name: 'sad', color: '#1a7fd0', value: 4 },
  { name: 'anxious', color: '#3f6be8', value: 3 },
  { name: 'stressed', color: '#6a54e0', value: 2 },
  { name: 'terrible', color: '#8a45cf', value: 1 },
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
