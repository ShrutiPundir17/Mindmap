interface HabitTickProps {
  name: string;
  isDone: boolean;
  onToggle: () => void;
}

export default function HabitTick({ name, isDone, onToggle }: HabitTickProps) {
  return (
    <button className="tick" aria-label={`${name}, done today`} aria-pressed={isDone} onClick={onToggle}>
      <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
        <circle className="tick-ring" cx="16" cy="16" r="14" />
        <circle className="tick-fill" cx="16" cy="16" r="14" />
        <path className="tick-mark" d="M10 16.5 L14.5 21 L22.5 12" pathLength="1" />
      </svg>
    </button>
  );
}
