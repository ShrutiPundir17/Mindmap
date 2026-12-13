import type { CSSProperties } from 'react';

// Saved by name. People who picked an emoji before keep it.
export const AVATARS: Record<string, [string, string]> = {
  dawn: ['#ffcf9a', '#f0718a'],
  lagoon: ['#8ff0d6', '#1f8fa8'],
  moss: ['#dcd67c', '#3f9a72'],
  dusk: ['#b7b0ff', '#5464c9'],
  ember: ['#ffb27a', '#b8433f'],
  mist: ['#e6f1ee', '#6d9c9a'],
};

export default function Avatar({ avatar, name, size = 40 }: { avatar: string; name: string; size?: number }) {
  const isEmoji = !(avatar in AVATARS) && avatar !== '👤';
  const [light, deep] = AVATARS[avatar] ?? AVATARS.lagoon;
  return (
    <span
      className="avatar"
      aria-hidden="true"
      style={{ '--light': light, '--deep': deep, '--size': `${size}px` } as CSSProperties}
    >
      {isEmoji ? avatar : name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
