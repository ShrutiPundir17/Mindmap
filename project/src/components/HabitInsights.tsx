import { dailyMoods, habitLinks } from '../lib/insights';
import type { Habit, MoodEntry } from '../lib/types';

export default function HabitInsights({ habits, moods, today }: { habits: Habit[]; moods: MoodEntry[]; today: string }) {
  const links = habitLinks(habits, dailyMoods(moods, today, 90)).slice(0, 3);
  return (
    <section className="card" aria-labelledby="habit-insights-title">
      <h2 id="habit-insights-title">Habits and your mood</h2>
      {links.length === 0 ? (
        <p style={{ margin: 0, color: 'var(--neutral-600)' }}>
          Nothing stands out yet. Keep logging your mood on days with and without your habits, and any pattern will
          show here.
        </p>
      ) : (
        <>
          <ul style={{ margin: '0 0 var(--space-4)', paddingLeft: 'var(--space-5)' }}>
            {links.map(({ name, doneScore, otherScore }) => (
              <li key={name} style={{ marginBottom: 'var(--space-2)' }}>
                On days with <strong>{name}</strong>, your mood averaged <strong>{doneScore.toFixed(1)}</strong>. On
                other days it was {otherScore.toFixed(1)}.
              </li>
            ))}
          </ul>
          <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--neutral-600)' }}>
            From the last 90 days. These went together, but one may not have caused the other.
          </p>
        </>
      )}
    </section>
  );
}
