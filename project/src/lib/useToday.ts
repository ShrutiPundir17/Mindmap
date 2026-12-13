import { useEffect, useState } from 'react';
import { toDayKey } from './habits';

// The current day, updated when it changes while the app is open.
export function useToday(): string {
  const [today, setToday] = useState(() => toDayKey(new Date()));

  useEffect(() => {
    const update = () => setToday(toDayKey(new Date()));
    const timer = setInterval(update, 60_000);
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  return today;
}
