import { format, parseISO } from 'date-fns';
import { dailyMoods } from '../lib/insights';
import type { MoodEntry } from '../lib/types';
import MoodDot from './MoodDot';

// The last seven days as orbs, floating higher on better days.
export default function Week({ moods, today }: { moods: MoodEntry[]; today: string }) {
  return (
    <ol className="week">
      {dailyMoods(moods, today, 7).map(({ day, score }) => (
        <li key={day}>
          <span className="week-sky" style={{ paddingTop: `${score === null ? 45 : (10 - score) * 9}px` }}>
            {score === null ? <span className="week-empty" /> : <MoodDot score={score} size={44} />}
          </span>
          <span className="sr-only">{score === null ? 'Nothing logged on' : `${score.toFixed(1)} out of 10 on`} </span>
          <span className={day === today ? 'week-today' : undefined}>
            {day === today ? 'Today' : format(parseISO(day), 'EEE')}
          </span>
        </li>
      ))}
    </ol>
  );
}
