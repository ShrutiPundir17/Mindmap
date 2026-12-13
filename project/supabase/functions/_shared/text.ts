// Lowercases, drops apostrophes ("don't" -> "dont") and turns other punctuation into spaces.
export function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’‘`]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}
