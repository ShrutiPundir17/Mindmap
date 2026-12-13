import type { CSSProperties } from 'react';
import { scoreColor } from '../lib/moods';

// A small, still orb. Decoration only: always put the mood in words nearby.
export default function MoodDot({ score, size = 40 }: { score: number; size?: number }) {
  return (
    <span
      className="mood-dot"
      aria-hidden="true"
      style={{ '--mood': scoreColor(score), '--far': scoreColor(score - 2), '--size': `${size}px` } as CSSProperties}
    />
  );
}
