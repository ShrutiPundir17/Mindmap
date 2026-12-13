import { useState, type CSSProperties, type FormEvent } from 'react';
import { format } from 'date-fns';
import DeleteButton from '../components/DeleteButton';
import HabitInsights from '../components/HabitInsights';
import MoodChart from '../components/MoodChart';
import MoodDot from '../components/MoodDot';
import Figure from '../components/Figure';
import { useApp } from '../contexts/AppContext';
import { findMood, moodOptions } from '../lib/moods';
import { LIMITS } from '../lib/types';
import { useToday } from '../lib/useToday';

const STRENGTHS = ['barely there', 'faint', 'light', 'mild', 'noticeable', 'clear', 'strong', 'very strong', 'intense', 'overwhelming'];

export default function MoodTracker() {
  const { state, addMoodEntry, deleteMood } = useApp();
  const { moods } = state;
  const today = useToday();
  const [shownEntries, setShownEntries] = useState(5);
  const [selected, setSelected] = useState('');
  const [preview, setPreview] = useState(''); // The mood under the pointer.
  const [intensity, setIntensity] = useState(5);
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [savedMood, setSavedMood] = useState('');

  const shown = preview || selected || savedMood;

  const choose = (name: string) => {
    setSelected(name);
    setSavedMood('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected || isSaving) return;
    setIsSaving(true);
    const isSaved = await addMoodEntry(selected, intensity, notes);
    setIsSaving(false);
    if (isSaved) {
      setSavedMood(selected);
      setSelected('');
      setIntensity(5);
      setNotes('');
    }
  };

  return (
    <div className="page">
      <form className="picker" onSubmit={handleSubmit}>
        <div className="picker-figure">
          <Figure score={findMood(shown)?.value ?? 7} zoom={1.5} lift={0.06} glow={shown ? 0.25 + intensity * 0.09 : 0.3} />
          <p className="picker-name" key={shown} aria-hidden="true">{shown}</p>
        </div>
        <div className="picker-controls">
          <h1 className="display" id="mood-label">How are you feeling?</h1>
          <div
            role="group"
            aria-labelledby="mood-label"
            className="mood-words"
            onPointerLeave={() => setPreview('')}
          >
            {moodOptions.map(({ name, color }) => (
              <button
                key={name}
                type="button"
                aria-pressed={selected === name}
                style={{ '--mood': color } as CSSProperties}
                onClick={() => choose(name)}
                // Touch has no hover, and would leave a preview behind.
                onPointerEnter={e => e.pointerType === 'mouse' && setPreview(name)}
              >
                {name}
              </button>
            ))}
          </div>

          {selected && (
            <div className="picker-details">
              <label htmlFor="mood-intensity">
                How strong is it? <span className="muted">{STRENGTHS[intensity - 1]}</span>
              </label>
              <input
                id="mood-intensity"
                type="range"
                min="1"
                max="10"
                value={intensity}
                aria-valuetext={`${intensity} of 10, ${STRENGTHS[intensity - 1]}`}
                onChange={e => setIntensity(Number(e.target.value))}
                style={{ '--mood': findMood(selected)!.color, '--at': `${((intensity - 1) / 9) * 100}%` } as CSSProperties}
              />
              <label htmlFor="mood-notes">Notes (optional)</label>
              <textarea
                id="mood-notes"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                maxLength={LIMITS.moodNotes}
                placeholder="What's behind it?"
                className="input"
                rows={3}
              />
              <button type="submit" className="btn btn-primary btn-lg" disabled={isSaving}>Save mood</button>
            </div>
          )}
          <p role="status" className={savedMood ? 'saved' : 'sr-only'}>
            {savedMood && `Saved. You felt ${savedMood}.`}
          </p>
        </div>
      </form>

      <MoodChart moods={moods} today={today} />

      <div className="split">
        <section className="card" aria-labelledby="entries-title">
          <h2 id="entries-title">Recent entries</h2>
          {moods.length === 0 && <p className="muted">Moods you save will be listed here.</p>}
          <ul className="plain entries">
            {moods.slice(0, shownEntries).map(({ id, mood, intensity, notes, timestamp }) => (
              <li key={id}>
                <MoodDot score={findMood(mood)?.value ?? 6} size={36} />
                <div className="grow">
                  <p>
                    <strong className="capital">{mood}</strong>{' '}
                    <span className="muted">
                      {format(timestamp, 'MMM d, h:mm a')}, strength {intensity} of 10
                    </span>
                  </p>
                  {notes && <p className="entry-notes">{notes}</p>}
                </div>
                <DeleteButton
                  label={`Delete ${mood}, ${format(timestamp, 'MMM d, h:mm a')}`}
                  question="Delete this mood and its notes? This can't be undone."
                  onDelete={() => deleteMood(id)}
                />
              </li>
            ))}
          </ul>
          {moods.length > shownEntries && (
            <button className="btn btn-sm btn-secondary" onClick={() => setShownEntries(shownEntries + 20)}>
              Show more
            </button>
          )}
        </section>
        <HabitInsights habits={state.habits} moods={moods} today={today} />
      </div>
    </div>
  );
}
