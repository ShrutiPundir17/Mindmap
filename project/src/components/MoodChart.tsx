import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { format, parseISO } from 'date-fns';
import { averageMoodScore, moodOptions, scoreColor } from '../lib/moods';
import { dailyMoods } from '../lib/insights';
import type { MoodEntry } from '../lib/types';

const RANGES = [7, 30, 90];
const TICKS = [10, 7, 4, 1];
const label = (day: string, style = 'MMM d') => format(parseISO(day), style);
const top = (score: number) => ((10 - score) / 9) * 100; // Percent from the top: 10 is best.

// One line of daily average moods. Days without an entry are left as gaps.
export default function MoodChart({ moods, today }: { moods: MoodEntry[]; today: string }) {
  const [length, setLength] = useState(7);
  const [selected, setSelected] = useState<string | null>(null);

  const days = dailyMoods(moods, today, length);
  const left = (i: number) => (i / (length - 1)) * 100;
  const logged = days.flatMap(({ day, score }, i) => (score === null ? [] : [{ day, score, i }]));
  const active = logged.find(({ day }) => day === selected);
  const average = averageMoodScore(moods.filter(({ timestamp }) => format(timestamp, 'yyyy-MM-dd') >= days[0].day));

  // Over 90 days the dots would hide the line, so only days standing alone keep one.
  const dots = logged.filter(
    ({ day, i }) => length < 90 || day === selected || (days[i - 1]?.score == null && days[i + 1]?.score == null)
  );
  const line = logged
    .map(({ score, i }, n) => `${n > 0 && logged[n - 1].i === i - 1 ? 'L' : 'M'}${left(i)} ${top(score)}`)
    .join(' ');

  const selectNearest = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const at = ((e.clientX - box.left) / box.width) * (length - 1);
    const nearest = [...logged].sort((a, b) => Math.abs(a.i - at) - Math.abs(b.i - at))[0];
    setSelected(nearest?.day ?? null);
  };

  const handleKey = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (e.key === 'Escape') setSelected(null);
    if (!step || logged.length === 0) return;
    e.preventDefault();
    const now = active ? logged.indexOf(active) : step > 0 ? -1 : logged.length;
    setSelected(logged[Math.min(logged.length - 1, Math.max(0, now + step))].day);
  };

  return (
    <section className="card" aria-labelledby="mood-chart-title">
      <div className="page-header" style={{ marginBottom: 'var(--space-4)' }}>
        <div>
          <h2 id="mood-chart-title" style={{ margin: 0 }}>Your mood over time</h2>
          <p className="muted" style={{ margin: 0, fontSize: 'var(--font-size-sm)' }}>
            Daily average, from 1 (terrible) to 10 (ecstatic)
          </p>
        </div>
        <div role="group" aria-label="Time range" className="actions">
          {RANGES.map(range => (
            <button
              key={range}
              className={`btn btn-sm ${range === length ? 'btn-primary' : 'btn-secondary'}`}
              aria-pressed={range === length}
              onClick={() => {
                setLength(range);
                setSelected(null);
              }}
            >
              {range} days
            </button>
          ))}
        </div>
      </div>

      {logged.length === 0 ? (
        <p className="muted" style={{ margin: 0 }}>
          {moods.length === 0
            ? 'Log your first mood to start your chart.'
            : `Nothing logged in the last ${length} days. Try a longer range.`}
        </p>
      ) : (
        <>
          <div
            className="mood-chart"
            role="img"
            tabIndex={0}
            aria-label={`Mood over the last ${length} days. ${logged.length} of ${length} days logged, average ${average!.toFixed(1)} out of 10. Use the left and right arrow keys to read each day.`}
            onKeyDown={handleKey}
            onBlur={() => setSelected(null)}
            onPointerMove={selectNearest}
            onPointerDown={selectNearest}
            onPointerLeave={e => e.pointerType === 'mouse' && setSelected(null)}
          >
            {TICKS.map(tick => (
              <div key={tick} className="mood-chart-tick" style={{ top: `${top(tick)}%` }}>
                <span>{tick}</span>
              </div>
            ))}
            {/* The key makes a new range draw itself again. */}
            <svg key={length} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <linearGradient id="mood-scale" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
                {moodOptions.map(({ color, value }) => <stop key={value} offset={`${top(value)}%`} stopColor={color} />)}
              </linearGradient>
              <path d={line} vectorEffect="non-scaling-stroke" />
            </svg>
            {active && <div className="mood-chart-cursor" style={{ left: `${left(active.i)}%` }} />}
            {dots.map(({ day, score, i }) => (
              <div
                key={`${length} ${day}`}
                className={`mood-chart-dot${day === selected ? ' is-active' : ''}${length > 30 ? ' is-small' : ''}`}
                style={
                  {
                    left: `${left(i)}%`,
                    top: `${top(score)}%`,
                    '--mood': scoreColor(score),
                    animationDelay: `${left(i) * 6}ms`, // As the line reaches it.
                  } as CSSProperties
                }
              />
            ))}
            {active && (
              <div
                className="mood-chart-tooltip"
                style={{
                  left: `${left(active.i)}%`,
                  top: `${top(active.score)}%`,
                  // Stays inside the chart near either edge, and below high points.
                  transform: `translate(-${left(active.i)}%, ${active.score > 7 ? '14px' : 'calc(-100% - 14px)'})`,
                }}
              >
                <strong>{active.score.toFixed(1)}</strong> {label(active.day, 'EEE, MMM d')}
              </div>
            )}
          </div>
          <div className="mood-chart-dates" aria-hidden="true">
            <span>{label(days[0].day)}</span>
            <span>{label(days[Math.floor((length - 1) / 2)].day)}</span>
            <span>Today</span>
          </div>
          <p className="sr-only" role="status">
            {active && `${label(active.day, 'EEEE, MMMM d')}: ${active.score.toFixed(1)} out of 10`}
          </p>
          <details className="mood-chart-table">
            <summary>Show as a table</summary>
            <div style={{ maxHeight: '240px', overflowY: 'auto' }} tabIndex={0} role="group" aria-label="Daily mood table">
              <table className="mood-table">
                <thead>
                  <tr><th scope="col">Day</th><th scope="col">Average mood</th></tr>
                </thead>
                <tbody>
                  {[...logged].reverse().map(({ day, score }) => (
                    <tr key={day}><td>{label(day, 'EEE, MMM d')}</td><td>{score.toFixed(1)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}
